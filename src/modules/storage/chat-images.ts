import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validReplyId } from '@/modules/chat/history';

const root = resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || './data/uploads');

function directory(companionId: string) {
  if (!validReplyId(companionId)) throw new Error('Personagem inválida');
  return resolve(root, companionId, 'chat');
}

function filename(companionId: string, messageId: string) {
  if (!validReplyId(messageId)) throw new Error('Mensagem inválida');
  return resolve(directory(companionId), messageId + '.jpg');
}

export async function storeChatImage(companionId: string, messageId: string, image: Buffer) {
  await mkdir(directory(companionId), { recursive: true, mode: 0o700 });
  await writeFile(filename(companionId, messageId), image, { flag: 'wx', mode: 0o600 });
}

export function readChatImage(companionId: string, messageId: string) {
  return readFile(filename(companionId, messageId));
}

export function removeChatImage(companionId: string, messageId: string) {
  return rm(filename(companionId, messageId), { force: true });
}
