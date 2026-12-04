export type Turn = {role:'user'|'assistant';content:string};
const bytes=(s:string)=>new TextEncoder().encode(s).length;
/** Preserve the most recent contiguous turns within a byte budget. No extra AI call. */
export function contextWindow(turns:Turn[],budget=16000):Turn[]{
 const selected:Turn[]=[];let remaining=Math.max(0,budget);
 for(let i=turns.length-1;i>=0;i--){const turn=turns[i];const size=bytes(JSON.stringify(turn))+1;if(size>remaining)break;selected.unshift(turn);remaining-=size;}
 // Avoid starting a context window with an orphaned assistant reply.
 while(selected[0]?.role==='assistant')selected.shift();
 return selected;
}
