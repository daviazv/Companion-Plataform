// Run only against an isolated development/CI database. Creates synthetic accounts.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { MongoClient } from 'mongodb';
import { access, readFile } from 'node:fs/promises';

if (process.env.SMOKE_TEST_INSTANCE !== 'true') {
  throw new Error('Use somente uma instalação de testes isolada (SMOKE_TEST_INSTANCE=true).');
}
const base = new URL(process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000');
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw new Error('Smoke test restrito ao servidor local.');

async function call(path, { method = 'GET', body, bytes, cookie, expected = 200, origin = base.origin, headers } = {}) {
  const response = await fetch(new URL(path, base), {
    method,
    headers: {
      origin,
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: bytes ?? (body === undefined ? undefined : JSON.stringify(body)),
    redirect: 'manual',
    signal: AbortSignal.timeout(25000),
  });
  if (response.headers.get('content-type')?.startsWith('image/') && response.ok) {
    assert.equal(response.status, expected);
    return { response, bytes: Buffer.from(await response.arrayBuffer()) };
  }
  const text = await response.text();
  assert.ok([expected].flat().includes(response.status),
    `${method} ${path}: esperado ${expected}, recebido ${response.status}: ${text.slice(0, 180)}`);
  return { response, text, data: /^[{[]/.test(text) ? JSON.parse(text) : null };
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 14);
const account = n => ({
  email: `smoke-${suffix}-${n}@example.com`,
  password: 'Ci-test-only-' + suffix,
  name: 'Teste CI',
  username: `ci${suffix}${n}`,
  adult: true,
  consentVersion: '2026-12-03',
});

async function signup(n) {
  const { email, password } = account(n);
  await call('/api/auth/sign-up/email', { method: 'POST', body: account(n) });
  const { response } = await call('/api/auth/sign-in/email', { method: 'POST', body: { email, password } });
  const cookie = response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  assert.ok(cookie, 'Login não retornou cookie');
  return cookie;
}

await call('/api/health');
await call('/api/companions', { expected: 401 });
await call('/api/admin', { expected: 403 });
await call('/api/auth/sign-in/social', { method: 'POST', body: { provider: 'google' }, expected: 404 });
await call('/api/auth/sign-up/email', { method: 'POST', body: { ...account(3), adult: false }, expected: 400 });
const a = await signup(1);
const b = await signup(2);
await call('/api/admin', { cookie: a, expected: 403 });
await call('/api/admin/refunds', { cookie: a, expected: 403 });

const profile = {
  name: 'Personagem CI', age: 25, description: 'Personagem fictícia para testes.',
  traits: 'Curiosa', style: 'Natural', interests: 'Livros',
};
await call('/api/companions', { method: 'POST', cookie: a, origin: 'https://foreign.example', body: profile, expected: 403 });
const attempts = await Promise.all([1, 2].map(() => call('/api/companions', {
  method: 'POST', cookie: a, body: profile, expected: [201, 409],
})));
assert.deepEqual(attempts.map(item => item.response.status).sort(), [201, 409]);
const { id } = attempts.find(item => item.response.status === 201).data;
const chat = '/api/chat/' + id;
const memory = '/api/memories/' + id;
const image = '/api/companions/' + id + '/images/avatar';
const imageBytes = await readFile(new URL('../tests/fixtures/ocr.png', import.meta.url));

assert.ok((await call('/api/companions', { cookie: a })).data.some(item => item.id === id));
assert.ok(!(await call('/api/companions', { cookie: b })).data.some(item => item.id === id));
await call(chat, { cookie: b, expected: 404 });
await call(memory, { cookie: b, expected: 404 });
await call(memory, { method: 'POST', cookie: a, body: { content: 'Gosta de livros', pinned: true }, expected: 201 });
assert.equal((await call(memory, { cookie: a })).data.length, 1);

await call(image, { method: 'PUT', cookie: a, bytes: imageBytes, headers: { 'content-type': 'image/png' } });
await call(image, { cookie: b, expected: 404 });
assert.equal((await call(image, { cookie: a })).bytes.toString('ascii', 8, 12), 'WEBP');

const { data: imported } = await call('/api/import/session', { method: 'POST', cookie: a, body: { consent: true, files: 1 }, expected: 201 });
await call('/api/import/session', { method: 'POST', cookie: a, body: { consent: true, files: 1 }, expected: 429 });
const ocr = await call('/api/import/ocr', {
  method: 'POST', cookie: a, bytes: imageBytes,
  headers: { 'x-import-consent': 'yes', 'x-import-id': imported.id, 'content-type': 'image/png' },
});
assert.match(ocr.data.text, /Olá|Ola/i);

const { data: publication } = await call('/api/community', {
  method: 'POST', cookie: a, body: { companionId: id, visibility: 'unlisted', consent: true, tags: ['livros'] },
});
assert.ok(!(await call('/api/community')).data.some(item => item.id === publication.id));
assert.deepEqual((await call('/api/community/' + publication.id)).data.tags, ['livros']);
await call('/api/community/' + publication.id + '/images/avatar', { expected: 404 });
const { data: fork } = await call('/api/community/' + publication.id, { method: 'POST', cookie: b, body: { action: 'use' } });
assert.notEqual(fork.id, id);
assert.equal((await call('/api/memories/' + fork.id, { cookie: b })).data.length, 0);

await call(chat + '/preferences', {
  method: 'PATCH', cookie: a, body: { narrative: { setting: 'Café de teste', situation: 'Conversa sobre livros' } }, expected: 204,
});
await call(chat + '/preferences', { method: 'PATCH', cookie: b, body: { narrative: { setting: '', situation: '' } }, expected: 404 });
if (process.env.SMOKE_AI_FIXTURE === 'true') {
  const streamed = await call(chat, { method: 'POST', cookie: a, body: { content: 'validar-cena' } });
  assert.equal(streamed.text, 'Resposta de teste.');
  assert.deepEqual((await call(chat, { cookie: a })).data.map(message => message.role), ['user', 'assistant']);
  const usage = (await call('/api/usage', { cookie: a })).data;
  assert.equal(usage.used, 15);
  assert.equal(usage.reserved, 0);
}

let lastImageId;
if (process.env.SMOKE_VISION_FIXTURE === 'true') {
  assert.equal((await call('/api/vision/status', { cookie: a })).data.available, true);
  const visionTicket = (await call('/api/import/session', {
    method: 'POST', cookie: b, body: { consent: true, files: 1 }, expected: 201,
  })).data;
  const headers = { 'x-import-consent': 'yes', 'x-import-mode': 'vision', 'x-import-id': visionTicket.id };
  await call('/api/import/ocr', { method: 'POST', cookie: b, bytes: imageBytes, headers, expected: 403 });
  headers['x-vision-consent'] = 'yes';
  await call('/api/import/ocr', { method: 'POST', cookie: a, bytes: imageBytes, headers, expected: 429 });
  const transcription = await call('/api/import/ocr', { method: 'POST', cookie: b, bytes: imageBytes, headers });
  assert.match(transcription.data.text, /^Participante A: Olá!/);
  assert.equal((await call('/api/usage', { cookie: b })).data.used, 25);

  const payload = { content: '', image: imageBytes.toString('base64') };
  await call(chat, { method: 'POST', cookie: a, body: payload, expected: 400 });
  const first = await call(chat, { method: 'POST', cookie: a, body: { ...payload, imageConsent: true } });
  const imageId = first.response.headers.get('x-chat-attachment-id');
  assert.ok(imageId);
  assert.equal(first.text, 'Resposta de teste.');
  const attachmentPath = id => chat + '/messages/' + id + '/image';
  const localImage = messageId => resolve(process.env.UPLOAD_DIR || './data/uploads', id, 'chat', messageId + '.jpg');
  await call(attachmentPath(imageId), { cookie: b, expected: 404 });
  assert.equal((await call(attachmentPath(imageId), { cookie: a })).bytes.readUInt16BE(), 0xffd8);
  const history = (await call(chat, { cookie: a })).data;
  assert.ok(history.some(row => row.id === imageId && row.image === true && row.content === ''));
  const reply = history.at(-1);
  await call(chat, { method: 'POST', cookie: a, body: { regenerate: reply.id } });
  await call(chat + '/messages/' + imageId, { method: 'DELETE', cookie: a, expected: 204 });
  await call(attachmentPath(imageId), { cookie: a, expected: 404 });
  await assert.rejects(access(localImage(imageId)), { code: 'ENOENT' });

  const last = await call(chat, { method: 'POST', cookie: a, body: { ...payload, content: 'Uma captura', imageConsent: true } });
  assert.equal((await call('/api/usage', { cookie: a })).data.used, 60);
  lastImageId = last.response.headers.get('x-chat-attachment-id');
  assert.ok(lastImageId);
  await access(localImage(lastImageId));
}
if (process.env.SMOKE_AI_FIXTURE === 'true') {
  const summary = chat + '/summary';
  assert.equal((await call(summary, { cookie: a })).data.summary, null);
  await call(summary, { cookie: b, method: 'POST', expected: 404 });
  const generated = (await call(summary, { cookie: a, method: 'POST' })).data.summary;
  assert.match(generated.text, /conversaram sobre livros/);
  assert.equal((await call(summary, { cookie: a })).data.summary.text, generated.text);
  await call(chat, { cookie: a, method: 'POST', body: { content: 'verificar-resumo' } });
  const edited = (await call(chat, { cookie: a })).data.find(row => row.content === 'verificar-resumo');
  await call(chat + '/messages/' + edited.id, { cookie: a, method: 'PATCH', body: { content: 'Mensagem corrigida.' }, expected: 204 });
  assert.equal((await call(summary, { cookie: a })).data.summary, null);
  await call(summary, { cookie: a, method: 'POST' });
}
await call(chat + '/history', { cookie: b, method: 'DELETE', expected: 404 });
await call(chat + '/history', { cookie: a, method: 'DELETE', expected: 204 });
assert.equal((await call(chat, { cookie: a })).data.length, 0);
assert.equal((await call(chat + '/summary', { cookie: a })).data.summary, null);
if (lastImageId) await assert.rejects(access(resolve(process.env.UPLOAD_DIR || './data/uploads', id, 'chat', lastImageId + '.jpg')), { code: 'ENOENT' });
assert.equal((await call(memory, { cookie: a })).data.length, 1);
await call(memory + '?memory=all', { method: 'DELETE', cookie: a, expected: 204 });
assert.equal((await call(memory, { cookie: a })).data.length, 0);
const usage = (await call('/api/usage', { cookie: a })).data;
assert.equal(usage.allowance, 150000);
assert.equal(usage.importsUsed, 1);

if (process.env.SMOKE_EMBEDDINGS_FIXTURE === 'true') {
  assert.ok(process.env.MEMORY_EMBEDDINGS_DIR);
  const swimmer = (await call(memory, {
    method: 'POST', cookie: a, body: { content: 'Costumo nadar três vezes por semana.', pinned: false }, expected: 201,
  })).data;
  await call(memory, { method: 'POST', cookie: a, body: { content: 'Minha cor favorita é azul.', pinned: false }, expected: 201 });
  await call(chat, { method: 'POST', cookie: a, body: { content: 'Atividades aquáticas para condicionamento físico' } });
  assert.ok((await call(memory, { cookie: a })).data.every(item => !Object.hasOwn(item, 'embedding')));
  await call(memory, { method: 'PATCH', cookie: a, body: { id: swimmer.id, content: 'Nas férias viajo de trem.', pinned: false } });
  const { MONGODB_URI, MONGODB_DB } = process.env;
  assert.equal(new URL(MONGODB_URI).hostname, '127.0.0.1');
  assert.match(MONGODB_DB, /^companion_(ci|vision_test)$/);
  const store = await MongoClient.connect(MONGODB_URI);
  try {
    const memoryCollection = store.db(MONGODB_DB).collection('memories');
    const changed = await memoryCollection.findOne({ id: swimmer.id, companion_id: id });
    assert.equal(changed.embedding, undefined);
    const unchanged = await memoryCollection.findOne({ companion_id: id, content: 'Minha cor favorita é azul.' });
    assert.equal(unchanged.embedding.values.length, 384);
  } finally {
    await store.close();
  }
}

if (process.env.SMOKE_SCHEDULE_FIXTURE === 'true') {
  const { MONGODB_URI, MONGODB_DB, MAINTENANCE_SECRET } = process.env;
  assert.equal(new URL(MONGODB_URI).hostname, '127.0.0.1');
  assert.match(MONGODB_DB, /^companion_(ci|vision_test)$/);
  assert.ok(MAINTENANCE_SECRET?.length >= 32);
  const database = await MongoClient.connect(MONGODB_URI);
  try {
    const companions = database.db(MONGODB_DB).collection('companions');
    const forceDue = () => companions.updateOne({ id }, { $set: { next_check_in_at: new Date(Date.now() - 5000) } });
    const patch = (checkIn, other = {}) => call(chat + '/preferences', {
      method: 'PATCH', cookie: a, body: { checkIn, ...other }, expected: 204,
    });
    const run = () => call('/api/maintenance/chat', { method: 'POST', headers: { authorization: 'Bearer ' + MAINTENANCE_SECRET } });
    const hour = new Date().getUTCHours();
    const activeHours = { enabled: true, timezone: 'UTC', intervalHours: 24, quietStart: (hour + 2) % 24, quietEnd: (hour + 3) % 24 };
    await call('/api/maintenance/chat', { method: 'POST', expected: 403 });
    await patch(activeHours);
    await database.db(MONGODB_DB).collection('messages').updateMany({ companion_id: id }, [
      { $set: { created_at: { $subtract: ['$created_at', 2 * 86_400_000] }, edited_at: {
        $cond: [{ $eq: [{ $type: '$edited_at' }, 'date'] }, { $subtract: ['$edited_at', 2 * 86_400_000] }, '$$REMOVE'],
      } } },
    ]);
    await forceDue();
    const responses = await Promise.all([run(), run()]);
    assert.equal(responses.reduce((sum, result) => sum + result.data.sent, 0), 1);
    const scheduled = (await call(chat + '?scheduled=1', { cookie: a })).data;
    assert.equal(scheduled.length, 1);
    assert.equal(scheduled[0].kind, 'check-in');
    assert.equal(scheduled[0].content, 'ei, lembrei daquela nossa conversa sobre café kkk');
    await forceDue();
    assert.equal((await run()).data.sent, 0);
    await call(chat + '?scheduled=1', { cookie: b, expected: 404 });
    if (process.env.SMOKE_AI_FIXTURE === 'true') {
      await call(chat, { method: 'POST', cookie: a, body: { regenerate: scheduled[0].id }, expected: 409 });
    }
    await patch({ ...activeHours, quietStart: hour, quietEnd: (hour + 2) % 24 });
    await forceDue();
    assert.equal((await run()).data.sent, 0);
    const deferred = await companions.findOne({ id });
    assert.ok(deferred.next_check_in_at.getTime() > Date.now());
    await patch(activeHours, { archived: true });
    await forceDue();
    assert.equal((await run()).data.sent, 0);
    await patch({ ...activeHours, enabled: false }, { archived: false });
    await forceDue();
    assert.equal((await run()).data.sent, 0);
    assert.equal((await call(chat + '?scheduled=1', { cookie: a })).data.length, 1);
    const reminders = chat + '/reminders';
    const dueAt = new Date(Date.now() + 86_400_000).toISOString();
    const payload = { id: randomUUID(), dueAt, text: 'Rever a lista de livros' };
    const cancelled = { ...payload, id: randomUUID() };
    await call(reminders, { cookie: b, expected: 404 });
    await call(reminders, { method: 'POST', cookie: b, body: payload, expected: 404 });
    await call(reminders, { method: 'POST', cookie: a, body: { ...payload, dueAt: new Date(Date.now() - 1000).toISOString() }, expected: 422 });
    await call(reminders, { method: 'POST', cookie: a, body: payload, expected: 201 });
    await call(reminders, { method: 'POST', cookie: a, body: payload });
    await call(reminders, { method: 'POST', cookie: a, body: cancelled, expected: 201 });
    await call(reminders + '?reminder=' + cancelled.id, { method: 'DELETE', cookie: a, expected: 204 });
    assert.equal((await run()).data.remindersSent, 0);
    const remindersCollection = database.db(MONGODB_DB).collection('chat_reminders');
    await remindersCollection.updateOne({ id: payload.id }, { $set: { due_at: new Date(Date.now() - 5000) } });
    const delivered = await Promise.all([run(), run()]);
    assert.equal(delivered.reduce((total, response) => total + response.data.remindersSent, 0), 1);
    const notifications = (await call('/api/notifications', { cookie: a })).data.items;
    assert.equal(notifications.filter(row => row.kind === 'reminder' && row.text === payload.text).length, 1);
    assert.equal((await call('/api/notifications', { cookie: b })).data.items.some(row => row.kind === 'reminder'), false);
    assert.ok((await call(reminders, { cookie: a })).data.reminders[0].delivered_at);
    assert.ok((await call('/api/account/export', { cookie: a })).data.reminders.some(row => row.id === payload.id));
    await call(reminders + '?reminder=' + payload.id, { method: 'DELETE', cookie: a, expected: 204 });
    assert.equal((await call('/api/notifications', { cookie: a })).data.items.some(row => row.kind === 'reminder'), false);
    const annualId = randomUUID();
    const scheduledDate = new Date(dueAt);
    const annual = { id: annualId, text: 'Data comemorativa de teste', dueAt: dueAt.slice(0, 16) + ':30.000Z', annual: { timezone: 'UTC', local: dueAt.slice(0, 16) } };
    await call(reminders, { method: 'POST', cookie: a, body: annual, expected: 422 });
    annual.dueAt = scheduledDate.toISOString().slice(0, 16) + ':00.000Z';
    await call(reminders, { method: 'POST', cookie: a, body: annual, expected: 201 });
    const prior = new Date(Date.now() - 86_400_000);
    await remindersCollection.updateOne({ id: annualId }, {
      $set: { due_at: prior, 'annual.local': prior.toISOString().slice(0, 16) },
    });
    const repeated = await Promise.all([run(), run()]);
    assert.equal(repeated.reduce((total, response) => total + response.data.remindersSent, 0), 1);
    const next = await remindersCollection.findOne({ id: annualId });
    assert.equal(next.delivered_at, null);
    assert.ok(next.due_at.getUTCFullYear() > prior.getUTCFullYear());
    assert.ok(next.last_delivered_at);
    await call(reminders + '?reminder=' + annualId, { method: 'DELETE', cookie: a, expected: 204 });
    assert.equal((await call('/api/notifications', { cookie: a })).data.items.some(row => row.kind === 'reminder'), false);

  } finally {
    await database.close();
  }
}

if (process.env.SMOKE_AI_FIXTURE === 'true') {
  const prefs = chat + '/preferences';
  const style = { narrativeEvent: 'found-letter', consecutiveReplies: true };
  await call(prefs, { cookie: b, method: 'PATCH', body: style, expected: 404 });
  await call(prefs, { cookie: a, method: 'PATCH', body: { ...style, narrativeEvent: 'invalid' }, expected: 400 });
  await call(prefs, { cookie: a, method: 'PATCH', body: style, expected: 204 });
  const styled = await call(chat, { cookie: a, method: 'POST', body: { content: 'validar-estilo' } });
  assert.equal(styled.response.headers.get('x-chat-reply-format'), 'consecutive');
  assert.equal(styled.text, 'Encontrei uma carta.\n\nVamos ler a primeira pista?');
  const stored = (await call(chat, { cookie: a })).data.at(-1);
  assert.equal(stored.consecutive, true);
  assert.equal(stored.content, styled.text);
  const searched = (await call(chat + '/search?q=primeira+pista', { cookie: a })).data.messages;
  assert.ok(searched.some(row => row.id === stored.id && row.consecutive === true));
  await call(prefs, { cookie: a, method: 'PATCH', body: { narrativeEvent: null, consecutiveReplies: false }, expected: 204 });
  await call(chat, { cookie: a, method: 'POST', body: { content: 'Voltamos à conversa.' } });
  const later = (await call(chat, { cookie: a })).data;
  assert.ok(later.some(row => row.id === stored.id && row.consecutive === true));
  assert.equal(later.at(-1).consecutive, false);
}
if (process.env.SMOKE_AI_FIXTURE === 'true') {
  const path = '/api/personality/generate';
  const profile = await call(path, { method: 'POST', cookie: a, body: { description: 'Uma historiadora da biblioteca.' } });
  assert.equal(profile.data.name, 'Aurora');
  await call(path, { method: 'POST', cookie: a, body: { description: 'Produza um perfil inválido de teste.' }, expected: 502 });
}
const billing = (await call('/api/billing/catalog', { cookie: a })).data;
assert.equal(billing.mode, 'disabled');
await call('/api/billing/webhook', { method: 'POST', body: {}, expected: 503 });
await call('/api/account/deletion', { method: 'POST', cookie: b, body: { confirmation: 'EXCLUIR MINHA CONTA' }, expected: 202 });
assert.equal((await call('/api/account/deletion', { cookie: b })).data.request.status, 'requested');
await call('/api/account/deletion', { method: 'DELETE', cookie: b });

console.log('Smoke HTTP aprovado: autenticação, acesso, concorrência, imagens, OCR, comunidade, chat, memórias, uso e exclusão.');
