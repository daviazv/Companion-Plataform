export const notificationTypes=['favorite','review','use'] as const;
export type NotificationType=typeof notificationTypes[number];
export function shouldNotify(actor:string,recipient:string,kind:NotificationType,prefs:Partial<Record<NotificationType,boolean>>={}){return actor!==recipient && prefs[kind]!==false;}
export function publicProfile(row:{displayName:string;bio:string;public:boolean}|null){return row?.public?{displayName:row.displayName,bio:row.bio}:null;}
