import { col, insert } from '@/database';
import { costCeiling } from './budget';

export type AiUsage = {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
};

type Request = {
  reservation: string;
  owner: string;
  model: string;
  source: 'chat' | 'chat_summary' | 'import_vision' | 'personality' | 'check-in';
  status: 'complete' | 'failed';
  durationMs: number;
  usage?: AiUsage | null;
};

export async function recordAiRequest(request: Request) {
  const { reservation, owner, model, source, status, durationMs, usage } = request;
  try {
    const tokens = usage?.total_tokens ?? null;
    let estimatedCost: number | null = null;
    if (tokens !== null) {
      const row = await col('token_reservations').findOne({ id: reservation, owner_id: owner }, {
        projection: { 'budget.rate': 1, state: 1 },
      });
      if (row?.state === 'settled' && Number.isSafeInteger(row.budget?.rate)) {
        estimatedCost = costCeiling(tokens, row.budget.rate);
      }
    }
    await insert('ai_requests', {
      owner_id: owner, model, source, status,
      input_tokens: usage?.prompt_tokens ?? null, output_tokens: usage?.completion_tokens ?? null,
      total_tokens: tokens, duration_ms: Math.max(0, Math.round(durationMs)),
      estimated_cost_micro: estimatedCost,
    });
  } catch {
    console.error('Não foi possível registrar a telemetria de IA.');
  }
}
