import {createHash} from 'node:crypto';
export function profileImageId(id:string){if(!id||id.length>256)throw Error('ID inválido');const h=createHash('sha256').update('profile:'+id).digest('hex');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20,32)}`;}
export function mayReadProfileImage(owner:string,viewer:string|undefined,isPublic:boolean){return isPublic||owner===viewer;}
