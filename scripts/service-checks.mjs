import { MongoClient } from 'mongodb';
import nodemailer from 'nodemailer';
import { smtpOptions } from '../src/modules/auth/smtp-options.mjs';

async function probe(name, work) {
  try {
    return { name, status: await work() ? 'ok' : 'failed' };
  } catch {
    // Provider errors may contain connection strings, credentials or response bodies.
    return { name, status: 'failed' };
  }
}

export async function checkServices(env, {
  createMongo = (uri, options) => new MongoClient(uri, options),
  createMail = options => nodemailer.createTransport(options),
  get = globalThis.fetch,
} = {}) {
  const mongo = probe('MongoDB', async () => {
    const client = createMongo(env.MONGODB_URI, { serverSelectionTimeoutMS: 6500, timeoutMS: 6500 });
    try {
      const db = client.db(env.MONGODB_DB || 'companion');
      const topology = await db.command({ hello: 1 });
      if (!topology.setName && topology.msg !== 'isdbgrid') return false;
      const plan = await db.collection('plans').findOne({ id: 'free' }, { projection: { id: 1 } });
      return plan?.id === 'free';
    } finally { await client.close(); }
  });

  const mail = probe('SMTP', async () => {
    const transport = createMail(smtpOptions(env));
    try { return await transport.verify(); }
    finally { transport.close(); }
  });

  const kafox = probe('Kafox', async () => {
    const url = new URL((env.KAFOX_BASE_URL || 'https://api.kafox.dev/v1').replace(/\/+$/, '') + '/models');
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    const response = await get(url, {
      method: 'GET', headers: { authorization: 'Bearer ' + env.KAFOX_API_KEY },
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return false;
    const body = await response.json();
    if (!Array.isArray(body?.data)) return false;
    const models = new Set(body.data.map(model => model?.id));
    return models.has(env.KAFOX_DEFAULT_MODEL || 'kafox-free') &&
      (!env.KAFOX_VISION_MODEL || models.has(env.KAFOX_VISION_MODEL));
  });

  const finance = env.ZPAY_ENABLED !== 'true'
    ? Promise.resolve({ name: 'Z.PAY', status: 'skipped' })
    : probe('Z.PAY', async () => {
      const sandbox = env.ZPAY_SANDBOX === 'true';
      const url = 'https://zpaysolution.com/api/v1' + (sandbox ? '/sandbox/balance' : '/fees');
      const response = await get(url, {
        method: 'GET', headers: { 'client-id': env.ZPAY_CLIENT_ID, 'client-secret': env.ZPAY_CLIENT_SECRET },
        redirect: 'error', signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return false;
      const data = await response.json();
      return sandbox ? data?.sandbox === true && typeof data.balance === 'number' && data.currency === 'BRL' : data !== null && typeof data === 'object';
    });

  return Promise.all([mongo, mail, kafox, finance]);
}
