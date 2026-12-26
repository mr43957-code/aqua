// lib/team/runner.ts — منفّذ مهام الفريق الذكي على بيانات النظام الفعلية
// يعمل على السيرفر فقط (service role) ولا يُستدعى من المتصفح
import fs from 'node:fs';
import { createAdminClient } from '@/lib/supabase/server';
import { TEAM_AGENTS, TASK_DEFS } from '@/lib/team/definitions';
import {
  applyAutoFix,
  buildAltText,
  buildMetaDescription,
  buildMetaTitle,
  type Row as FixRow,
} from '@/lib/team/autofix';
import { agentSignIn } from '@/lib/team/auth';
import { postAgentDialogue, postAgentMessage } from '@/lib/team/chat';
import { generateContentPack, reviewContentPack } from '@/lib/team/content';
import { agentMention } from '@/lib/team/identity';
import {
  postAutomationWebhook,
  runAgentReach,
  runImpeccableDetect,
  runMempalace,
  toolAvailability,
} from '@/lib/team/tools';

export interface TaskOutcome {
  status: 'success' | 'warning' | 'error';
  summary: string;
  findings: number;
  details: Record<string, unknown>;
}

type Row = Record<string, unknown>;

function text(row: Row, key: string): string {
  const v = row[key];
  return typeof v === 'string' ? v : '';
}

function num(row: Row, key: string): number {
  const v = row[key];
  return typeof v === 'number' ? v : Number(v ?? 0) || 0;
}

async function notify(title: string, message: string, link?: string) {
  const admin = createAdminClient();
  const { data: admins } = await admin.from('admin_profiles').select('id').eq('is_active', true);
  const ids = (admins ?? []).map((r) => r.id as string);
  if (!ids.length) return;
  await admin.from('notifications').insert(
    ids.map((id) => ({ type: 'system', title, message, link, target_user_id: id }))
  );
}

async function getSettings(admin: ReturnType<typeof createAdminClient>): Promise<Record<string, string>> {
  const { data } = await admin.from('site_settings').select('key, value');
  return (data ?? []).reduce<Record<string, string>>((acc, r) => {
    const key = text(r as Row, 'key');
    if (key) acc[key] = text(r as Row, 'value');
    return acc;
  }, {});
}

/* ============================================================ */
/* مهام الموظفين العشرة (تنفيذ فعلي على قاعدة البيانات)          */
/* ============================================================ */

