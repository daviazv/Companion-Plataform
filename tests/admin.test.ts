import test from 'node:test';import assert from 'node:assert/strict';import {permits,assignable} from '../src/modules/admin/roles.ts';
test('moderator cannot access owner operations',()=>{assert.equal(permits('moderator','owner'),false);assert.equal(permits('admin','owner'),false);assert.equal(permits('owner','moderator'),true)});
test('only owner can assign subordinate roles',()=>{assert.equal(assignable('admin','moderator'),false);assert.equal(assignable('owner','owner'),false);assert.equal(assignable('owner','admin'),true)});
