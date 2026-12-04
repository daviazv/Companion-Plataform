import {test} from 'node:test';import assert from 'node:assert/strict';import {editContent,leaseActive,quoteExcerpt,LEASE_MS,GENERATION_TIMEOUT_MS} from '../src/modules/chat/mutation-policy.ts';
test('message edits trim and validate input',()=>{assert.equal(editContent(' oi '),'oi');for(const x of [null,{},'  ','x'.repeat(4001)])assert.equal(editContent(x),null);});
test('lease expiry is bounded and generation timeout shorter',()=>{assert.equal(leaseActive(new Date(1001),1000),true);assert.equal(leaseActive(new Date(1000),1000),false);assert.equal(leaseActive('future',1000),false);assert.ok(LEASE_MS>GENERATION_TIMEOUT_MS);});
test('edited quote preserves Unicode codepoints and limit',()=>{assert.equal(quoteExcerpt('😀'.repeat(601)),'😀'.repeat(600));});
