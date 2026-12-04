import { productionErrors } from './env-policy.mjs';
import { checkServices } from './service-checks.mjs';

const errors = productionErrors(process.env);
if (errors.length) {
  console.error('Configuração de produção incompleta.');
  for (const error of errors) console.error('- ' + error);
  process.exitCode = 1;
} else {
  const checks = await checkServices(process.env);
  const labels = { ok: 'consulta aprovada', failed: 'consulta falhou', skipped: 'desativado' };
  for (const { name, status } of checks) console.log(name + ' — ' + labels[status]);
  if (checks.some(check => check.status === 'failed')) process.exitCode = 1;
}
