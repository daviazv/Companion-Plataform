/** Only regenerate the last assistant reply, or retry an unanswered last user turn. */
export function regenerationTurn<T extends {id?:unknown;role:unknown;content:unknown;image?:unknown;kind?:unknown}>(latestFirst:readonly T[],target:string){
 const last=latestFirst[0];if(!last||last.id!==target||last.kind==='check-in')return null;
 const user=last.role==='assistant'?latestFirst[1]:last;
 if(!user||user.role!=='user'||typeof user.content!=='string'||(!user.content.trim() && user.image !== true))return null;
 return {user,replace:last.role==='assistant'?last:null};
}
