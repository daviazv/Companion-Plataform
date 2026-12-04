import {col,transaction,lockOwner,uid} from '@/database';
import {leaseActive,LEASE_MS} from './mutation-policy';
export async function acquireChat(owner:string,id:string){const token=uid();return transaction(async s=>{await lockOwner(owner,s);if(!await col('companions').findOne({id,owner_id:owner,archived:{$ne:true}},{session:s}))return null;const old=await col('chat_leases').findOne({companion_id:id},{session:s});if(leaseActive(old?.expires_at))return null;await col('chat_leases').updateOne({companion_id:id},{$set:{owner_id:owner,token,expires_at:new Date(Date.now()+LEASE_MS)}},{upsert:true,session:s});return token;});}
export async function releaseChat(id:string,token:string){await col('chat_leases').deleteOne({companion_id:id,token});}
