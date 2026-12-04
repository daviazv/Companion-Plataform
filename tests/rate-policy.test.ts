import {test} from 'node:test';import assert from 'node:assert/strict';import {rateWindow} from '../src/modules/security/rate-policy.ts';
test('rate windows align with minute boundaries and report retry delay',()=>{const w=rateWindow('chat',61001);assert.equal(+w.start,60000);assert.equal(+w.expires,120000);assert.equal(w.retryAfter,59);assert.equal(w.limit,20)});
test('rate policies distinguish costly operations',()=>{assert.equal(rateWindow('personality',0).limit,5);assert.equal(rateWindow('search',0).limit,30)});
