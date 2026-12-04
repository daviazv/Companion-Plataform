export const reactions=['like','love','laugh'] as const;
export type Reaction=typeof reactions[number];
export function validReaction(v:unknown):v is Reaction|null{return v===null||reactions.some(r=>r===v);}
