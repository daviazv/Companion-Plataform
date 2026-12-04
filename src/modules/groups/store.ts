import { db, lockOwner, transaction, uid } from '@/database';
import { ObjectId } from 'mongodb';
import { z } from 'zod';

type Group = { id: string; name: string; owner: string; members: string[]; invited: string[]; sequence: number; updated: Date };
type GroupMessage = { group_id: string; request_id: string; sequence: number; sender: string; content: string; created_at: Date };
export const groups = db.collection<Group>('conversation_groups');
const messages = db.collection<GroupMessage>('group_messages');
const limit = 32;
const memberFilter = (id: string, member: string) => ({ id, members: member });
const usernamePattern = /^[a-z0-9_.]{3,30}$/i;
const memberId = z.string().regex(/^[a-f0-9]{24}$/i);
export const createGroup = z.object({ name: z.string().trim().min(2).max(70) });
export const groupAction = z.discriminatedUnion('action', [
  z.object({ action: z.literal('invite'), username: z.string().trim().transform(name => name.replace(/^@/, '').toLowerCase()).pipe(z.string().regex(usernamePattern)) }),
  z.object({ action: z.literal('accept') }),
  z.object({ action: z.literal('decline') }),
  z.object({ action: z.literal('leave') }),
  z.object({ action: z.literal('remove'), member: memberId }),
  z.object({ action: z.literal('transfer'), member: memberId }),
  z.object({ action: z.literal('revoke'), member: memberId }),
  z.object({ action: z.literal('message'), content: z.string().trim().min(1).max(4000), requestId: z.uuid() }),
]);

const rejected = (status: number, error: string) => ({ status, error });
const unavailable = () => rejected(404, 'Grupo indisponível.');

export async function listGroups(user: string) {
  const rows = await groups.find({ $or: [{ members: user }, { invited: user }] })
    .sort({ updated: -1, id: 1 }).limit(150).toArray();
  return rows.map(group => ({
    id: group.id, name: group.name, updated: group.updated, invitation: !group.members.includes(user),
    ...(group.members.includes(user) ? { count: group.members.length } : {}),
  }));
}

export async function openGroup(user: string, name: string) {
  return transaction(async session => {
    await lockOwner(user, session);
    if (await groups.countDocuments({ owner: user }, { session }) >= 25) {
      return rejected(409, 'Você atingiu o limite de 25 grupos próprios.');
    }
    const id = uid();
    await groups.insertOne({ id, name, owner: user, members: [user], invited: [], sequence: 0, updated: new Date() }, { session });
    return { status: 201, id };
  });
}

export async function readGroup(id: string, user: string, cursor: { after?: number; before?: number }) {
  // Check membership and fetch the page in the same snapshot.
  return transaction(async session => {
    const group = await groups.findOne(memberFilter(id, user), { session });
    if (!group) return unavailable();
    const pageSize = 50;
    const range = cursor.after !== undefined ? { sequence: { $gt: cursor.after } } :
      cursor.before !== undefined ? { sequence: { $lt: cursor.before } } : {};
    const rows = await messages.find({ group_id: id, ...range }, { session, projection: { _id: 0, group_id: 0, request_id: 0 } })
      .sort({ sequence: cursor.after !== undefined ? 1 : -1 }).limit(pageSize + 1).toArray();
    const page = rows.slice(0, pageSize);
    if (cursor.after === undefined) page.reverse();
    const isOwner = group.owner === user;
    const ids = [...new Set([...group.members, ...(isOwner ? group.invited : []), ...page.map(row => row.sender)])];
    const users = await db.collection('user').find(
      { _id: { $in: ids.filter(value => ObjectId.isValid(value)).map(value => new ObjectId(value)) } },
      { session, projection: { username: 1, name: 1 } },
    ).toArray();
    const labels = new Map(users.map(row => [String(row._id), { name: String(row.name ?? row.username ?? 'Participante'), username: String(row.username ?? '') }]));
    const person = (member: string) => ({ id: member, ...(labels.get(member) ?? { name: 'Participante', username: '' }) });
    return { status: 200, group: {
      name: group.name, owner: group.owner, self: user, members: group.members.map(person), invited: isOwner ? group.invited.map(person) : [],
    }, messages: page.map(row => ({ ...row, name: person(row.sender).name })), more: rows.length > pageSize };
  });
}

export async function changeGroup(id: string, user: string, action: z.infer<typeof groupAction>) {
  return transaction(async session => {
    if (action.action === 'accept' || action.action === 'decline') {
      const filter = { id, invited: user };
      const change = action.action === 'accept' ? { $pull: { invited: user }, $addToSet: { members: user } } : { $pull: { invited: user } };
      const result = await groups.updateOne(filter, change, { session });
      return result.matchedCount ? { status: 200 } : unavailable();
    }
    const filter = memberFilter(id, user);
    const group = await groups.findOne(filter, { session });
    if (!group) return unavailable();
    if (action.action === 'message') {
      const prior = await messages.findOne({ group_id: id, sender: user, request_id: action.requestId }, { session });
      if (prior) return { status: 200, sequence: prior.sequence };
      const updated = await groups.findOneAndUpdate(filter, { $inc: { sequence: 1 }, $set: { updated: new Date() } }, { session, returnDocument: 'after' });
      if (!updated) return unavailable();
      await messages.insertOne({ group_id: id, request_id: action.requestId, sender: user, sequence: updated.sequence,
        content: action.content, created_at: new Date() }, { session });
      return { status: 201, sequence: updated.sequence };
    }
    if (action.action === 'leave') {
      if (group.owner === user) return rejected(409, 'O proprietário precisa transferir o grupo antes de sair.');
      await groups.updateOne(filter, { $pull: { members: user } }, { session });
      return { status: 200 };
    }
    if (group.owner !== user) return rejected(403, 'Só o proprietário pode gerenciar participantes.');
    if (action.action === 'invite') {
      if (group.members.length + group.invited.length >= limit) return rejected(409, 'O grupo já tem 32 vagas ocupadas ou reservadas.');
      const person = await db.collection('user').findOne({ username: action.username }, { session, projection: { _id: 1 } });
      if (!person) return rejected(404, 'Nome de usuário não encontrado.');
      const member = String(person._id);
      if (group.members.includes(member) || group.invited.includes(member)) return rejected(409, 'Essa pessoa já está no grupo ou tem um convite.');
      await groups.updateOne(filter, { $addToSet: { invited: member } }, { session });
      return { status: 200 };
    }
    if (action.action === 'transfer') {
      if (action.member === user || !group.members.includes(action.member)) return rejected(400, 'Escolha outro participante do grupo.');
      await groups.updateOne(filter, { $set: { owner: action.member } }, { session });
      return { status: 200 };
    }
    if (action.action !== 'remove' && action.action !== 'revoke') return rejected(400, 'Ação inválida.');
    if (action.member === user) return rejected(400, 'O proprietário não pode se remover.');
    const field = action.action === 'remove' ? 'members' : 'invited';
    await groups.updateOne(filter, { $pull: { [field]: action.member } }, { session });
    return { status: 200 };
  });
}
