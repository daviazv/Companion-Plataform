import {test} from 'node:test';import assert from 'node:assert/strict';import {routineContext,defaultRoutine,validTimezone} from '../src/engines/behavior/routine.ts';
test('disabled routine adds no context',()=>assert.equal(routineContext(defaultRoutine),''));
test('timezone selects fictional activity',()=>assert.match(routineContext({...defaultRoutine,enabled:true,morning:'ler'},new Date('2026-12-03T12:00:00Z')), /ler/));
test('invalid timezone is rejected',()=>assert.equal(validTimezone('not/a/zone'),false));