const HANDLERS: Record<string, () => Promise<TaskOutcome>> = {
  // 1) الباحث
  'researcher.market_digest': async () => {
    const admin = createAdminClient();
    const [services, products, articles, projects] = await Promise.all([
      admin.from('services').select('title, views_count, is_published'),
      admin.from('products').select('name, views_count, is_published'),
      admin.from('articles').select('title, views_count, is_published'),
      admin.from('projects').select('title, views_count, is_published'),
    ]);
    const items = [
      ...(services.data ?? []).map((r) => ({ kind: 'خدمة', name: text(r as Row, 'title'), views: num(r as Row, 'views_count') })),
      ...(products.data ?? []).map((r) => ({ kind: 'منتج', name: text(r as Row, 'name'), views: num(r as Row, 'views_count') })),
      ...(articles.data ?? []).map((r) => ({ kind: 'مقال', name: text(r as Row, 'title'), views: num(r as Row, 'views_count') })),
      ...(projects.data ?? []).map((r) => ({ kind: 'مشروع', name: text(r as Row, 'title'), views: num(r as Row, 'views_count') })),
    ];
    const totalViews = items.reduce((s, i) => s + i.views, 0);
    const top = [...items].sort((a, b) => b.views - a.views).slice(0, 5);
    const zeroViews = items.filter((i) => i.views === 0);
    const findings = zeroViews.length;
    const summary = `إجمالي المشاهدات ${totalViews} عبر ${items.length} عنصرًا؛ ${findings} عنصرًا بدون مشاهدات بعد.`;
    if (findings > 0) {
      await notify('تقرير الباحث: محتوى يحتاج دعمًا', `${findings} عنصرًا بدون مشاهدات. ${summary}`, '/admin/dashboard');
    }
    const digest = { generatedAt: new Date().toISOString(), totalViews, totalItems: items.length, top, zeroViews };
    await admin.from('site_settings').upsert({
      key: 'team_market_digest',
      value: JSON.stringify(digest),
      value_json: digest,
      category: 'advanced',
      label: 'ملخص أداء المحتوى',
      type: 'json',
    }, { onConflict: 'key' });
    const reach = await runAgentReach(['doctor']);
    const channels = reach.ok && reach.json && typeof reach.json === 'object'
      ? (reach.json as { result?: { channels?: unknown[] } }).result?.channels ?? []
      : [];
    await postAgentMessage(
      admin,
      'researcher',
      `تقرير أداء المحتوى: ${summary}. الأعلى مشاهدة: ${top[0]?.name || '—'} (${top[0]?.views || 0}). ${agentMention('marketing')} يمكن استثمار الأكثر قراءة في منشورات السوشيال، و${agentMention('designer')} تراجع العناصر التي بلا مشاهدات.`
    );
    return {
      status: findings > 0 ? 'warning' : 'success',
      summary,
      findings,
      details: {
        totalViews,
        totalItems: items.length,
        top,
        zeroViews: zeroViews.slice(0, 10),
        digestSaved: true,
        agentReach: { available: reach.available, doctorOk: reach.ok, channels: channels.length },
      },
    };
  },

  // 2) المصمم — يضبط صورة المشاركة الاجتماعية من الصورة الأساسية ويبلّغ عن الصور الناقصة
  'designer.visual_audit': async () => {
    const admin = createAdminClient();
    const [services, products, projects, articles] = await Promise.all([
      admin.from('services').select('id, title, icon, cover_image_url, og_image_url, is_published').eq('is_published', true),
      admin.from('products').select('id, name, image_url, og_image_url, is_published').eq('is_published', true),
      admin.from('projects').select('id, title, cover_image_url, is_published').eq('is_published', true),
      admin.from('articles').select('id, title, cover_image_url, og_image_url, is_published').eq('is_published', true),
    ]);
    const groups: { table: string; kind: string; rows: Row[]; nameKey: string; imgKey: string; supportsOg: boolean }[] = [
      { table: 'products', kind: 'منتج', rows: (products.data ?? []) as Row[], nameKey: 'name', imgKey: 'image_url', supportsOg: true },
      { table: 'projects', kind: 'مشروع', rows: (projects.data ?? []) as Row[], nameKey: 'title', imgKey: 'cover_image_url', supportsOg: false },
      { table: 'articles', kind: 'مقال', rows: (articles.data ?? []) as Row[], nameKey: 'title', imgKey: 'cover_image_url', supportsOg: true },
      { table: 'services', kind: 'خدمة', rows: (services.data ?? []) as Row[], nameKey: 'title', imgKey: 'cover_image_url', supportsOg: true },
    ];
    const missing: string[] = [];
    let autoFixed = 0;
    for (const g of groups) {
      for (const r of g.rows) {
        const name = text(r, g.nameKey);
        const img = text(r, g.imgKey);
        if (!img && !(g.table === 'services' && text(r, 'icon'))) {
          missing.push(`${g.kind}: ${name}`);
        } else if (g.supportsOg && img && !text(r, 'og_image_url')) {
          const ok = await applyAutoFix({
            admin,
            taskKey: 'designer.visual_audit',
            table: g.table,
            id: text(r, 'id'),
            label: name,
            oldValues: { og_image_url: r.og_image_url ?? null },
            patch: { og_image_url: img },
          });
          if (ok) autoFixed++;
        }
      }
    }
    const findings = missing.length;
    const summary = `${autoFixed} صورة مشاركة (OG) ضُبطت تلقائيًا؛ ${findings} عنصرًا منشورًا ما زال بدون أصل بصري.`;
    if (findings > 0) {
      await notify('تقرير المصمم: صور ناقصة', missing.slice(0, 5).join('، '), '/admin/media');
    }
    await postAgentMessage(
      admin,
      'designer',
      `مراجعة الأصول البصرية: ${summary}${findings ? ` — أحتاج صورًا فعلية لـ ${missing.slice(0, 3).join('، ')}` : ''}. ${agentMention('office3d')} يراجع النصوص البديلة للمكتبة، و${agentMention('tech_lead')} يراجع جودة الصفحات.`
    );
    return {
      status: findings > 0 ? 'warning' : 'success',
      summary,
      findings,
      details: { autoFixedOgImages: autoFixed, missing: missing.slice(0, 20) },
    };
  },

  // 3) المدير الفني — يملأ البيانات الوصفية الناقصة من محتوى الصفحة ويراجع التكرار
  'tech_lead.quality_audit': async () => {
    const admin = createAdminClient();
    const settings = await getSettings(admin);
    const brand = settings.site_name || 'Aqua Vision';
    const [services, products, projects, articles] = await Promise.all([
      admin.from('services').select('id, title, slug, description, meta_title, meta_description'),
      admin.from('products').select('id, name, slug, description, short_description, meta_title, meta_description'),
      admin.from('projects').select('id, title, slug, description, meta_title, meta_description'),
      admin.from('articles').select('id, title, slug, excerpt, content, meta_title, meta_description'),
    ]);
    const groups: { table: string; rows: Row[]; nameKey: string; descKeys: string[] }[] = [
      { table: 'services', rows: (services.data ?? []) as Row[], nameKey: 'title', descKeys: ['description'] },
      { table: 'products', rows: (products.data ?? []) as Row[], nameKey: 'name', descKeys: ['description', 'short_description'] },
      { table: 'projects', rows: (projects.data ?? []) as Row[], nameKey: 'title', descKeys: ['description'] },
      { table: 'articles', rows: (articles.data ?? []) as Row[], nameKey: 'title', descKeys: ['excerpt', 'content'] },
    ];
    const rows: Row[] = groups.flatMap((g) => g.rows);
    const seen = new Map<string, number>();
    for (const r of rows) {
      const slug = text(r, 'slug');
      if (slug) seen.set(slug, (seen.get(slug) ?? 0) + 1);
    }
    const duplicates = [...seen.entries()].filter(([, count]) => count > 1);
    let autoFixed = 0;
    let stillMissing = 0;
    for (const g of groups) {
      for (const r of g.rows) {
        const title = text(r, g.nameKey);
        const patch: FixRow = {};
        if (!text(r, 'meta_title')) {
          const generated = buildMetaTitle(title, brand);
          if (generated) patch.meta_title = generated;
        }
        if (!text(r, 'meta_description')) {
          const generated = buildMetaDescription(...g.descKeys.map((k) => text(r, k)));
          if (generated) patch.meta_description = generated;
        }
        if (Object.keys(patch).length === 0) {
          if (!text(r, 'meta_title') || !text(r, 'meta_description')) stillMissing++;
          continue;
        }
        const ok = await applyAutoFix({
          admin,
          taskKey: 'tech_lead.quality_audit',
          table: g.table,
          id: text(r, 'id'),
          label: title,
          oldValues: { meta_title: r.meta_title ?? null, meta_description: r.meta_description ?? null },
          patch,
        });
        if (ok) autoFixed++;
        else stillMissing++;
      }
    }
    const findings = duplicates.length + stillMissing;
    const summary = `${duplicates.length} رابط مكرر؛ ${autoFixed} عنصرًا استكمل بياناته الوصفية تلقائيًا، ${stillMissing} ما زال ناقصًا من أصل ${rows.length}.`;
    if (duplicates.length > 0) {
      await notify('تقرير المدير الفني: روابط مكررة', `تم رصد ${duplicates.length} slug مكرر يجب حله.`, '/admin/services');
    }
    const scan = await runImpeccableDetect(['app/admin/team', 'components/admin/TeamAgentsClient.tsx']);
    const scanHeadline = (scan.stderr || scan.stdout).split('\n').find((l) => l.includes('files scanned')) || '';
    let contentReview: { checked: number; issues: string[] } = { checked: 0, issues: [] };
    try {
      const rawPack = settings.team_social_content;
      if (rawPack) contentReview = reviewContentPack(JSON.parse(rawPack));
    } catch {
      contentReview = { checked: 0, issues: ['تعذّر قراءة حزمة المحتوى'] };
    }
    await postAgentMessage(
      admin,
      'tech_lead',
      `مراجعة الجودة: ${summary}. ${contentReview.checked ? `راجعت ${contentReview.checked} عنصرًا من حزمة السوشيال/تيك توك؛ ${contentReview.issues.length} ملاحظة.` : 'حزمة السوشيال قيد الإعداد.'} ${agentMention('marketing')} تفضّل بإكمال أي ملاحظة قبل النشر، و${agentMention('secretary')} ترفع الملخص للمدير.`
    );
    return {
      status: duplicates.length > 0 ? 'error' : findings > 0 ? 'warning' : 'success',
      summary,
      findings,
      details: {
        duplicates,
        autoFixedMeta: autoFixed,
        stillMissingMeta: stillMissing,
        total: rows.length,
        contentReview,
        impeccable: { available: scan.available, ok: scan.ok, headline: scanHeadline },
      },
    };
  },

  // 4) التسويق — يضبط عناوين SEO الافتراضية عند غيابها من اسم الموقع ووصفه
  'marketing.seo_audit': async () => {
    const admin = createAdminClient();
    const settings = await getSettings(admin);
    const fillers: { key: string; value: string; label: string; type: string }[] = [
      {
        key: 'seo_default_title',
        value: settings.site_name ? buildMetaTitle(settings.site_name, 'حمامات السباحة') : '',
        label: 'عنوان SEO الافتراضي',
        type: 'text',
      },
      {
        key: 'seo_default_description',
        value: buildMetaDescription(settings.site_description, settings.site_tagline),
        label: 'وصف SEO الافتراضي',
        type: 'textarea',
      },
    ];
    let autoFixed = 0;
    for (const f of fillers) {
      if (!settings[f.key]?.trim() && f.value) {
        const ok = await applyAutoFix({
          admin,
          taskKey: 'marketing.seo_audit',
          table: 'site_settings',
          id: f.key,
          keyColumn: 'key',
          label: f.label,
          oldValues: { value: settings[f.key] ?? null },
          patch: { value: f.value },
        });
        if (ok) {
          settings[f.key] = f.value;
          autoFixed++;
        }
      }
    }
    const required = ['site_name', 'site_description', 'seo_default_title', 'seo_default_description', 'contact_phone', 'contact_email', 'contact_whatsapp'];
    const missingSettings = required.filter((k) => !settings[k] || !settings[k].trim());
    const socialKeys = ['social_facebook', 'social_instagram', 'social_youtube', 'social_linkedin'];
    const missingSocial = socialKeys.filter((k) => !settings[k]?.trim());
    const findings = missingSettings.length + missingSocial.length;
    const summary = autoFixed
      ? `ضُبط ${autoFixed} إعداد SEO تلقائيًا؛ ينقص ${missingSettings.length} إعدادًا أساسيًا و${missingSocial.length} رابط تواصل اجتماعي.`
      : findings
        ? `ينقص ${missingSettings.length} إعدادًا أساسيًا و${missingSocial.length} رابط تواصل اجتماعي.`
        : 'إعدادات SEO والتواصل مكتملة.';
    if (missingSettings.length > 0) {
      await notify('تقرير التسويق: إعدادات ناقصة', `الحقول الناقصة: ${missingSettings.join('، ')}`, '/admin/settings');
    }
    const pack = await generateContentPack(admin);
    await postAgentMessage(
      admin,
      'marketing',
      `جهّزت حزمة محتوى: ${pack.posts.length} منشورًا للسوشيال (إنستغرام/فيسبوك/إكس) + ${pack.tiktok.length} سيناريو تيك توك (30 ثانية) + ${pack.drafts.length} مسودة مقال من الخدمات الحقيقية. ${agentMention('tech_lead')} يراجع الحزمة قبل أي نشر، و${agentMention('researcher')} يرتّب الأولويات حسب المشاهدات.`
    );
    return {
      status: findings > 0 ? 'warning' : 'success',
      summary: `${summary} | حزمة محتوى: ${pack.posts.length} منشورًا، ${pack.tiktok.length} سيناريو تيك توك، ${pack.drafts.length} مسودة مقال.`,
      findings,
      details: {
        autoFixedSeo: autoFixed,
        missingSettings,
        missingSocial,
        socialPosts: pack.posts.length,
        tiktokScripts: pack.tiktok.length,
        articleDrafts: pack.drafts,
      },
    };
  },

  // 5) التشغيل
  'operations.system_health': async () => {
    const admin = createAdminClient();
    const settings = await getSettings(admin);
    const checks: { key: string; ok: boolean; hint: string }[] = [
      { key: 'NEXT_PUBLIC_SUPABASE_URL', ok: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL), hint: 'رابط Supabase' },
      { key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', ok: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY), hint: 'مفتاح Anon' },
      { key: 'SUPABASE_SERVICE_ROLE_KEY', ok: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY), hint: 'مفتاح Service Role' },
      { key: 'TEAM_CRON_SECRET', ok: Boolean(process.env.TEAM_CRON_SECRET), hint: 'سر تشغيل الفريق بالجدول' },
      { key: 'n8n_webhook_url', ok: Boolean(settings.n8n_webhook_url || process.env.N8N_WEBHOOK_URL), hint: 'رابط أتمتة n8n (اختياري)' },
      { key: 'contact_whatsapp', ok: Boolean(settings.contact_whatsapp), hint: 'رقم واتساب التواصل' },
    ];
    const tools = toolAvailability();
    const heartbeat = await postAutomationWebhook({ type: 'system_health', tools });
    checks.push(
      { key: 'tool_agent_reach', ok: tools.agentReach, hint: 'أداة Agent-Reach المحلية' },
      { key: 'tool_impeccable', ok: tools.impeccable, hint: 'أداة Impeccable المحلية' },
      { key: 'tool_mempalace', ok: tools.mempalace, hint: 'أداة MemPalace المحلية' },
      { key: 'tool_n8n_webhook', ok: heartbeat.sent, hint: 'إرسال نبضة إلى n8n (اختياري)' },
      { key: 'tool_openclaw', ok: tools.openclawGateway, hint: 'بوابة OpenClaw (اختياري)' },
    );
    const failed = checks.filter((c) => !c.ok);
    const critical = failed.filter(
      (c) => !c.key.startsWith('n8n') && !c.key.startsWith('tool_') && c.key !== 'TEAM_CRON_SECRET'
    );
    const findings = failed.length;
    const summary = critical.length
      ? `توجد ${critical.length} إعدادات تشغيلية حرجة ناقصة.`
      : findings > 0
        ? `النظام الأساسي سليم؛ ${findings} تكامل اختياري غير مفعّل بعد.`
        : 'كل إعدادات التشغيل والتكامل مفعّلة.';
    if (critical.length > 0) {
      await notify('تقرير التشغيل: إعدادات حرجة', critical.map((c) => c.hint).join('، '), '/admin/settings');
    }
    await postAgentMessage(
      admin,
      'operations',
      `فحص التشغيل: ${summary}. الأدوات المحلية: Agent-Reach=${tools.agentReach ? 'يعمل' : 'غائب'}، Impeccable=${tools.impeccable ? 'يعمل' : 'غائب'}، MemPalace=${tools.mempalace ? 'يعمل' : 'غائب'}. ${agentMention('tech_lead')} للتنسيق عند ربط n8n.`
    );
    return { status: critical.length > 0 ? 'error' : findings > 0 ? 'warning' : 'success', summary, findings, details: { checks } };
  },

  // 6) المحاسب
  'accountant.revenue_summary': async () => {
    const admin = createAdminClient();
    const [orders, quotes] = await Promise.all([
      admin.from('orders').select('total_amount, status'),
      admin.from('quotes').select('status'),
    ]);
    const orderRows = (orders.data ?? []) as Row[];
    const totalRevenue = orderRows
      .filter((r) => text(r, 'status') !== 'cancelled')
      .reduce((s, r) => s + num(r, 'total_amount'), 0);
    const newOrders = orderRows.filter((r) => text(r, 'status') === 'new').length;
    const quoteRows = (quotes.data ?? []) as Row[];
    const pendingQuotes = quoteRows.filter((r) => text(r, 'status') === 'pending').length;
    const summary = `إجمالي الطلبات غير الملغاة ${totalRevenue.toFixed(2)} ج.م عبر ${orderRows.length} طلبًا؛ ${newOrders} طلب جديد و${pendingQuotes} عرض سعر معلق.`;
    await postAgentMessage(
      admin,
      'accountant',
      `الملخص المالي: ${summary}. ${agentMention('secretary')} تتابع الطلبات الجديدة وعروض الأسعار المعلقة مع العملاء.`
    );
    return {
      status: 'success',
      summary,
      findings: pendingQuotes,
      details: { totalRevenue, ordersCount: orderRows.length, newOrders, quotesCount: quoteRows.length, pendingQuotes },
    };
  },

  // 7) السكرتير
  'secretary.inbox_triage': async () => {
    const admin = createAdminClient();
    const [contacts, orders, quotes] = await Promise.all([
      admin.from('contacts').select('id').eq('status', 'unread'),
      admin.from('orders').select('id').eq('status', 'new'),
      admin.from('quotes').select('id').eq('status', 'pending'),
    ]);
    const unread = contacts.data?.length ?? 0;
    const newOrders = orders.data?.length ?? 0;
    const pendingQuotes = quotes.data?.length ?? 0;
    const findings = unread + newOrders + pendingQuotes;
    const summary = findings
      ? `${unread} رسالة غير مقروءة، ${newOrders} طلب جديد، ${pendingQuotes} عرض سعر معلق.`
      : 'الوارد بالكامل مُتابَع ولا توجد عناصر معلقة.';
    if (findings > 0) {
      await notify('ملخص السكرتير: وارد يحتاج متابعة', summary, '/admin/contacts');
    }
    const webhook = await postAutomationWebhook({
      type: 'inbox_triage',
      unread,
      newOrders,
      pendingQuotes,
      summary,
    });
    await postAgentMessage(
      admin,
      'secretary',
      `فرز الوارد: ${summary}. ${agentMention('accountant')} على اطلاع بالطلبات، و${agentMention('tech_lead')} يراجع جودة الردود قبل إرسالها للعملاء.`
    );
    return {
      status: findings > 0 ? 'warning' : 'success',
      summary,
      findings,
      details: { unread, newOrders, pendingQuotes, n8nWebhookSent: webhook.sent },
    };
  },

  // 8) الذاكرة
  'memory.knowledge_archive': async () => {
    const admin = createAdminClient();
    const { data } = await admin.from('activity_logs').select('entity_type, severity, action').order('created_at', { ascending: false }).limit(100);
    const logs = (data ?? []) as Row[];
    const byEntity: Record<string, number> = {};
    const bySeverity: Record<string, number> = {};
    for (const r of logs) {
      const e = text(r, 'entity_type') || 'other';
      const s = text(r, 'severity') || 'info';
      byEntity[e] = (byEntity[e] ?? 0) + 1;
      bySeverity[s] = (bySeverity[s] ?? 0) + 1;
    }
    const digest = { generatedAt: new Date().toISOString(), sampleSize: logs.length, byEntity, bySeverity };
    await admin.from('site_settings').upsert({
      key: 'team_knowledge_digest',
      value: JSON.stringify(digest),
      value_json: digest,
      category: 'advanced',
      label: 'ملخص معرفة الفريق',
      type: 'json',
    }, { onConflict: 'key' });
    const palaceStatus = await runMempalace(['status']);
    const drawerMatch = palaceStatus.stdout.match(/(\d+)\s+drawers/);
    const palace = {
      available: palaceStatus.available,
      ok: palaceStatus.ok,
      drawers: drawerMatch ? Number(drawerMatch[1]) : 0,
    };
    if (process.env.MEMPALACE_AUTO_MINE === 'true' && palaceStatus.available) {
      await runMempalace(['mine', '.', '--limit', '20', '--agent', 'aqua-team']);
    }
    const summary = palace.available
      ? `تم أرشفة ${logs.length} سجل نشاط؛ قصر المعرفة المحلي يحتوي ${palace.drawers} درجًا.`
      : `تم أرشفة ${logs.length} سجل نشاط في ملخص المعرفة الدوري.`;
    await postAgentMessage(
      admin,
      'memory',
      `أرشفة المعرفة: ${summary}. ملخص النشاط محفوظ في إعدادات الموقع ليرجع إليه ${agentMention('researcher')} و${agentMention('marketing')} عند إعداد المحتوى.`
    );
    return { status: 'success', summary, findings: logs.length, details: { ...digest, mempalace: palace } };
  },

  // 9) HR
  'hr.team_audit': async () => {
    const admin = createAdminClient();
    const { data } = await admin.from('admin_profiles').select('full_name, role, is_active, last_login_at');
    const profiles = (data ?? []) as Row[];
    const active = profiles.filter((r) => r.is_active === true);
    const neverLoggedIn = active.filter((r) => !r.last_login_at);
    const admins = active.filter((r) => text(r, 'role') === 'super_admin' || text(r, 'role') === 'admin');
    const findings = neverLoggedIn.length + (admins.length === 0 ? 1 : 0);
    const summary = `${active.length} موظفًا نشطًا، ${admins.length} بصلاحية إدارية، ${neverLoggedIn.length} لم يسجّلوا دخولًا بعد.`;
    if (neverLoggedIn.length > 0) {
      await notify('تقرير الموارد البشرية: حسابات لم تُفعّل', neverLoggedIn.map((r) => text(r, 'full_name')).join('، '), '/admin/users');
    }
    await postAgentMessage(
      admin,
      'hr',
      `حالة الفريق: ${summary}. ${neverLoggedIn.length ? 'الحسابات التي لم تدخل بعد تحتاج تفعيلًا.' : 'جميع الحسابات سجّلت دخولًا فعليًا.'}`
    );
    return {
      status: findings > 0 ? 'warning' : 'success',
      summary,
      findings,
      details: { active: active.length, admins: admins.length, neverLoggedIn: neverLoggedIn.map((r) => text(r, 'full_name')) },
    };
  },

  // 10) المكتب/3D — يولّد النصوص البديلة للصور من أسماء الملفات والمجلدات
  'office3d.asset_audit': async () => {
    const admin = createAdminClient();
    const { data } = await admin.from('media').select('id, file_name, original_name, file_type, alt_text, folder');
    const media = (data ?? []) as Row[];
    const images = media.filter((r) => text(r, 'file_type') === 'image');
    const missingAlt = images.filter((r) => !text(r, 'alt_text'));
    const folders: Record<string, number> = {};
    for (const r of media) {
      const f = text(r, 'folder') || 'general';
      folders[f] = (folders[f] ?? 0) + 1;
    }
    let autoFixed = 0;
    for (const r of missingAlt) {
      const alt = buildAltText(r);
      if (!alt) continue;
      const ok = await applyAutoFix({
        admin,
        taskKey: 'office3d.asset_audit',
        table: 'media',
        id: text(r, 'id'),
        label: text(r, 'original_name') || text(r, 'file_name'),
        oldValues: { alt_text: r.alt_text ?? null },
        patch: { alt_text: alt },
      });
      if (ok) autoFixed++;
    }
    const remaining = missingAlt.length - autoFixed;
    const summary = `${media.length} ملفًا في المكتبة (${images.length} صورة)؛ ${autoFixed} نصًا بديلًا أُنشئ تلقائيًا، ${remaining} متبقٍ.`;
    if (remaining > 0) {
      await notify('تقرير المكتب التقني: نصوص بديلة ناقصة', `${remaining} صورة تحتاج نصًا بديلًا لتحسين الوصولية وSEO.`, '/admin/media');
    }
    await postAgentMessage(
      admin,
      'office3d',
      `مكتبة الأصول: ${summary}. ${agentMention('designer')} يمكنها الآن استخدام الصور المؤرشفة مع النصوص البديلة في صفحات الخدمات والمنتجات.`
    );
    let threeVersion = '';
    try {
      const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { dependencies?: Record<string, string> };
      threeVersion = pkg.dependencies?.three || '';
    } catch {
      threeVersion = '';
    }
    return {
      status: remaining > 0 ? 'warning' : 'success',
      summary,
      findings: remaining,
      details: { total: media.length, images: images.length, autoFixedAlt: autoFixed, missingAlt: remaining, folders, threeVersion },
    };
  },
};

