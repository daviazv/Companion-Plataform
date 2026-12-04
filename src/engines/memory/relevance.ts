import { semanticBonus } from './vector-ranking.ts';

export type Memory = {id:string;content:string;pinned:boolean};
const stop=new Set(['que','com','para','por','uma','das','dos','isso','esse','esta','este','como','sobre','mais','tem','meu','minha','seu','sua','voce','gosta']);
const words=(s:string)=>new Set((s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').match(/[\p{L}\p{N}]{3,}/gu)||[]).filter(w=>!stop.has(w)));
export function relevantMemories(items:Memory[],query:string,limit=8,budget=4000,previousQueries:string[]=[],semanticScores?:ReadonlyMap<string,number>){const q=words(query);const previous=words(previousQueries.slice(-2).join(" "));const ranked=items.map(m=>({m,score:semanticBonus(semanticScores?.get(m.id))+[...words(m.content)].reduce((score,w)=>score+(q.has(w)?3:previous.has(w)?1:0),0)})).filter(x=>x.m.pinned||x.score>0).sort((a,b)=>Number(b.m.pinned)-Number(a.m.pinned)||b.score-a.score);const result:string[]=[];let remaining=budget;for(const {m} of ranked){if(result.length>=limit)break;const size=new TextEncoder().encode(JSON.stringify(m.content)).length+1;if(size>remaining)continue;result.push(m.content);remaining-=size;}return result;}
