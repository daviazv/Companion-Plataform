import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const port = process.env.PORT || '3000';
const configuredSecret = process.env.MAINTENANCE_SECRET;
const secret = configuredSecret && configuredSecret.length >= 32 ? configuredSecret : randomBytes(32).toString('hex');
const next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '0.0.0.0'], {
  stdio: 'inherit', env: { ...process.env, MAINTENANCE_SECRET: secret },
});
const endpoint = `http://127.0.0.1:${port}/api/maintenance/chat`;
let stopped = false;
let timer;
let attempts = 0;
async function tick() {
  try {
    const result = await fetch(endpoint, {
      method: 'POST', headers: { authorization: 'Bearer ' + secret }, redirect: 'error',
      signal: AbortSignal.timeout(110_000),
    });
    if (!result.ok) throw Error('HTTP ' + result.status);
    const summary = await result.json();
    if (summary.failed) console.warn('Rotina de chat: entregas pendentes após falha', summary.failed);
    attempts = 0;
  } catch (error) {
    attempts++;
    if (!stopped && (attempts === 2 || attempts % 10 === 0)) console.warn('Rotina de chat indisponível:', error.message);
  } finally {
    if (!stopped) timer = setTimeout(tick, 60_000);
  }
}
timer = setTimeout(tick, 8_000);
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => {
  stopped = true;
  clearTimeout(timer);
  next.kill(signal);
});
next.once('error', error => {
  console.error(error.message);
  process.exit(1);
});
next.once('exit', (code, signal) => process.exit(code ?? (stopped ? 0 : signal ? 1 : 0)));
