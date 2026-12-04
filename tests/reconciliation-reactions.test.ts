import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reconciliationFilter} from '../src/modules/billing/reconcile-policy.ts';
import {validReaction} from '../src/modules/community/message-reaction.ts';
test('reconciliation isolates sandbox and requires provider reference',()=>{assert.deepEqual(reconciliationFilter(true),{sandbox:true,status:'pending',provider_id:{$type:'string'}});assert.equal(reconciliationFilter(false).sandbox,false)});
test('reactions allow only enumerated values and null',()=>{for(const v of ['like','love','laugh',null])assert.equal(validReaction(v),true);for(const v of [undefined,{},'bad',true])assert.equal(validReaction(v),false)});
