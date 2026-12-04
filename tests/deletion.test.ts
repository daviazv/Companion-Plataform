import {test} from 'node:test';import assert from 'node:assert/strict';import {deletionBlock} from '../scripts/deletion-policy.mjs';
const base={owner:'a'.repeat(24),protectedOwner:'b'.repeat(24),requested:true,openOrders:0,unsettledReservations:0,activeSubscriptions:0,activeExtras:0};
test('exclusão exige solicitação e protege proprietário',()=>{assert.equal(deletionBlock(base),null);assert.ok(deletionBlock({...base,requested:false}));assert.ok(deletionBlock({...base,protectedOwner:base.owner}));assert.ok(deletionBlock({...base,protectedOwner:''}));});
test('exclusão bloqueia pendências financeiras e créditos ativos',()=>{for(const k of ['openOrders','unsettledReservations','activeSubscriptions','activeExtras'])assert.ok(deletionBlock({...base,[k]:1}));});
test('identificador arbitrário não pode ser utilizado',()=>{assert.ok(deletionBlock({...base,owner:'../../'}));});
