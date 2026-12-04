import { sameOrigin } from '@/modules/security/origin';
import {col,transaction,lockOwner} from '@/database';
import {session} from '@/modules/auth/session';
import {z} from 'zod';
type Context={params:Promise<{id:string}>};
async function access(ctx:Context){const s=await session();const {id}=await ctx.params;return s&&z.string().uuid().safeParse(id).success?{id,owner:s.user.id}:null;}
export async function GET(_:Request,ctx:Context){const a=await access(ctx);if(!a)return new Response(null,{status:401});const c=await col('companions').findOne({id:a.id,owner_id:a.owner});if(!c)return new Response(null,{status:404});return Response.json({automatic:c.automatic_hobbies===true},{headers:{'Cache-Control':'no-store'}});}
export async function PUT(r:Request,ctx:Context){if(!sameOrigin(r))return new Response(null,{status:403});const a=await access(ctx);if(!a)return new Response(null,{status:401});const v=z.object({automatic:z.boolean()}).strict().safeParse(await r.json().catch(()=>null));if(!v.success)return new Response(null,{status:400});const ok=await transaction(async s=>{await lockOwner(a.owner,s);const c=await col('companions').updateOne({id:a.id,owner_id:a.owner},{$set:{automatic_hobbies:v.data.automatic}},{session:s});return c.matchedCount===1;});return ok?Response.json(v.data):new Response(null,{status:404});}
