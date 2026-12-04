import { sameOrigin } from '@/modules/security/origin';
import {staff} from '@/modules/admin/access';
import {col,transaction,insert,lockOwner} from '@/database';
import {planIds} from '@/modules/ai/policy';
import {budgetPeriods} from '@/modules/ai/budget';
import {kafox} from '@/integrations/kafox/client';
import {z} from 'zod';
const rate=z.number().int().min(0).max(1_000_000_000);
const schema=z.discriminatedUnion('action',[
 z.object({action:z.literal('model'),id:z.string().min(1).max(250),enabled:z.boolean(),plans:z.array(z.enum(planIds)).max(4),priority:z.number().int().min(0).max(10000),input_rate:rate,output_rate:rate}),
 z.object({action:z.literal('budget'),daily:z.number().int().min(0).max(1_000_000_000_000).nullable(),monthly:z.number().int().min(0).max(1_000_000_000_000).nullable()})
]);
export async function GET(r:Request){
 if((await staff())?.role!=='owner')return new Response(null,{status:403});
 if(new URL(r.url).searchParams.has('catalog')){try{const page=await kafox().models.list();return Response.json({ids:page.data.map(x=>x.id)},{headers:{'Cache-Control':'no-store'}});}catch{return new Response('Catálogo indisponível',{status:502});}}
 return Response.json({models:await col('ai_model_policy').find({},{projection:{_id:0}}).sort({priority:1,id:1}).toArray(),budget:await col('ai_budget_settings').findOne({key:'global'},{projection:{_id:0}}),counters:await col('ai_budget_counters').find({period:{$in:[...budgetPeriods(new Date())]}},{projection:{_id:0}}).toArray()},{headers:{'Cache-Control':'no-store'}});
}
export async function PUT(r:Request){
 const actor=await staff();if(actor?.role!=='owner'||!sameOrigin(r))return new Response(null,{status:403});
 const parsed=schema.safeParse(await r.json().catch(()=>null));if(!parsed.success)return new Response(null,{status:400});const data=parsed.data;
 if(data.action==='model'){
 const existing=await col('ai_model_policy').findOne({id:data.id});
 if(data.enabled||!existing){try{const page=await kafox().models.list();if(!page.data.some(m=>m.id===data.id))return new Response('Modelo ausente no catálogo',{status:400});}catch{return new Response('Não foi possível verificar catálogo',{status:502});}}
 const {action,id,...fields}=data;
 await transaction(async s=>{await lockOwner('__global_ai_budget__',s);await col('ai_model_policy').updateOne({id},{$set:{...fields,plans:[...new Set(fields.plans)],verified:data.enabled||existing?.verified===true}},{upsert:true,session:s});await insert('audit_logs',{actor:actor.id,action:'model_policy',target:id,details:fields},s);});
 }else{const {daily,monthly}=data;await transaction(async s=>{await lockOwner('__global_ai_budget__',s);await col('ai_budget_settings').updateOne({key:'global'},{$set:{daily,monthly}},{upsert:true,session:s});await insert('audit_logs',{actor:actor.id,action:'ai_budget',target:'global',details:{daily,monthly}},s);});}
 return Response.json({ok:true});
}
