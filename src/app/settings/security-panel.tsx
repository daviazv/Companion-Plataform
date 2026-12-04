'use client';
import {useEffect,useState} from 'react';
import DeletionPanel from './deletion-panel';
import {createAuthClient} from 'better-auth/react';
const auth=createAuthClient();
type Device={id:string;token:string;userAgent?:string|null;expiresAt:Date|string};
export default function SecurityPanel(){const [devices,D]=useState<Device[]>([]),[current,C]=useState(''),[status,S]=useState(''),[busy,B]=useState(false);
async function refresh(){const [list,session]=await Promise.all([auth.listSessions(),auth.getSession()]);if(list.error||session.error)throw Error();D(list.data??[]);C(session.data?.session.id??'');}
useEffect(()=>{void refresh().catch(()=>S('Não foi possível carregar sessões.'));},[]);
async function action(fn:()=>Promise<void>){B(true);S('');try{await fn();}catch{S('Não foi possível concluir a operação.');}finally{B(false);}}
return <><section><h2>Dispositivos conectados</h2>{devices.map(d=><div key={d.id}><p>{d.userAgent||'Dispositivo desconhecido'} {current===d.id?'(sessão atual)':''}</p><small>Expira em {new Date(d.expiresAt).toLocaleDateString('pt-BR')}</small>{current!==d.id&&<button disabled={busy} onClick={()=>void action(async()=>{const r=await auth.revokeSession({token:d.token});if(r.error)throw Error();await refresh();S('Sessão encerrada.');})}>Encerrar</button>}</div>)}<button disabled={busy} onClick={()=>void action(async()=>{const r=await auth.revokeOtherSessions();if(r.error)throw Error();await refresh();S('Outras sessões encerradas.');})}>Encerrar outras sessões</button></section><section><h2>Seus dados</h2><p>Exporte perfil, personagens, conversas, memórias e registros de uso em JSON.</p><a href="/api/account/export" download>Exportar meus dados</a></section><DeletionPanel/><p role="status">{status}</p></>}
