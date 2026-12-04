import { sameOrigin } from '@/modules/security/origin';
import {session} from '@/modules/auth/session';
import {col,transaction,lockOwner,insert} from '@/database';
import {entitlement} from '@/modules/billing/service';
import {IMPORT_SESSION_MS,importAllowance,importFileCount,importPeriod} from '@/modules/import/policy';
export async function POST(r:Request){
 const s=await session();if(!s)return new Response(null,{status:401});
 if(!sameOrigin(r))return new Response(null,{status:403});
 const body=await r.json().catch(()=>null);if(body?.consent!==true||!importFileCount(body?.files))return new Response('Confirme a autorização e selecione de 1 a 5 arquivos.',{status:400});
 const result=await transaction(async t=>{await lockOwner(s.user.id,t);const now=new Date(),e=await entitlement(s.user.id,t);const key={owner_id:s.user.id,period:importPeriod(now,e.subscription_id)};const counter=await col('import_counters').findOne(key,{session:t});if(!importAllowance(e.import_limit,counter?.used??0))return null;await col('import_counters').updateOne(key,{$inc:{used:1}},{upsert:true,session:t});return insert('import_sessions',{owner_id:s.user.id,files:body.files,attempts:0,expires_at:new Date(+now+IMPORT_SESSION_MS)},t);});
 return result?Response.json({id:result.id},{status:201,headers:{'Cache-Control':'no-store'}}):new Response('Limite de importações do período atingido.',{status:429});
}
