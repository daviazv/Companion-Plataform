import assert from 'node:assert/strict';
import { test } from 'node:test';
import { narrativeEventContext } from '../src/engines/behavior/events.ts';
import { replyBubbles } from '../src/modules/chat/reply-bubbles.ts';

test('event context accepts only an available fictional event', () => {
  assert.equal(narrativeEventContext(null), '');
  assert.equal(narrativeEventContext('constructor'), '');
  assert.match(narrativeEventContext('found-letter'), /Uma carta encontrada/);
  assert.match(narrativeEventContext('found-letter'), /não o reinicie/);
});

test('consecutive bubbles respect paragraph breaks and cap the number of bubbles', () => {
  assert.deepEqual(replyBubbles('Um\r\n\r\nDois\n\nTrês\n\nQuatro'), ['Um', 'Dois', 'Três\n\nQuatro']);
  assert.deepEqual(replyBubbles(' \n \n'), []);
  assert.deepEqual(replyBubbles('Um\n\n'), ['Um']);
});

test('blank lines inside fenced code do not split a reply', () => {
  const block = ['```js', 'const a = 1', '', 'const b = 2', '```'].join('\n');
  assert.deepEqual(replyBubbles('Exemplo:\n\n' + block + '\n\nIsso é tudo.'), ['Exemplo:', block, 'Isso é tudo.']);
});
