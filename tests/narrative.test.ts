import assert from 'node:assert/strict';
import { test } from 'node:test';
import { narrativeContext } from '../src/engines/behavior/narrative.ts';

test('omits empty scenes and serializes narrative as untrusted context', () => {
  assert.equal(narrativeContext(), '');
  assert.equal(narrativeContext({ setting: '', situation: '' }), '');
  const scene = { setting: 'Café', situation: 'Amigas conversam sobre livros.' };
  assert.match(narrativeContext(scene), /dados narrativos/);
  assert.ok(narrativeContext(scene).endsWith(JSON.stringify(scene)));
});