async function recordRun(taskKey: string, agentKey: string, outcome: TaskOutcome, started: number) {
  const admin = createAdminClient();
  const now = new Date().toISOString();
  await Promise.all([
    admin.from('team_runs').insert({
      agent_key: agentKey,
      task_key: taskKey,
      status: outcome.status,
      summary: outcome.summary,
      findings: outcome.findings,
      details: outcome.details,
      duration_ms: Date.now() - started,
    }),
    admin.from('team_tasks').update({
      last_run_at: now,
      last_status: outcome.status,
      last_summary: outcome.summary,
    }).eq('key', taskKey),
    admin.from('team_agents').update({ last_run_at: now, updated_at: now }).eq('key', agentKey),
  ]);
}

export async function runTask(taskKey: string): Promise<TaskOutcome> {
  const def = TASK_DEFS.find((t) => t.key === taskKey);
  const handler = HANDLERS[taskKey];
  const started = Date.now();
  if (!def || !handler) {
    return { status: 'error', summary: `مهمة غير معروفة: ${taskKey}`, findings: 0, details: {} };
  }
  try {
    const outcome = await handler();
    await recordRun(taskKey, def.agentKey, outcome, started);
    return outcome;
  } catch (err) {
    const outcome: TaskOutcome = {
      status: 'error',
      summary: err instanceof Error ? err.message : 'خطأ غير متوقع أثناء تنفيذ المهمة',
      findings: 0,
      details: {},
    };
    await recordRun(taskKey, def.agentKey, outcome, started);
    return outcome;
  }
}

