import { sameOrigin } from '@/modules/security/origin';
import {col} from '@/database';
import {session} from '@/modules/auth/session';
export const dynamic='force-dynamic';
const respond=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){const s=await session();if(!s)return respond({},401);const request=await col('account_deletion_requests').findOne({owner_id:s.user.id},{projection:{_id:0,created_at:1,status:1}});return respond({request});}
export async function POST(r:Request){const s=await session();if(!s)return respond({},401);if(!sameOrigin(r))return respond({},403);if(s.user.id===process.env.OWNER_USER_ID)return respond({error:'Transfira a propriedade antes de excluir a conta.'},409);const age=Date.now()-new Date(s.session.createdAt).getTime();if(!Number.isFinite(age)||age<0||age>15*60*1000)return respond({error:'Saia e entre novamente para confirmar esta operação.'},403);const data=await r.json().catch(()=>null);if(data?.confirmation!=='EXCLUIR MINHA CONTA')return respond({error:'Confirmação inválida.'},400);await col('account_deletion_requests').updateOne({owner_id:s.user.id},{$setOnInsert:{owner_id:s.user.id,created_at:new Date(),status:'requested'}},{upsert:true});return respond({ok:true},202);}
export async function DELETE(r:Request){const s=await session();if(!s)return respond({},401);if(!sameOrigin(r))return respond({},403);await col('account_deletion_requests').deleteOne({owner_id:s.user.id,status:'requested'});return respond({ok:true});}
