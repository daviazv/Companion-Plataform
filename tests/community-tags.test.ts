import test from 'node:test';import assert from 'node:assert/strict';import {normalizeTags} from '../src/modules/community/tags.ts';
test('tags normalized, deduplicated and bounded',()=>assert.deepEqual(normalizeTags([' Jogos ','JOGOS','romântica','<script>','', 'a'.repeat(33)]),['jogos','romântica']));
