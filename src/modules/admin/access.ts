import {col} from '@/database';import {session} from '@/modules/auth/session';import type {Role} from './roles';
export async function roleFor(id:string):Promise<Role>{if(process.env.OWNER_USER_ID&&id===process.env.OWNER_USER_ID)return 'owner';const row=await col('admin_roles').findOne({user_id:id});return row?.role==='admin'||row?.role==='moderator'?row.role:'user';}
export async function staff(){const s=await session();if(!s)return null;return {id:s.user.id,role:await roleFor(s.user.id)};}
