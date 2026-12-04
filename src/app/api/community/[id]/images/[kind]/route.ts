import {col} from '@/database';
import {session} from '@/modules/auth/session';
import {canView} from '@/modules/community/policy';
import {validKind} from '@/modules/storage/policy';
import {readImage} from '@/modules/storage/local';
import {z} from 'zod';
export const runtime='nodejs';
export async function GET(_:Request,{params}:{params:Promise<{id:string;kind:string}>}){const {id,kind}=await params;if(!validKind(kind)||!z.string().uuid().safeParse(id).success)return new Response(null,{status:404});const p=await col('personality_publications').findOne({id,moderated:{$ne:true},shareImages:true});if(!p)return new Response(null,{status:404});const s=await session();if(!canView(p.visibility,p.author_id,s?.user.id??null,true))return new Response(null,{status:404});const c=await col('companions').findOne({id:p.companion_id,owner_id:p.author_id},{projection:{id:1}});if(!c)return new Response(null,{status:404});try{return new Response(new Uint8Array(await readImage(c.id,kind)),{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}catch{return new Response(null,{status:404});}}
