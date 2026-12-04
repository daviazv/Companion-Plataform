export const EMBEDDING_DIMENSIONS = 384;

export function validVector(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === EMBEDDING_DIMENSIONS
    && value.every(item => typeof item === 'number' && Number.isFinite(item));
}

/** E5 returns unit vectors, so the dot product is cosine similarity. */
export function vectorSimilarity(query: readonly number[], passage: readonly number[]): number {
  return query.reduce((sum, value, index) => sum + value * passage[index], 0);
}

export function semanticBonus(similarity: number | undefined): number {
  return similarity === undefined || similarity < 0.85 ? 0 : 1 + Math.min(2, (similarity - 0.85) * 40);
}
