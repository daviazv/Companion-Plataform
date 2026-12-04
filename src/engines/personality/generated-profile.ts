import { z } from 'zod';
import { profileSchema } from './schema.ts';

const fields = z.record(z.string(), z.unknown());

function optionalText(value: unknown) {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string')
      .map(item => item.trim()).filter(Boolean).join(', ').slice(0, 500);
  }
  return typeof value === 'string' ? value.trim().slice(0, 500) : '';
}

export function parseGeneratedProfile(content: string) {
  const text = content.trim();
  const fenced = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/i.exec(text)?.[1];
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  let raw: unknown;
  try {
    const json = text.startsWith('[') ? text : fenced ?? (first >= 0 && last > first ? text.slice(first, last + 1) : text);
    raw = JSON.parse(json);
  } catch {
    return { ok: false, reason: 'invalid_json' } as const;
  }

  const root = fields.safeParse(raw);
  if (!root.success) return { ok: false, reason: 'expected_object' } as const;
  const data = root.data;
  const wrapped = fields.safeParse(data.profile ?? data.character ?? data.personagem);
  const profile = data.name !== undefined || data.nome !== undefined || !wrapped.success ? data : wrapped.data;
  const rawAge = profile.age ?? profile.idade;
  const ageText = typeof rawAge === 'string' ? /^(\d{1,3})(?:\s+(?:anos?|years?(?:\s+old)?))?$/i.exec(rawAge.trim()) : null;
  const result = profileSchema.safeParse({
    name: profile.name ?? profile.nome,
    age: ageText ? Number(ageText[1]) : rawAge,
    description: profile.description ?? profile.descrição ?? profile.descricao,
    traits: optionalText(profile.traits ?? profile.traços ?? profile.tracos),
    style: optionalText(profile.style ?? profile.estilo),
    interests: optionalText(profile.interests ?? profile.interesses),
  });
  if (result.success) return { ok: true, profile: result.data } as const;
  return {
    ok: false,
    reason: 'invalid_fields',
    fields: result.error.issues.map(issue => ({ field: issue.path[0], code: issue.code })),
  } as const;
}
