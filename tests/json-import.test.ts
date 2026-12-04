import {test} from 'node:test';import assert from 'node:assert/strict';import {parseJsonSamples} from '../src/engines/import/analyze.ts';
test('portable JSON messages normalized',()=>assert.deepEqual(parseJsonSamples('[{"speaker":"A","text":"olá"}]'),[{speaker:'A',text:'olá'}]));
test('reject invalid JSON schema',()=>assert.throws(()=>parseJsonSamples('[{"speaker":"A","text":3}]')));
test('reject oversize JSON',()=>assert.throws(()=>parseJsonSamples(' '.repeat(1000001))));
