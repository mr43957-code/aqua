# مهارات وأدوات فريق Aqua Vision — طريقة التشغيل المثلى

كل الأدوات والمهارات محفوظة **محليًا** داخل `.team-tools/` و`.opencode/skills/` (مستثناة من Git)، والموقع/اللوحة يبقى المصدر الوحيد للبيانات.

## 1) ما تم تنزيله وتثبيته وتشغيله فعليًا

| # | المشروع | النوع | التثبيت المحلي | طريقة التشغيل المثلى | حالة التشغيل |
|---|---|---|---|---|---|
| 1 | `Panniantong/Agent-Reach` 1.6.3 | CLI + Skill | `uv venv .team-tools/venv-agent-reach` | `.team-tools/venv-agent-reach/Scripts/agent-reach.exe doctor` ثم `<channel> <action>` (JSON) | ✅ شغّال (`doctor`, `channels`) |
| 2 | `nextlevelbuilder/ui-ux-pro-max-skill` | Skills + CLI | `uipro init -a opencode` (CLI 2.15.0) | تُحمّل تلقائيًا في الوكيل عند تصميم/تعديل الواجهة | ✅ 8 مهارات مُفعّلة |
| 3 | `pbakaus/impeccable` 4.13.21 | CLI + Skills | `impeccable install -y --scope=project` | `impeccable detect <dir-or-url>` للتدقيق، `/impeccable critique` داخل الوكيل | ✅ شغّال (`detect`, `install`) |
| 4 | `coreyhaines31/marketingskills` | 53 Skill | نسخ إلى `.opencode/skills/mk-*` | تُستدعى حسب المهمة (`mk-seo-audit`, `mk-copywriting`, `mk-marketing-loops`...) | ✅ 53 مهارة مُفعّلة |
| 5 | `n8n-io/n8n` + `czlonkowski/n8n-mcp` | منصة + MCP | `n8n-mcp@2.109.0` مثبّت في `.team-tools/n8n-stack` | `n8n-mcp` لبناء/فحص الـ workflows (MCP handshake ✅)، و`n8n` للجدولة عند تثبيته | ✅ `n8n-mcp` شغّال · ⏳ `n8n` |
| 6 | `anthropics/skills` | 20 Skill | نسخ إلى `.opencode/skills/anth-*` | `anth-xlsx` / `anth-pdf` / `anth-docx` لتقارير المحاسب | ✅ 20 مهارة مُفعّلة |
| 7 | `openclaw/openclaw` | بوابة قنوات | npm (اختياري) | Gateway + قناة WhatsApp/Telegram + `OPENCLAW_GATEWAY_URL` | ⏳ بانتظار تفعيل البوابة |
| 8 | `MemPalace/mempalace` 3.13.0 | CLI + MCP + Skills | `uv venv .team-tools/venv-mempalace` | `mempalace --palace .team-tools/palace mine .` و`search` | ✅ شغّال: 30 ملفًا / 243 درجًا |
| 9 | `msitarzewski/agency-agents` | قوالب أدوار | `.team-tools/repos/agency-agents` | تُترجم إلى أدوار ومهام في `lib/team/definitions.ts` | ✅ مُطبّق في تعريف الـ 10 موظفين |
| 10 | `mrdoob/three.js` | مكتبة | `npm i three@0.188.0` في المشروع | للعارض ثلاثي الأبعاد في `/design` أو معرض المنتجات | ✅ مثبّت في `package.json` |

إجمالي المهارات المُفعّلة في `.opencode/skills/`: **108 مجلدًا**.

## 2) كيف تعمل معًا داخل النظام

```text
AquaVision Team Hourly (Task Scheduler، كل ساعة)
   └─► scripts/team-schedule.ps1 ──► /api/cron/team
/admin/team (أو /api/cron/team)
   │  lib/team/runner.ts
   ├─► Supabase: orders / quotes / contacts / media / site_settings / activity_logs
   ├─► lib/team/autofix.ts ──► تحديثات آمنة (Meta / OG / Alt) + سجل تراجع
   ├─► lib/team/tools/index.ts  ──► agent-reach | impeccable | mempalace | n8n webhook
   └─► team_runs + notifications + last_run_at
```

- `lib/team/tools/index.ts` يشغّل الأدوات عبر `execFile` بلا shell، بمهلة زمنية، ويتجاهل الأداة الغائبة بلا تعطيل المهمة.
- `researcher.market_digest` → `agent-reach doctor` + تحليل المشاهدات.
- `tech_lead.quality_audit` → `impeccable detect` + فحص الروابط/البيانات الوصفية.
- `memory.knowledge_archive` → `mempalace status` (و`mine` عند `MEMPALACE_AUTO_MINE=true`) + أرشفة `activity_logs`.
- `operations.system_health` / `secretary.inbox_triage` → إرسال نبضة/ملخص إلى `N8N_WEBHOOK_URL` عند ضبطه.
- `office3d.asset_audit` → تدقيق الوسائط + إصدار `three` المثبّت.

## 3) الأوامر العملية

```powershell
# فحص الأدوات المحلية
.team-tools\venv-agent-reach\Scripts\agent-reach.exe doctor
.team-tools\impeccable-cli\node_modules\@impeccable\cli-windows-x64\bin\impeccable.exe detect app\admin\team
.team-tools\venv-mempalace\Scripts\mempalace.exe --palace .team-tools\palace status
.team-tools\venv-mempalace\Scripts\mempalace.exe --palace .team-tools\palace search "supabase"

# تشغيل الفريق كاملًا (بعد ضبط مفاتيح Supabase وTEAM_CRON_SECRET)
$env:TEAM_CRON_SECRET="change-me-strong-secret"
npm run team:run
```

## 4) متغيرات البيئة الاختيارية للربط الخارجي

| المتغير | الاستخدام |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | الاتصال بقاعدة البيانات والموقع (إلزامي) |
| `TEAM_CRON_SECRET` | حماية `/api/cron/team` و`npm run team:run` |
| `AGENT_REACH_BIN` / `IMPECCABLE_BIN` / `MEMPALACE_BIN` / `MEMPALACE_PALACE` | مسارات مخصصة للأدوات |
| `MEMPALACE_AUTO_MINE=true` | أرشفة ملفات المشروع تلقائيًا ضمن مهمة الذاكرة |
| `N8N_WEBHOOK_URL` | إرسال نبضة التشغيل وملخص الوارد إلى n8n |
| `OPENCLAW_GATEWAY_URL` | ربط تنبيهات السكرتير بقنوات WhatsApp/Telegram |

> **الأمان:** `SUPABASE_SERVICE_ROLE_KEY` تبقى على السيرفر فقط، ولا تُرسل لأي أداة أو Webhook خارجي.

## 5) ملاحظة حول القرص والشبكة
كان القرص ممتلئًا (10MB) وتسبّب في فشل عدة تنزيلات؛ بعد تنظيف كاش npm/uv أصبح متاحًا ~6GB. الأدوات الأساسية أعلاه مثبّتة وتعمل، ويمكن إكمال `n8n` و`openclaw` لاحقًا عند استقرار الشبكة.
