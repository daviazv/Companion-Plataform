import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import nodemailer from 'nodemailer';
import { smtpOptions } from '../src/modules/auth/smtp-options.mjs';

const base = new URL(process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000');
const capture = process.env.SMOKE_SMTP_DIR;
if (process.env.SMOKE_TEST_INSTANCE !== 'true' || !['localhost', '127.0.0.1'].includes(base.hostname) || !capture ||
    process.env.SMTP_HOST !== '127.0.0.1' || process.env.SMTP_PORT !== '3061') throw Error('Use uma instalação de testes isolada.');

const name = randomUUID().replaceAll('-', '').slice(0, 15);
const email = 'mail-' + name + '@example.com';
const oldPassword = 'Synthetic-password-old-748!';
const newPassword = 'Synthetic-password-new-859!';

async function call(path, { method = 'GET', body, cookie } = {}) {
  return fetch(new URL(path, base), {
    method, redirect: 'manual', signal: AbortSignal.timeout(15000),
    headers: { origin: base.origin, ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function linkFromMail(route) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const raw = await readFile(capture + '/mail.ndjson', 'utf8').catch(error => {
      if (error.code === 'ENOENT') return '';
      throw error;
    });
    for (const line of raw.trim().split('\n').filter(Boolean)) {
      const message = JSON.parse(line);
      if (!message.to.includes(email)) continue;
      const content = message.raw.replace(/=\r?\n/g, '').replace(/=([a-f0-9]{2})/gi, (_, value) => String.fromCharCode(parseInt(value, 16)));
      for (const text of content.split(/\r?\n/)) {
        if (!text.startsWith(base.origin + route)) continue;
        return new URL(text);
      }
    }
    await wait(100);
  }
  throw Error('A mensagem de teste não chegou.');
}

const smtp = nodemailer.createTransport(smtpOptions(process.env));
try { assert.equal(await smtp.verify(), true); } finally { smtp.close(); }
const mailStatus = await call('/api/account/mail-status');
assert.equal((await mailStatus.json()).enabled, true);
const signup = await call('/api/auth/sign-up/email', { method: 'POST', body: {
  name: 'Conta de e-mail de teste', email, username: 'mail' + name, password: oldPassword,
  adult: true, consentVersion: '2026-12-03', callbackURL: base.origin + '/login',
} });
assert.equal(signup.status, 200);
const login = password => call('/api/auth/sign-in/email', { method: 'POST', body: { email, password } });
assert.equal((await login(oldPassword)).status, 403);
const verified = await call(await linkFromMail('/api/auth/verify-email?'));
assert.ok([200, 302].includes(verified.status));
assert.doesNotMatch(verified.headers.get('location') ?? '', /error=/i);
const previousLogin = await login(oldPassword);
assert.equal(previousLogin.status, 200);
const previousCookie = previousLogin.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
assert.ok(previousCookie);
const requested = await call('/api/auth/request-password-reset', { method: 'POST', body: {
  email, redirectTo: base.origin + '/reset-password',
} });
assert.equal(requested.status, 200);
const redirect = await call(await linkFromMail('/api/auth/reset-password/'));
assert.equal(redirect.status, 302);
const destination = new URL(redirect.headers.get('location'), base);
assert.equal(destination.pathname, '/reset-password');
const token = destination.searchParams.get('token');
assert.ok(token);
const reset = await call('/api/auth/reset-password', { method: 'POST', body: { token, newPassword } });
assert.equal(reset.status, 200);
const invalidated = await call('/api/auth/get-session', { cookie: previousCookie });
assert.equal(invalidated.status, 200);
assert.equal(await invalidated.json(), null);
const reused = await call('/api/auth/reset-password', { method: 'POST', body: { token, newPassword: oldPassword } });
assert.equal(reused.ok, false);
assert.equal((await login(oldPassword)).status, 401);
let currentLogin = await login(newPassword);
if (currentLogin.status === 429) {
  const cooldown = Number(currentLogin.headers.get('x-retry-after'));
  assert.ok(cooldown > 0 && cooldown <= 15);
  await wait(cooldown * 1000 + 250);
  currentLogin = await login(newPassword);
}
assert.equal(currentLogin.status, 200);
console.log('SMTP com STARTTLS: cadastro, confirmação, recuperação única e revogação de sessões aprovados.');
