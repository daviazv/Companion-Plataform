// Only explicit requests are stored; no inferred sensitive attributes.
export function explicitMemory(message:string):string|null{const match=message.trim().match(/^(?:lembre-se de que|lembre que|memorize que)\s+(.+)$/iu);const content=match?.[1]?.trim();return content&&content.length<=500?content:null;}
