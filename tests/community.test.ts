import test from 'node:test';import assert from 'node:assert/strict';import {canView} from '../src/modules/community/policy.ts';
test('private publication is visible only to its author',()=>{assert.equal(canView('private','a','b',true),false);assert.equal(canView('private','a',null,true),false);assert.equal(canView('private','a','a',true),true)});
test('unlisted publication requires a link for other viewers',()=>{assert.equal(canView('unlisted','a','b',false),false);assert.equal(canView('unlisted','a','b',true),true);assert.equal(canView('public','a',null,false),true)});
