import {test} from 'node:test';import assert from 'node:assert/strict';import {costCeiling,budgetPeriods,fitsBudget} from '../src/modules/ai/budget.ts';
test('rounds cost up in micro BRL',()=>{assert.equal(costCeiling(1,1),1);assert.equal(costCeiling(1_000_000,2_000_000),2_000_000);assert.equal(costCeiling(500,0),0);assert.throws(()=>costCeiling(-1,1));});
test('UTC periods',()=>assert.deepEqual(budgetPeriods(new Date('2026-12-31T23:59:59Z')),['2026-12-31','2026-12']));
test('budget includes outstanding reservations',()=>{assert.equal(fitsBudget(10,20,71,100),false);assert.equal(fitsBudget(10,20,70,100),true);assert.equal(fitsBudget(0,0,1,0),false);assert.equal(fitsBudget(10,20,71,null),true);});
