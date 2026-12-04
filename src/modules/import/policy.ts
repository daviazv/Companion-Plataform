export const IMPORT_SESSION_MS=30*60*1000;
export const MAX_IMPORT_FILES=5;
export function importAllowance(limit:unknown,used:unknown){return typeof limit==='number'&&Number.isSafeInteger(limit)&&limit>=0&&typeof used==='number'&&Number.isSafeInteger(used)&&used>=0&&used<limit;}
export function importPeriod(now:Date,subscription?:string){return subscription?'paid:'+subscription:'free:'+now.toISOString().slice(0,7);}
export function importFileCount(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=MAX_IMPORT_FILES;}
