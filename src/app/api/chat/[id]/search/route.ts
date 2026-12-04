import {enforceRate} from '@/modules/security/rate';
import {session} from '@/modules/auth/session';
import {col} from '@/database';
import {literalSearch,MAX_SEARCH_RESULTS,validReplyId} from '@/modules/chat/history';
export async function GET(r:Request,{params}:{params:Promise<{id:string}>}){
 const s=await session();if(!s)return new Response(null,{status:401});const {id}=await params;
 if(!validReplyId(id)||!await col('companions').findOne({id,owner_id:s.user.id}))return new Response(null,{status:404});
 const q=new URL(r.url).searchParams.get('q')?.trim()??'';if(q.length<2||q.length>120)return new Response('Busca deve ter entre 2 e 120 caracteres',{status:400});
const limited=await enforceRate(s.user.id,'search');if(limited)return limited; const rows=await col('messages').find({companion_id:id,content:{$regex:literalSearch(q),$options:'i'}},{projection:{_id:0,id:1,role:1,content:1,created_at:1,reaction:1,reply_to:1,reply_excerpt:1,edited_at:1,image:1,kind:1,consecutive:1}}).sort({created_at:-1,id:-1}).limit(MAX_SEARCH_RESULTS+1).maxTimeMS(3000).toArray();
 return Response.json({messages:rows.slice(0,MAX_SEARCH_RESULTS).reverse(),truncated:rows.length>MAX_SEARCH_RESULTS},{headers:{'Cache-Control':'no-store'}});
}
