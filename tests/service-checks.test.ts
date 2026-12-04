import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkServices } from '../scripts/service-checks.mjs';

const config = {
  MONGODB_URI: 'mongodb://fake-local',
  SMTP_HOST: 'mail.example.com',
  SMTP_USER: 'fixture',
  SMTP_PASSWORD: 'fixture-smtp',
  SMTP_PORT: '587',
  KAFOX_API_KEY: 'fixture-kafox',
  KAFOX_VISION_MODEL: 'fixture/vision',
  ZPAY_ENABLED: 'true',
  ZPAY_SANDBOX: 'true',
  ZPAY_CLIENT_ID: 'fixture-id',
  ZPAY_CLIENT_SECRET: 'fixture-zpay',
};

function services() {
  return {
    createMongo: () => ({
      db: () => ({
        command: async () => ({ setName: 'rs0' }),
        collection: () => ({ findOne: async () => ({ id: 'free' }) }),
      }),
      close: async () => {},
    }),
    createMail: (options: { requireTLS: boolean }) => ({
      verify: async () => options.requireTLS,
      close: () => {},
    }),
  };
}

test('provider checks issue read-only requests for the catalog and sandbox status', async () => {
  const calls: string[] = [];
  const checks = await checkServices(config, {
    ...services(),
    get: async (input, options) => {
      assert.equal(options?.method, 'GET');
      assert.equal(options?.redirect, 'error');
      const url = String(input);
      calls.push(url);
      return url.endsWith('/models')
        ? Response.json({ data: [{ id: 'kafox-free' }, { id: 'fixture/vision' }] })
        : Response.json({ balance: 100, sandbox: true, currency: 'BRL' });
    },
  });
  assert.deepEqual(calls.toSorted(), ['https://api.kafox.dev/v1/models', 'https://zpaysolution.com/api/v1/sandbox/balance']);
  assert.ok(checks.every(check => check.status === 'ok'));
});

test('reports an unavailable model and skips disabled payments', async () => {
  const checks = await checkServices({ ...config, ZPAY_ENABLED: 'false' }, {
    ...services(),
    get: async () => Response.json({ data: [{ id: 'kafox-free' }] }),
  });
  assert.equal(checks.find(check => check.name === 'Kafox')?.status, 'failed');
  assert.equal(checks.find(check => check.name === 'Z.PAY')?.status, 'skipped');
});

test('rejects insecure provider URLs and omits connector error details', async () => {
  const checks = await checkServices({ ...config, KAFOX_BASE_URL: 'http://insecure.example/v1', ZPAY_ENABLED: 'false' }, {
    ...services(),
    createMail: () => { throw Error('fixture-smtp sensitive data'); },
    get: async () => { throw Error('The insecure URL must never be contacted'); },
  });
  assert.deepEqual(checks.filter(check => check.status === 'failed').map(check => check.name), ['SMTP', 'Kafox']);
  assert.doesNotMatch(JSON.stringify(checks), /fixture-smtp|sensitive data/);
});
