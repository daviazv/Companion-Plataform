import type {Turn} from './context-window';
const bytes=(s:string)=>new TextEncoder().encode(s).length;
const normalize=(s:string)=>s.replace(/\s+/gu,' ').trim();
const terms=(s:string)=>new Set(normalize(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').match(/[\p{L}\p{N}]{4,}/gu)??[]);
/** Extractive recap: only previous user statements, never generated claims. No persistence or AI calls. */
export function conversationRecap(older:Turn[],query:string,budget=2400,maxItems=8):string[]{
 const q=terms(query);const seen=new Set<string>();const candidates:{text:string;index:number;score:number}[]=[];
 for(let i=older.length-1;i>=0;i--){
  if(older[i].role!=='user')continue;
  const text=normalize(older[i].content);if(!text||seen.has(text))continue;seen.add(text);
  // Do not truncate statements into potentially misleading fragments.
  if(bytes(text)>600)continue;
  const score=[...terms(text)].filter(w=>q.has(w)).length;
  candidates.push({text,index:i,score});
 }
 candidates.sort((a,b)=>b.score-a.score||b.index-a.index);
 const selected:typeof candidates=[];let remaining=Math.max(0,budget-2);
 for(const candidate of candidates){if(selected.length>=maxItems)break;const size=bytes(JSON.stringify(candidate.text))+1;if(size>remaining)continue;selected.push(candidate);remaining-=size;}
 return selected.sort((a,b)=>a.index-b.index).map(x=>x.text);
}
