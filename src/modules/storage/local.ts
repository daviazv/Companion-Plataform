import sharp from 'sharp';
import {mkdir,rename,unlink,writeFile,readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {imagePath} from './policy';
const root=resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR||'./data/uploads');
const pathFor=(id:string,kind:string,scope:'companions'|'profiles'='companions')=>imagePath(scope==='profiles'?resolve(root,'profiles'):root,id,kind);
export async function saveImage(id:string,kind:'avatar'|'banner',input:Buffer,scope:'companions'|'profiles'='companions'){const image=sharp(input,{limitInputPixels:16_000_000,failOn:'error'});const info=await image.metadata();if(!info.format||!['png','jpeg','webp'].includes(info.format)||(info.pages??1)>1)throw new Error('Formato não permitido');const output=await image.rotate().resize({width:kind==='avatar'?512:1600,height:kind==='avatar'?512:800,fit:'cover',withoutEnlargement:true}).webp({quality:85}).toBuffer();const path=pathFor(id,kind,scope);await mkdir(dirname(path),{recursive:true,mode:0o700});const temp=path+'.'+randomUUID()+'.tmp';try{await writeFile(temp,output,{flag:'wx',mode:0o600});await rename(temp,path);}finally{await unlink(temp).catch(()=>{});}}
export const readImage=(id:string,kind:string,scope:'companions'|'profiles'='companions')=>readFile(pathFor(id,kind,scope));
export async function removeImage(id:string,kind:string,scope:'companions'|'profiles'='companions'){try{await unlink(pathFor(id,kind,scope));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}}
