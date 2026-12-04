export type Credit={wallet_key:string;allowance:number;used:number;reserved:number;expires_at:Date};
export type Allocation={wallet_key:string;amount:number};
export function allocate(credits:Credit[],amount:number,now:Date):Allocation[]|null{
 if(!Number.isSafeInteger(amount)||amount<=0)throw Error('Reserva inválida');
 const result:Allocation[]=[];let remaining=amount;
 for(const c of [...credits].filter(c=>c.expires_at>now).sort((a,b)=>+a.expires_at-+b.expires_at||a.wallet_key.localeCompare(b.wallet_key))){const n=Math.min(remaining,Math.max(0,c.allowance-c.used-c.reserved));if(n>0)result.push({wallet_key:c.wallet_key,amount:n});remaining-=n;if(!remaining)return result;}
 return null;
}
export function distribute(allocations:Allocation[],actual:number){if(!Number.isSafeInteger(actual)||actual<0||!allocations.length)throw Error('Consumo inválido');let remaining=actual;return allocations.map((a,i)=>{const used=i===allocations.length-1?remaining:Math.min(a.amount,remaining);remaining-=used;return {...a,used};});}
