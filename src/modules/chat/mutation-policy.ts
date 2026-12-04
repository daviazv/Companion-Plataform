export const GENERATION_TIMEOUT_MS=90_000;
export const LEASE_MS=300_000;
export function leaseActive(expires:unknown,now=Date.now()){return expires instanceof Date&&expires.getTime()>now;}
export function editContent(value:unknown){if(typeof value!=='string')return null;const text=value.trim();return text.length>0&&text.length<=4000?text:null;}
export function quoteExcerpt(text:string){return Array.from(text).slice(0,600).join('');}
