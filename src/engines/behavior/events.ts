export const narrativeEventIds = ['unexpected-rain', 'found-letter', 'local-festival'] as const;
export type NarrativeEventId = typeof narrativeEventIds[number];

export const narrativeEvents: Record<NarrativeEventId, { title: string; situation: string }> = {
  'unexpected-rain': {
    title: 'Chuva inesperada',
    situation: 'Uma chuva surpreende os personagens. O cenário oferece um lugar para se abrigar e decidir o que fazer depois.',
  },
  'found-letter': {
    title: 'Uma carta encontrada',
    situation: 'Os personagens encontram uma carta sem assinatura. Ela deixa uma pista sobre algo ligado ao cenário atual.',
  },
  'local-festival': {
    title: 'Festival no bairro',
    situation: 'Um festival está acontecendo por perto. Os personagens podem explorar as barracas ou seguir com seus planos.',
  },
};

export function narrativeEventContext(value: unknown): string {
  if (typeof value !== 'string' || !Object.hasOwn(narrativeEvents, value)) return '';
  const event = narrativeEvents[value as NarrativeEventId];
  return 'Evento narrativo fictício escolhido pelo usuário. Use como contexto e preserve o rumo da conversa. ' +
    'Se o evento já ocorreu ou foi recusado, não o reinicie. Não presuma ações, emoções ou decisões do usuário. ' +
    JSON.stringify(event);
}
