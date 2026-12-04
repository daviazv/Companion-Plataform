// Return names of invalid settings only; never log credentials or connection strings.
export function productionErrors(env){
 const errors=[];const present=k=>typeof env[k]==='string'&&env[k].trim().length>0;
 for(const k of ['MONGODB_URI','BETTER_AUTH_SECRET','BETTER_AUTH_URL','KAFOX_API_KEY','SMTP_HOST','SMTP_USER','SMTP_PASSWORD','SMTP_FROM'])if(!present(k))errors.push(k+' obrigatório');
 if(present('MONGODB_URI')&&!/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI))errors.push('MONGODB_URI inválido');
 if(present('BETTER_AUTH_SECRET')&&(env.BETTER_AUTH_SECRET.length<32||/placeholder|change.?me/i.test(env.BETTER_AUTH_SECRET)))errors.push('BETTER_AUTH_SECRET deve ser aleatório e ter pelo menos 32 caracteres');
 try{const u=new URL(env.BETTER_AUTH_URL);if(u.protocol!=='https:'||u.pathname!=='/'||u.username||u.password||u.search||u.hash)throw Error();}catch{errors.push('BETTER_AUTH_URL deve ser uma origem HTTPS');}
 const port=Number(env.SMTP_PORT||587);if(!Number.isInteger(port)||port<1||port>65535)errors.push('SMTP_PORT inválido');
 if(env.ZPAY_ENABLED==='true'){
  for(const k of ['ZPAY_CLIENT_ID','ZPAY_CLIENT_SECRET'])if(!present(k))errors.push(k+' obrigatório');
  const sandbox=env.ZPAY_SANDBOX;if(!['true','false'].includes(sandbox)||sandbox!==env.BILLING_TEST_INSTANCE)errors.push('Ambiente Z.PAY inconsistente');
  if(!present(sandbox==='true'?'ZPAY_SANDBOX_WEBHOOK_SECRET':'ZPAY_WEBHOOK_SECRET'))errors.push('Segredo do webhook obrigatório');
 }
 if(present('MAINTENANCE_SECRET')&&env.MAINTENANCE_SECRET.length<32)errors.push('MAINTENANCE_SECRET muito curto');
 return errors;
}
