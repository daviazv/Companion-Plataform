const secret = process.env.MAINTENANCE_SECRET;
if (!secret || secret.length < 32) throw Error('Configure MAINTENANCE_SECRET com pelo menos 32 caracteres');
const base = process.env.MAINTENANCE_URL || 'http://localhost:3000';
const response = await fetch(new URL('/api/maintenance/chat', base), {
  method: 'POST', headers: { authorization: 'Bearer ' + secret },
  signal: AbortSignal.timeout(120_000), redirect: 'error',
});
if (!response.ok) throw Error('Manutenção de chat recusada: ' + response.status);
const result = await response.json();
console.log(JSON.stringify(result));
if (result.failed) process.exitCode = 1;
