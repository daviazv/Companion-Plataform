export type Role='user'|'moderator'|'admin'|'owner';
const ranks:Record<Role,number>={user:0,moderator:1,admin:2,owner:3};
export function permits(role:Role,minimum:Role){return ranks[role]>=ranks[minimum];}
export function assignable(role:Role,target:Role){return role==='owner'&&target!=='owner';}
