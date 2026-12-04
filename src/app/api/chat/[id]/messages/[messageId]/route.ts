import { sameOrigin } from '@/modules/security/origin';
import {session} from '@/modules/auth/session';
import {col,transaction,lockOwner} from '@/database';
import {validReaction} from '@/modules/community/message-reaction';
import {editContent,leaseActive,quoteExcerpt} from '@/modules/chat/mutation-policy';
import {validReplyId} from '@/modules/chat/history';
import { removeChatImage } from '@/modules/storage/chat-images';
import {enforceRate} from '@/modules/security/rate';
type Params={params:Promise<{id:string;messageId:string}>};
async function mutate(r:Request,{params}:Params,remove:boolean){
 const s=await session();if(!s)return new Response(null,{status:401});if(!sameOrigin(r))return new Response(null,{status:403});
 const {id,messageId}=await params;if(!validReplyId(id)||!validReplyId(messageId))return new Response(null,{status:404});
 const data=remove?null:await r.json().catch(()=>null);const editing=!remove&&data&&Object.hasOwn(data,'content');const text=editing?editContent(data.content):null;
 if(!remove&&(editing?!text:!data||!validReaction(data.reaction)))return new Response('Alteração inválida',{status:400});
 const limited=await enforceRate(s.user.id,'messageMutation');if(limited)return limited;
 const result=await transaction(async t=>{await lockOwner(s.user.id,t);const opt={session:t};
 if(!await col('companions').findOne({id,owner_id:s.user.id},opt))return { status: 404 };
 const key={id:messageId,companion_id:id};const message=await col('messages').findOne(key,opt);if(!message)return { status: 404 };
 if(remove||editing){if(leaseActive((await col('chat_leases').findOne({companion_id:id},opt))?.expires_at))return { status: 409 };
 if(editing&&message.role!=='user')return { status: 403 };
 await col('companions').updateOne({id,owner_id:s.user.id},{$unset:{chat_summary:''}},opt);
 if(remove){await col('messages').deleteOne(key,opt);await col('messages').updateMany({companion_id:id,reply_to:messageId},{$unset:{reply_to:'',reply_excerpt:''}},opt);}
 else if(text){await col('messages').updateOne(key,{$set:{content:text,edited_at:new Date()}},opt);await col('messages').updateMany({companion_id:id,reply_to:messageId},{$set:{reply_excerpt:quoteExcerpt(text)}},opt);}
 }else await col('messages').updateOne(key,{$set:{reaction:data.reaction}},opt);
 return { status: 204, deletedImage: remove && message.image === true };});
 if (result.deletedImage) await removeChatImage(id, messageId).catch(() => console.error('Falha ao remover um anexo da mensagem'));
 return new Response(result.status===409?'Aguarde a geração terminar.':null,{status:result.status});
}
export function PATCH(r:Request,p:Params){return mutate(r,p,false);}
export function DELETE(r:Request,p:Params){return mutate(r,p,true);}
