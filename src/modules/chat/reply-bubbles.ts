export const consecutiveReplyPrompt =
  'Quando fizer sentido, escreva a resposta em até três trechos breves, separados por uma linha em branco. ' +
  'Mantenha listas e blocos de código juntos. Evite repetir a mesma ideia.';

export function replyBubbles(text: string): string[] {
  const parts: string[] = [];
  let current: string[] = [];
  let fence: { marker: string; length: number } | undefined;

  for (const line of text.split(/\r?\n/)) {
    const marker = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (marker) {
      if (!fence) {
        fence = { marker: marker[1][0], length: marker[1].length };
      } else if (marker[1][0] === fence.marker && marker[1].length >= fence.length && !marker[2].trim()) {
        fence = undefined;
      }
    }
    if (!fence && !line.trim() && parts.length < 2) {
      const part = current.join('\n').trim();
      if (part) parts.push(part);
      current = [];
    } else {
      current.push(line);
    }
  }

  const last = current.join('\n').trim();
  if (last) parts.push(last);
  return parts;
}
