import {col,uid} from '@/database';
import type {ClientSession} from 'mongodb';
import {shouldNotify,type NotificationType} from './policy';
export async function notify(actor:string,recipient:string,kind:NotificationType,publication:string,name:string,t:ClientSession){const p=await col('user_profiles').findOne({owner_id:recipient},{session:t});if(!shouldNotify(actor,recipient,kind,p?.notifications))return;await col('notifications').updateOne({owner_id:recipient,actor,kind,publication},{$setOnInsert:{id:uid(),name,created_at:new Date(),read:false}},{upsert:true,session:t});}
