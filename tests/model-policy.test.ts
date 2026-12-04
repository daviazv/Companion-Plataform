import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modelAllowed} from '../src/modules/ai/policy.ts';
test('model must be enabled and plan explicitly allowed',()=>{
 assert.equal(modelAllowed({enabled:true,plans:['plus']},'plus'),true);
 assert.equal(modelAllowed({enabled:true,plans:['plus']},'free'),false);
 assert.equal(modelAllowed({enabled:false,plans:['plus']},'plus'),false);
 assert.equal(modelAllowed({enabled:true,plans:[]},'plus'),false);
});
