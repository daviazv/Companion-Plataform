import test from 'node:test';import assert from 'node:assert/strict';import {imagePath,boundedBody} from '../src/modules/storage/policy.ts';
const id='12345678-1234-1234-1234-123456789abc';
test('storage path uses only validated resource IDs and image kinds',()=>{assert.equal(imagePath('/data',id,'avatar'),`/data/${id}/avatar.webp`);assert.throws(()=>imagePath('/data','../../etc','avatar'));assert.throws(()=>imagePath('/data',id,'../secret'));});
test('body limit rejects oversized streaming requests',async()=>{const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(new Uint8Array(8));c.close();}});await assert.rejects(boundedBody(stream,4));});
test('body reader preserves valid bytes',async()=>{const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(new Uint8Array([1,2]));c.close();}});assert.deepEqual(await boundedBody(stream),Buffer.from([1,2]));});
