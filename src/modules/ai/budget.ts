// Values are integer micro-reais (R$ 1 = 1,000,000 units).
export function costCeiling(tokens:number, rate:number){
 if(!Number.isSafeInteger(tokens)||tokens<0||!Number.isSafeInteger(rate)||rate<0)throw Error('Invalid cost inputs');
 const value=(BigInt(tokens)*BigInt(rate)+999999n)/1000000n;
 if(value>BigInt(Number.MAX_SAFE_INTEGER))throw Error('Cost overflow');
 return Number(value);
}
export function budgetPeriods(now:Date){const iso=now.toISOString();return [iso.slice(0,10),iso.slice(0,7)] as const;}
export function fitsBudget(used:number,reserved:number,amount:number,limit:number|null){return limit===null||used+reserved+amount<=limit;}
