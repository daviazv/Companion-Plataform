// Run only with ALL application processes/workers stopped. Never expose as an HTTP handler.
import {MongoClient,ObjectId} from 'mongodb';
import {createHash,randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {rm} from 'node:fs/promises';
import {deletionBlock} from './deletion-policy.mjs';
const [owner,flag]=process.argv.slice(2);
if(!process.env.MONGODB_URI)throw Error('Configure MONGODB_URI');
if(flag!=='--maintenance-confirmed'||!owner)throw Error('Uso: npm run account:delete -- ID --maintenance-confirmed (todos os processos devem estar parados)');
const client=new MongoClient(process.env.MONGODB_URI);try{
 await client.connect();const db=client.db(process.env.MONGODB_DB||'companion'),c=n=>db.collection(n),now=new Date();
 const block=deletionBlock({owner,protectedOwner:process.env.OWNER_USER_ID,requested:await c('account_deletion_requests').findOne({owner_id:owner,status:'requested'}),openOrders:await c('billing_orders').countDocuments({owner_id:owner,status:{$in:['creating','pending']}}),unsettledReservations:await c('token_reservations').countDocuments({owner_id:owner,state:{$ne:'settled'}}),activeSubscriptions:await c('subscription_periods').countDocuments({owner_id:owner,ends_at:{$gt:now}}),activeExtras:await c('token_wallets').countDocuments({owner_id:owner,wallet_key:/^extra:/,expires_at:{$gt:now},$expr:{$gt:['$allowance','$used']}})});if(block)throw Error(block);
 const user=await c('user').findOne({_id:new ObjectId(owner)});if(!user)throw Error('Conta não localizada');
 const ids=(await c('companions').find({owner_id:owner},{projection:{id:1}}).toArray()).map(x=>x.id);
 const pubs=(await c('personality_publications').find({author_id:owner},{projection:{id:1}}).toArray()).map(x=>x.id);
 const root=resolve(process.env.UPLOAD_DIR||'./data/uploads');
 const hash=createHash('sha256').update('profile:'+owner).digest('hex'),profile=`${hash.slice(0,8)}-${hash.slice(8,12)}-${hash.slice(12,16)}-${hash.slice(16,20)}-${hash.slice(20,32)}`;
 for(const id of [...ids,profile])if(typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))throw Error('Caminho de imagem inválido');
 // Files first: an interrupted run is retryable while the request and DB data remain intact.
 for(const id of ids)await rm(resolve(root,id),{recursive:true,force:true});await rm(resolve(root,'profiles',profile),{recursive:true,force:true});
 const pseudonym='deleted:'+randomUUID();
 await client.withSession(t=>t.withTransaction(async()=>{const o={session:t};
  for(const n of ['messages','memories','personality_versions'])await c(n).deleteMany({companion_id:{$in:ids}},o);
  for(const n of ['publication_favorites','publication_reviews','publication_reports'])await c(n).deleteMany({$or:[{owner_id:owner},{publication_id:{$in:pubs}}]},o);
  await c('notifications').deleteMany({$or:[{owner_id:owner},{actor:owner},{publication:{$in:pubs}}]},o);
  await c('personality_publications').deleteMany({author_id:owner},o);
  await c('companions').updateMany({source_publication_id:{$in:pubs}},{$unset:{source_publication_id:''}},o);
  for(const n of ['companions','chat_leases','user_profiles','chat_reminders','ocr_windows','import_counters','import_sessions','request_windows','token_wallets','token_reservations','ai_requests'])await c(n).deleteMany({owner_id:owner},o);
  for(const n of ['billing_orders','subscription_periods'])await c(n).updateMany({owner_id:owner},{$set:{owner_id:pseudonym},$unset:{pix_code:'',qr_base64:'',payerName:'',payerEmail:''}},o);
  await c('audit_logs').updateMany({actor:owner},{$set:{actor:pseudonym}},o);
  await c('audit_logs').updateMany({target:owner},{$set:{target:pseudonym},$unset:{details:''}},o);
  await c('group_messages').deleteMany({ sender: owner }, o);
  await c('conversation_groups').updateMany({ $or: [{ members: owner }, { invited: owner }] }, { $pull: { members: owner, invited: owner } }, o);
  const ownedGroups = await c('conversation_groups').find({ owner }, o).toArray();
  for (const group of ownedGroups) {
    if (group.members.length) {
      await c('conversation_groups').updateOne({ id: group.id }, { $set: { owner: group.members[0] } }, o);
    } else {
      await c('group_messages').deleteMany({ group_id: group.id }, o);
      await c('conversation_groups').deleteOne({ id: group.id }, o);
    }
  }
  await c('admin_roles').deleteMany({user_id:owner},o);
  await c('owner_locks').deleteOne({_id:owner},o);
  for(const n of ['session','account'])await c(n).deleteMany({userId:{$in:[owner,new ObjectId(owner)]}},o);
  await c('verification').deleteMany({$or:[{identifier:user.email},{identifier:owner},{value:owner}]},o);
  await c('user').deleteOne({_id:new ObjectId(owner)},o);
  await c('account_deletion_requests').deleteOne({owner_id:owner},o);
 },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}}));
 console.log('Exclusão concluída. Registros financeiros pseudonimizados.');
}finally{await client.close();}
