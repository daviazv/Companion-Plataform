import test from 'node:test';import assert from 'node:assert/strict';import {allocate,distribute} from '../src/modules/usage/allocation.ts';
const now=new Date('2026-12-03');const c=(wallet_key:string,allowance:number,day:number)=>({wallet_key,allowance,used:0,reserved:0,expires_at:new Date(Date.UTC(2026,11,day))});
test('consumes earliest expiry first and splits reservations',()=>assert.deepEqual(allocate([c('late',100,20),c('early',50,10)],80,now),[{wallet_key:'early',amount:50},{wallet_key:'late',amount:30}]));
test('ignores expired credits and subtracts reservations',()=>assert.equal(allocate([c('expired',100,3),{...c('active',100,20),reserved:90}],11,now),null));
test('settles across wallets without double charging',()=>assert.deepEqual(distribute([{wallet_key:'a',amount:50},{wallet_key:'b',amount:30}],60),[{wallet_key:'a',amount:50,used:50},{wallet_key:'b',amount:30,used:10}]));
test('records provider overage rather than losing usage',()=>assert.equal(distribute([{wallet_key:'a',amount:10}],15)[0].used,15));
