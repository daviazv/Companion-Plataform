import {col} from '@/database';
import {entitlement} from '@/modules/billing/service';
import {modelAllowed} from './policy';
export async function allowedModel(owner:string):Promise<string|null> {
 const e=await entitlement(owner);
 const rows=await col('ai_model_policy').find({enabled:true,plans:e.plan_id}).sort({priority:1,id:1}).toArray();
 const configured=process.env.KAFOX_DEFAULT_MODEL||'kafox-free';
 const eligible=rows.filter(row=>modelAllowed({enabled:row.enabled===true,plans:Array.isArray(row.plans)?row.plans:[]},e.plan_id)&&(row.verified===true||row.id===configured));
 return eligible.length?String(eligible[0].id):null;
}

/** Use the explicitly configured fixed vision model and the same plan allowlist as chat. */
export async function allowedVisionModel(owner: string): Promise<string | null> {
  const id = process.env.KAFOX_VISION_MODEL?.trim();
  if (!process.env.KAFOX_API_KEY || !id || ['kafox-free', 'fast', 'smart'].includes(id)) return null;
  const { plan_id } = await entitlement(owner);
  const policy = await col('ai_model_policy').findOne({ id, enabled: true, verified: true, plans: plan_id });
  return policy ? id : null;
}
