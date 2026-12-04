// Exercise the admin ledger against synthetic payments. Does not call the provider.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const { MONGODB_URI, MONGODB_DB, SMOKE_TEST_INSTANCE, SMOKE_FINANCE_TAG } = process.env;
const base = new URL(process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000');
if (SMOKE_TEST_INSTANCE !== 'true' || !['localhost', '127.0.0.1'].includes(base.hostname) ||
    new URL(MONGODB_URI).hostname !== '127.0.0.1' || !/^companion_(ci|vision_test)$/.test(MONGODB_DB) ||
    !/^[a-z0-9]{6,16}$/.test(SMOKE_FINANCE_TAG ?? '')) throw Error('Use um banco de testes local isolado.');
const password = 'Synthetic-refunds-Only-479!';
const email = name => `${name}-refunds-${SMOKE_FINANCE_TAG}@example.com`;

async function call(path, { method = 'GET', body, cookie, status = 200 } = {}) {
  const response = await fetch(new URL(path, base), {
    method, headers: { origin: base.origin, ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(25000), redirect: 'manual',
  });
  const raw = await response.text();
  assert.equal(response.status, status, method + ' ' + path + ': ' + raw.slice(0, 200));
  return { payload: raw.startsWith('{') || raw.startsWith('[') ? JSON.parse(raw) : null, cookies: response.headers.getSetCookie() };
}

if (process.argv[2] === 'prepare') {
  for (const name of ['owner', 'buyer']) {
    const result = await call('/api/auth/sign-up/email', {
      method: 'POST', body: { name, email: email(name), username: name + SMOKE_FINANCE_TAG, password, adult: true, consentVersion: '2026-12-03' },
    });
    if (name === 'owner') {
      assert.match(result.payload.user.id, /^[a-f\d]{24}$/i);
      console.log(result.payload.user.id);
    }
  }
  process.exit(0);
}

assert.equal(process.env.ZPAY_SANDBOX, 'true');
assert.equal(process.env.BILLING_TEST_INSTANCE, 'true');
assert.equal(process.env.ZPAY_ENABLED, 'true');
assert.ok(process.env.OWNER_USER_ID);
const signIn = name => call('/api/auth/sign-in/email', { method: 'POST', body: { email: email(name), password } });
const owner = (await signIn('owner')).cookies.map(value => value.split(';')[0]).join('; ');
const buyerLogin = await signIn('buyer');
const buyer = buyerLogin.cookies.map(value => value.split(';')[0]).join('; ');
const ownerId = buyerLogin.payload.user.id;
const client = await MongoClient.connect(MONGODB_URI);
try {
  const db = client.db(MONGODB_DB);
  const orders = db.collection('billing_orders');
  const period = randomUUID(), plan = randomUUID(), pack = randomUUID(), foreign = randomUUID();
  const now = Date.now();
  const end = new Date(now + 3_600_000);
  const baseOrder = { owner_id: ownerId, price_cents: 1234, status: 'paid', paid_at: new Date(), sandbox: true };
  await orders.insertMany([
    { ...baseOrder, id: plan, provider_id: 'sbx_' + plan, kind: 'plan', plan_id: 'plus' },
    { ...baseOrder, id: pack, provider_id: 'sbx_' + pack, kind: 'package', plan_id: 'extra-500k' },
    { ...baseOrder, id: foreign, provider_id: foreign, sandbox: false, kind: 'package', plan_id: 'extra-500k' },
  ]);
  await db.collection('subscription_periods').insertOne({
    id: period, owner_id: ownerId, order_id: plan, plan_id: 'plus',
    starts_at: new Date(now - 3_600_000), ends_at: end, tokens: 7000,
  });
  const wallets = db.collection('token_wallets');
  const baseWallet = { owner_id: ownerId, allowance: 7000, used: 123, reserved: 5 };
  await wallets.insertMany([
    { ...baseWallet, wallet_key: 'paid:' + period },
    { ...baseWallet, wallet_key: 'extra:' + pack, expires_at: end },
  ]);
  const route = '/api/admin/refunds';
  const body = { orderId: plan, reference: 'fixture-' + plan, amountCents: 1234, externallyConfirmed: true };
  const register = (input, status = 200, cookie = owner) => call(route, { method: 'POST', body: input, cookie, status });
  await call(route, { cookie: buyer, status: 403 });
  await register(body, 403, buyer);
  await register({ ...body, externallyConfirmed: false }, 400);
  await register({ ...body, amountCents: 1233 }, 422);
  await register({ ...body, orderId: foreign }, 404);
  assert.equal((await call('/api/usage', { cookie: buyer })).payload.allowance, 7000);
  const listing = await call(route + '?order=' + plan, { cookie: owner });
  assert.equal(listing.payload.orders[0].provider_id, 'sbx_' + plan);
  await Promise.all([register(body), register(body)]);
  const recorded = await orders.findOne({ id: plan });
  assert.equal(recorded.status, 'refunded');
  assert.equal(recorded.refund.amount_cents, 1234);
  assert.equal(await db.collection('audit_logs').countDocuments({ action: 'refund_recorded', target: plan }), 1);
  assert.ok((await db.collection('subscription_periods').findOne({ id: period })).ends_at < new Date());
  assert.equal((await call('/api/usage', { cookie: buyer })).payload.allowance, 150000);
  await register({ ...body, orderId: pack }, 409);
  await register({ ...body, orderId: pack, reference: 'fixture-' + pack });
  assert.equal((await orders.findOne({ id: pack })).status, 'refunded');
  const credits = await wallets.find({ owner_id: ownerId, wallet_key: { $in: ['paid:' + period, 'extra:' + pack] } }).toArray();
  assert.equal(credits.length, 2);
  assert.ok(credits.every(credit => credit.expires_at < new Date() && credit.used === 123 && credit.reserved === 5));
  const metricsPath = '/api/admin/metrics';
  await call(metricsPath, { cookie: buyer, status: 403 });
  await call(metricsPath + '?days=999', { cookie: owner, status: 400 });
  const week = await call(metricsPath + '?days=7', { cookie: owner });
  assert.equal(week.payload.days, 7);
  assert.ok(week.payload.current.signedInUsers >= 2);
  const finance = week.payload.finance.find(row => row.sandbox && row.product === 'plus');
  assert.ok(finance.paid >= 1234 && finance.refunds >= 1234);
  assert.ok(week.payload.finance.some(row => !row.sandbox && row.product === 'extra-500k' && row.paid >= 1234));
  const measured = week.payload.models.find(row => row.name === 'fixture/vision');
  assert.ok(measured?.tokens > 0 && measured.costSamples > 0 && measured.averageDurationMs >= 0);
  const history = (await call('/api/billing/catalog', { cookie: buyer })).payload.orders;
  assert.equal(history.find(row => row.id === plan).status, 'refunded');
  console.log('Estornos: autorização, valor integral, segregação, idempotência, auditoria e benefícios aprovados.');
  if (process.env.SMOKE_FINANCE_BROWSER === 'true') {
    const orderId = randomUUID();
    await orders.insertOne({ ...baseOrder, id: orderId, provider_id: 'sbx_' + orderId, kind: 'package', plan_id: 'extra-500k' });
    await wallets.insertOne({ ...baseWallet, wallet_key: 'extra:' + orderId, expires_at: end });
    const { chromium } = await import('playwright');
    const browser = await chromium.launch({ executablePath: process.env.SMOKE_CHROMIUM_PATH });
    try {
      const context = await browser.newContext({ baseURL: base.origin, viewport: { width: 1440, height: 950 } });
      await context.addCookies(owner.split('; ').map(entry => {
        const [name, ...value] = entry.split('=');
        return { name, value: value.join('='), url: base.origin };
      }));
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      await page.goto('/dashboard/admin');
      await page.getByRole('link', { name: 'Estornos', exact: true }).click();
      const panel = page.locator('#refunds');
      await panel.getByLabel('ID do pedido').fill(orderId);
      await panel.getByRole('button', { name: 'Consultar pedidos' }).click();
      const row = panel.locator('article').filter({ hasText: orderId });
      await row.getByRole('button', { name: 'Registrar estorno' }).click();
      const submit = panel.getByRole('button', { name: 'Confirmar registro' });
      await panel.getByLabel('Referência do reembolso').fill('fixture-browser-' + orderId);
      await panel.getByLabel('Valor reembolsado em reais').fill('12,34');
      assert.equal(await submit.isEnabled(), false);
      await panel.getByRole('checkbox', { name: /Conferi o pagamento/ }).check();
      await submit.click();
      await panel.getByRole('status').filter({ hasText: 'Estorno registrado.' }).waitFor();
      await row.getByText(/Estornado/).waitFor();
      assert.ok((await wallets.findOne({ wallet_key: 'extra:' + orderId })).expires_at < new Date());
      const out = process.env.SMOKE_SCREENSHOTS_DIR;
      if (out) {
        await mkdir(out, { recursive: true });
        await panel.screenshot({ path: resolve(out, 'estornos-desktop.png') });
      }
      await page.getByRole('link', { name: 'Indicadores', exact: true }).click();
      const metrics = page.locator('#metrics');
      await metrics.getByLabel('Período').selectOption('7');
      await metrics.getByRole('rowheader', { name: 'fixture/vision' }).waitFor();
      await metrics.getByRole('region', { name: 'Pagamentos por produto' }).getByText('Sandbox').first().waitFor();
      if (out) await metrics.screenshot({ path: resolve(out, 'indicadores-desktop.png') });
      console.log('Chromium: consulta, registro de estorno e indicadores aprovados.');
    } finally {
      await browser.close();
    }
  }

} finally {
  await client.close();
}
