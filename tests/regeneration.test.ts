import {test} from 'node:test';import assert from 'node:assert/strict';import {regenerationTurn} from '../src/modules/chat/regeneration.ts';
const u={id:'u',role:'user',content:'Oi'},a={id:'a',role:'assistant',content:'Olá'};
test('regeneration selects last user turn and replacement',()=>assert.deepEqual(regenerationTurn([a,u],'a'),{user:u,replace:a}));
test('retry selects unanswered user without replacement',()=>assert.deepEqual(regenerationTurn([u],'u'),{user:u,replace:null}));
test('regeneration rejects stale targets, missing user turns and blank content',()=>{assert.equal(regenerationTurn([a,u],'u'),null);assert.equal(regenerationTurn([a],'a'),null);assert.equal(regenerationTurn([{...u,content:' '}],'u'),null);});

test('permite reenviar imagem sem legenda e bloqueia regeneração de sugestão automática', () => {
  const image = { id: 'image', role: 'user', content: '', image: true };
  assert.equal(regenerationTurn([image], 'image')?.user, image);
  assert.equal(regenerationTurn([{ id: 'automatic', role: 'assistant', kind: 'check-in', content: 'Olá' }, image], 'automatic'), null);
});
