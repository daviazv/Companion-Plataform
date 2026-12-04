import {resolve} from 'node:path';
export const MAX_IMAGE_BYTES=5*1024*1024;
export const validKind=(v:string):v is 'avatar'|'banner'=>v==='avatar'||v==='banner';
export function imagePath(root:string,id:string,kind:string){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!validKind(kind))throw new Error('Identificador inválido');return resolve(root,id,kind+'.webp');}
export async function boundedBody(body:ReadableStream<Uint8Array>|null,max=MAX_IMAGE_BYTES){if(!body)throw new Error('Arquivo vazio');const reader=body.getReader();const chunks:Uint8Array[]=[];let size=0;try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw new Error('Arquivo excede o limite');}chunks.push(value);}if(!size)throw new Error('Arquivo vazio');return Buffer.concat(chunks);}finally{reader.releaseLock();}}