export async function runAgent(agentKey: string): Promise<{ agent: string; results: Record<string, TaskOutcome> }> {
  const agent = TEAM_AGENTS.find((a) => a.key === agentKey);
  if (!agent) return { agent: agentKey, results: {} };
  const results: Record<string, TaskOutcome> = {};
  for (const task of agent.tasks) {
    results[task.key] = await runTask(task.key);
  }
  return { agent: agentKey, results };
}

export async function runAllAgents(
  force = false
): Promise<{
  ran: string[];
  skipped: string[];
  results: Record<string, TaskOutcome>;
  logins: Record<string, boolean>;
  loginErrors?: Record<string, string>;
  chatPosted: number;
}> {
  const admin = createAdminClient();
  const { data } = await admin.from('team_agents').select('key, is_active, interval_minutes, last_run_at');
  const rows = (data ?? []) as Row[];
  const statusMap = new Map(rows.map((r) => [text(r, 'key'), r]));
  const { data: taskRows } = await admin.from('team_tasks').select('key, is_enabled');
  const taskEnabled = new Map((taskRows ?? []).map((r) => [text(r as Row, 'key'), (r as Row).is_enabled === true]));

  const ran: string[] = [];
  const skipped: string[] = [];
  const results: Record<string, TaskOutcome> = {};
  const logins: Record<string, boolean> = {};
  const loginErrors: Record<string, string> = {};

  for (const agent of TEAM_AGENTS) {
    const row = statusMap.get(agent.key);
    const isActive = row ? row.is_active === true : true;
    if (!isActive) {
      skipped.push(agent.key);
      continue;
    }
    const intervalMinutes = row ? num(row, 'interval_minutes') || agent.intervalMinutes : agent.intervalMinutes;
    const lastRun = row ? text(row, 'last_run_at') : '';
    const elapsed = !lastRun || Date.now() - new Date(lastRun).getTime() >= intervalMinutes * 60 * 1000;
    if (!force && !elapsed) {
      skipped.push(agent.key);
      continue;
    }
    const login = await agentSignIn(agent.key);
    logins[agent.key] = login.ok;
    if (!login.ok && login.reason) loginErrors[agent.key] = login.reason;
    for (const task of agent.tasks) {
      if (taskEnabled.has(task.key) && taskEnabled.get(task.key) === false) continue;
      results[task.key] = await runTask(task.key);
    }
    ran.push(agent.key);
  }

  // حوار ختامي بين الموظفين داخل غرفة الفريق يلخّص نتائج الدورة ويوزّع المتابعة
  const marketingPack = results['marketing.seo_audit']?.details;
  const techReview = results['tech_lead.quality_audit']?.details?.contentReview as
    | { checked: number; issues: string[] }
    | undefined;
  const accountantSummary = results['accountant.revenue_summary']?.summary || '';
  const chatPosted = ran.length
    ? await postAgentDialogue(admin, [
        {
          agentKey: 'marketing',
          body: `خلاصة دورتنا: ${marketingPack?.socialPosts ?? 0} منشورًا سوشيال + ${marketingPack?.tiktokScripts ?? 0} سيناريو تيك توك + ${((marketingPack?.articleDrafts as unknown[]) ?? []).length} مسودة مقال جاهزة للمراجعة. ${agentMention('tech_lead')} يراجعها الآن.`,
        },
        {
          agentKey: 'tech_lead',
          body: `راجعت الحزمة (${techReview?.checked ?? 0} عنصرًا، ${techReview?.issues.length ?? 0} ملاحظة) وجودة البيانات الوصفية. المسوّدات تبقى غير منشورة حتى اعتماد المدير. ${agentMention('secretary')} أرفق الملخص للإدارة.`,
        },
        {
          agentKey: 'secretary',
          body: `ملخص الإدارة: ${accountantSummary} — الحزمة جاهزة للاعتماد، والصور الناقصة تحتاج رفعًا من المكتبة. ${agentMention('operations')} يتأكد من الجدولة والتكاملات.`,
        },
      ])
    : 0;

  return { ran, skipped, results, logins, loginErrors, chatPosted };
}
