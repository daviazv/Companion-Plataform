import { validMaintenanceRequest } from '@/modules/security/maintenance';
import {col} from '@/database';
import {billingMode} from '@/integrations/zpay/client';
import {reconcile} from '@/modules/billing/service';
import {reconciliationFilter} from '@/modules/billing/reconcile-policy';
export const runtime='nodejs';
export async function POST(r:Request){if(!validMaintenanceRequest(r))return new Response(null,{status:403});let sandbox:boolean;try{sandbox=billingMode()}catch{return Response.json({enabled:false})}const now=new Date();const rows=await col('billing_orders').find({...reconciliationFilter(sandbox),$or:[{next_reconcile_at:{$lte:now}},{next_reconcile_at:{$exists:false}}]}).sort({next_reconcile_at:1,created_at:1}).limit(10).toArray();let checked=0,failed=0;for(const row of rows){const claimed=await col('billing_orders').updateOne({id:row.id,status:'pending',$or:[{next_reconcile_at:{$lte:now}},{next_reconcile_at:{$exists:false}}]},{$set:{next_reconcile_at:new Date(Date.now()+300000)}});if(!claimed.modifiedCount)continue;try{await reconcile(row.id);checked++}catch{failed++}}return Response.json({enabled:true,checked,failed},{headers:{'Cache-Control':'no-store'}});}
