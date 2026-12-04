import { col } from '@/database';
import { EMBEDDING_VERSION, embedLocally, embeddingsEnabled } from '@/engines/memory/embeddings';
import type { Memory } from '@/engines/memory/relevance';
import { validVector, vectorSimilarity } from '@/engines/memory/vector-ranking';

const CANDIDATE_LIMIT = 240;
const NEW_PER_TURN = 8;

export async function memorySimilarities(companionId: string, memories: Memory[], query: string) {
  if (!embeddingsEnabled() || !query.trim() || !memories.length) return undefined;
  try {
    const candidates = memories.filter(memory => !memory.pinned).slice(0, CANDIDATE_LIMIT);
    if (!candidates.length) return undefined;

    const collection = col('memories');
    const byId = new Map(candidates.map(memory => [memory.id, memory]));
    const rows = await collection.find({
      companion_id: companionId, id: { $in: [...byId.keys()] }, 'embedding.version': EMBEDDING_VERSION,
    }, { projection: { id: 1, content: 1, 'embedding.values': 1 } }).toArray();
    const vectors = new Map<string, number[]>();
    for (const row of rows) {
      if (byId.get(row.id)?.content === row.content && validVector(row.embedding?.values)) {
        vectors.set(row.id, row.embedding.values);
      }
    }

    const missing = candidates.filter(memory => !vectors.has(memory.id)).slice(0, NEW_PER_TURN);
    const embedded = await embedLocally([
      'query: ' + query.slice(0, 1000),
      ...missing.map(memory => 'passage: ' + memory.content),
    ]);
    if (!embedded) return undefined;
    const [queryVector, ...passages] = embedded;

    if (missing.length) {
      await collection.bulkWrite(missing.map((memory, index) => ({
        updateOne: {
          filter: { companion_id: companionId, id: memory.id, content: memory.content },
          update: { $set: { embedding: { version: EMBEDDING_VERSION, values: passages[index] } } },
        },
      })), { ordered: false }).catch(() => {});
      missing.forEach((memory, index) => vectors.set(memory.id, passages[index]));
    }
    const ranked = [...vectors].map(([id, vector]): [string, number] => [id, vectorSimilarity(queryVector, vector)]);
    ranked.sort((a, b) => b[1] - a[1]);
    return new Map(ranked.slice(0, 3));
  } catch {
    return undefined;
  }
}
