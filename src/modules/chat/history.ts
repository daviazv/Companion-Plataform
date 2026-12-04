export const MAX_SEARCH_RESULTS=100;
export function literalSearch(value:string){return value.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
export function replyContext(content:string,quoted?:{role:string;content:string}){if(!quoted)return content;return JSON.stringify({message:content,replyTo:{role:quoted.role==='user'?'user':'assistant',excerpt:Array.from(quoted.content).slice(0,600).join('')}});}
export function validReplyId(value:unknown):boolean{return typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);}
