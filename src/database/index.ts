import {MongoClient, type ClientSession} from 'mongodb';
import {randomUUID} from 'node:crypto';
const g=globalThis as typeof globalThis & {companionMongo?:MongoClient};
// Construction is lazy with respect to network I/O; setup is required before serving traffic.
export const client=g.companionMongo??new MongoClient(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/?replicaSet=rs0',{maxPoolSize:20,serverSelectionTimeoutMS:10000});
g.companionMongo=client;
export const db=client.db(process.env.MONGODB_DB||'companion');
export const col=(name:string)=>db.collection(name);
export const uid=randomUUID;
export async function transaction<T>(fn:(s:ClientSession)=>Promise<T>):Promise<T>{return client.withSession(s=>s.withTransaction(()=>fn(s),{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}}));}
// A shared write serializes quota-sensitive operations for the same account.
export async function lockOwner(owner:string,s:ClientSession){await col('owner_locks').updateOne({_id: owner as any},{$inc:{revision:1}},{upsert:true,session:s});}
export async function insert(name:string,fields:Record<string,unknown>,s?:ClientSession){const row={id:uid(),created_at:new Date(),...fields};await col(name).insertOne(row,{session:s});return row;}
export async function createCompanion(owner:string,profile:{name:string;age:number},s:ClientSession,source?:string){const row=await insert('companions',{owner_id:owner,name:profile.name,age:profile.age,profile,revision:1,auto_memory:false,source_publication_id:source??null},s);await insert('personality_versions',{companion_id:row.id,revision:1,profile},s);return row;}
