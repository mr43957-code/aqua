// tests/mail.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  mailRows,
  isMailConfigured,
  getAdminEmail,
  getMailFrom,
} from '../lib/utils/mail.ts';

function withEnv(vars, fn) {
  const previous = {};
  for (const key of Object.keys(vars)) {
    previous[key] = process.env[key];
    if (vars[key] === undefined) delete process.env[key];
    else process.env[key] = vars[key];
  }
  try {
    return fn();
  } finally {
    for (const key of Object.keys(vars)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test('escapeHtml يهرّب الوسوم والاقتباسات', () => {
  assert.equal(
    escapeHtml('<script>"x" & \'y\'</script>'),
    '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;'
  );
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(123), '123');
});

test('mailRows يتجاهل القيم الفارغة ويهرّب المحتوى', () => {
  const html = mailRows([
    ['الاسم', 'أحمد'],
    ['فارغ', ''],
    ['غير معرف', undefined],
    ['خطر', '<b>x</b>'],
  ]);
  assert.ok(html.includes('أحمد'));
  assert.ok(!html.includes('فارغ'));
  assert.ok(!html.includes('غير معرف'));
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
});

test('getAdminEmail و getMailFrom يتجاهلان العناوين الوهمية', () => {
  withEnv(
    {
      ADMIN_NOTIFICATION_EMAIL: 'admin@example.com',
      MAIL_FROM: 'noreply@example.com',
    },
    () => {
      assert.equal(getAdminEmail(), 'admin@example.com');
      assert.equal(getMailFrom(), 'noreply@example.com');
    }
  );

  withEnv(
    {
      ADMIN_NOTIFICATION_EMAIL: 'admin@yourdomain.com',
      MAIL_FROM: 'noreply@yourdomain.com',
    },
    () => {
      assert.equal(getAdminEmail(), null);
      assert.equal(getMailFrom(), null);
    }
  );

  withEnv({ ADMIN_NOTIFICATION_EMAIL: undefined, MAIL_FROM: undefined }, () => {
    assert.equal(getAdminEmail(), null);
    assert.equal(getMailFrom(), null);
  });
});

test('isMailConfigured يتطلب كل المتغيرات', () => {
  withEnv(
    {
      RESEND_API_KEY: 're_test',
      MAIL_FROM: 'noreply@example.com',
      ADMIN_NOTIFICATION_EMAIL: 'admin@example.com',
    },
    () => assert.equal(isMailConfigured(), true)
  );

  withEnv(
    {
      RESEND_API_KEY: undefined,
      MAIL_FROM: 'noreply@example.com',
      ADMIN_NOTIFICATION_EMAIL: 'admin@example.com',
    },
    () => assert.equal(isMailConfigured(), false)
  );
});
