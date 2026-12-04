import {productionErrors} from './env-policy.mjs';
const errors=productionErrors(process.env);
if(errors.length){console.error('Configuração de produção incompleta:\n'+errors.map(e=>'- '+e).join('\n'));process.exitCode=1;}else console.log('Configuração de produção: validação estrutural aprovada. Conectividade ainda deve ser testada.');
