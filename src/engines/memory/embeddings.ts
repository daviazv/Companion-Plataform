import type { FeatureExtractionPipeline } from '@huggingface/transformers';
import { resolve, sep } from 'node:path';
import { validVector } from './vector-ranking.ts';

const model = 'Xenova/multilingual-e5-small';
export const EMBEDDING_VERSION = 'multilingual-e5-small-761b726-q8';
const RETRY_DELAY_MS = 60_000;
let extractor: Promise<FeatureExtractionPipeline> | undefined;
let busy = false;
let retryAfter = 0;

export function embeddingsEnabled(): boolean {
  return Boolean(process.env.MEMORY_EMBEDDINGS_DIR?.trim());
}

async function loadExtractor(): Promise<FeatureExtractionPipeline> {
  const { env, pipeline } = await import('@huggingface/transformers');
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = resolve(/*turbopackIgnore: true*/ process.env.MEMORY_EMBEDDINGS_DIR ?? '') + sep;
  return pipeline('feature-extraction', model, {
    dtype: 'q8',
    device: 'cpu',
    local_files_only: true,
    session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
  });
}

/** Try one inference batch per process; lexical retrieval remains available under load. */
export async function embedLocally(inputs: string[]): Promise<number[][] | null> {
  if (!embeddingsEnabled() || busy || !inputs.length || inputs.length > 9 || Date.now() < retryAfter) return null;
  busy = true;
  const pending = (async () => {
    try {
      extractor ??= loadExtractor();
      const extract = await extractor;
      const tensor = await extract(inputs, { pooling: 'mean', normalize: true });
      const vectors: unknown = tensor.tolist();
      if (!Array.isArray(vectors) || vectors.length !== inputs.length || !vectors.every(validVector)) return null;
      return vectors;
    } catch {
      if (Date.now() >= retryAfter) console.error('Memória semântica indisponível. Verifique o modelo local.');
      retryAfter = Date.now() + RETRY_DELAY_MS;
      extractor = undefined;
      return null;
    } finally {
      busy = false;
    }
  })();

  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([pending, new Promise<null>(done => { timeout = setTimeout(() => done(null), 10_000); })]);
  } finally {
    clearTimeout(timeout);
  }
}
