import {test} from 'node:test';import assert from 'node:assert/strict';import {shouldNotify,publicProfile} from '../src/modules/account/policy.ts';
test('notificações respeitam preferências individuais',()=>{assert.equal(shouldNotify('a','b','favorite',{favorite:false}),false);assert.equal(shouldNotify('a','b','review',{favorite:false}),true)});
test('não gera notificação de ações próprias',()=>assert.equal(shouldNotify('a','a','use'),false));
test('perfil privado não expõe dados e perfil público tem campos limitados',()=>{assert.equal(publicProfile({displayName:'Teste',bio:'',public:false}),null);assert.deepEqual(publicProfile({displayName:'Teste',bio:'Bio',public:true}),{displayName:'Teste',bio:'Bio'})});
