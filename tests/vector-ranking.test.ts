import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validVector, vectorSimilarity } from '../src/engines/memory/vector-ranking.ts';
import { relevantMemories } from '../src/engines/memory/relevance.ts';

test('validates normalized embedding shape and computes cosine similarity', () => {
  const first = [1, ...Array<number>(383).fill(0)];
  const other = [0.8, 0.6, ...Array<number>(382).fill(0)];
  assert.equal(validVector(first), true);
  assert.equal(validVector([Infinity, ...first.slice(1)]), false);
  assert.equal(validVector(first.slice(1)), false);
  assert.equal(vectorSimilarity(first, other), 0.8);
});

test('uses semantic matches without exact words and still honors pinned memories and limits', () => {
  const vectorHits = new Map([['sport', 0.88], ['unrelated', 0.75]]);
  const memories = [
    { id: 'sport', content: 'Costumo nadar três vezes por semana.', pinned: false },
    { id: 'unrelated', content: 'Minha cor favorita é azul.', pinned: false },
    { id: 'pinned', content: 'Aniversário em março.', pinned: true },
  ];
  assert.deepEqual(relevantMemories(memories, 'Que esporte eu pratico?', 8, 4000, [], vectorHits),
    ['Aniversário em março.', 'Costumo nadar três vezes por semana.']);
  assert.deepEqual(relevantMemories(memories, 'Que esporte eu pratico?', 1, 4000, [], vectorHits), ['Aniversário em março.']);
});
