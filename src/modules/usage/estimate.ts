// Conservative byte-based estimate, not a provider-reported token count.
export function estimateReservation(messages:unknown,maxOutput:number){return new TextEncoder().encode(JSON.stringify(messages)).length+maxOutput+512;}
