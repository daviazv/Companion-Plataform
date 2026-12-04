import { sameOrigin } from '@/modules/security/origin';
import {session} from '@/modules/auth/session';
import {col} from '@/database';
import {validKind,boundedBody,MAX_IMAGE_BYTES} from '@/modules/storage/policy';
import {saveImage,readImage,removeImage} from '@/modules/storage/local';
import {z} from 'zod';
export const runtime='nodejs';
type Context={params:Promise<{id:string;kind:string}>};
async function access(ctx:Context){const s=await session();const {id,kind}=await ctx.params;if(!s||!validKind(kind)||!z.string().uuid().safeParse(id).success)return null;const c=await col('companions').findOne({id,owner_id:s.user.id},{projection:{id:1}});return c?{id,kind}:null;}
export async function GET(_:Request,ctx:Context){const a=await access(ctx);if(!a)return new Response(null,{status:404});try{return new Response(new Uint8Array(await readImage(a.id,a.kind)),{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}catch{return new Response(null,{status:404});}}
export async function PUT(r:Request,ctx:Context){if(!sameOrigin(r))return new Response(null,{status:403});const a=await access(ctx);if(!a)return new Response(null,{status:404});if(!['image/png','image/jpeg','image/webp'].includes(r.headers.get('content-type')||''))return new Response('Formato não permitido',{status:415});if(Number(r.headers.get('content-length'))>MAX_IMAGE_BYTES)return new Response('Limite de 5 MB',{status:413});let bytes:Buffer;try{bytes=await boundedBody(r.body);}catch{return new Response('Arquivo vazio ou acima de 5 MB',{status:413});}try{await saveImage(a.id,a.kind,bytes);return Response.json({ok:true});}catch{return new Response('Não foi possível processar ou salvar a imagem',{status:422});}}
export async function DELETE(r:Request,ctx:Context){if(!sameOrigin(r))return new Response(null,{status:403});const a=await access(ctx);if(!a)return new Response(null,{status:404});await removeImage(a.id,a.kind);return Response.json({ok:true});}
