"use client";
import { GroupChat, groupRequest, type GroupItem } from '../groups/groups';
import type { NarrativeEventId } from '@/engines/behavior/events';
import { replyBubbles } from '@/modules/chat/reply-bubbles';
import {ChatAttachmentPicker,ChatAttachmentPreview,ChatAttachmentImage,imageBase64} from './chat-attachment';
import type {CheckIn} from '@/engines/behavior/check-in';
import type {Narrative} from '@/engines/behavior/narrative';
import {ChatTools} from "./chat-tools";import type {Routine} from "@/engines/behavior/routine";import {NotificationsPanel} from "./notifications-panel";import {CharacterImage} from "./character-images";import Link from "next/link";import {PublicationPanel} from "./publication-panel";import {Discover} from "iconsax-react";import {BillingPanel} from "./billing-panel";import {UsagePanel} from "./usage-panel";import {PersonalityPanel} from "./personality-panel";import {MemoryPanel} from "./memory-panel";import {ImportPanel} from "./import-panel";import {useCallback,useEffect,useLayoutEffect,useState,useRef} from 'react';import {Add,Send2,Sun1,ArrowLeft,Logout,Setting2,People,SearchNormal,More} from 'iconsax-react';import * as Dialog from '@radix-ui/react-dialog';import {createAuthClient} from 'better-auth/react';type C={created_at?:string;narrativeEvent?:NarrativeEventId|null;consecutiveReplies?:boolean;checkIn?:CheckIn;pinned?:boolean;archived?:boolean;routine?:Routine;narrative?:Narrative;id:string;name:string;age:number;profile:{description:string}};type M={consecutive?:boolean;kind?:'check-in';image?:boolean;edited_at?:string;reply_to?:string;reply_excerpt?:string;reaction?:'like'|'love'|'laugh'|null;id?:string;created_at?:string;role:string;content:string};export default function Workspace({name,staff,initialGroups}:{name:string;staff:boolean;initialGroups:boolean}){const [search,Search]=useState(''),[messageSearch,MS]=useState(''),[historyLoading,HL]=useState(false);const [mutation,Mutation]=useState<{message:M;remove:boolean}|null>(null),[editDraft,EditDraft]=useState(''),[mutationBusy,MutationBusy]=useState(false);const [attachment,attach]=useState<File|null>(null);
const [imageConsent,setImageConsent]=useState(false);
const [vision,setVision]=useState(false);
function chooseAttachment(file:File|null){attach(file);setImageConsent(false);}
useEffect(()=>{
 fetch('/api/vision/status').then(async response=>{if(response.ok)setVision((await response.json()).available===true);}).catch(()=>{});
},[]);
const [groupList, setGroupList] = useState<GroupItem[]>([]);
const [selectedGroup, setSelectedGroup] = useState<GroupItem | null>(null);
const [filter, setFilter] = useState<'all' | 'characters' | 'groups' | 'archived'>(initialGroups ? 'groups' : 'all');
const [newGroup, setNewGroup] = useState(false);
const [groupName, setGroupName] = useState('');
const [groupBusy, setGroupBusy] = useState(false);
const [groupError, setGroupError] = useState('');
const [groupListError, setGroupListError] = useState('');
const loadGroups = useCallback(async (signal?: AbortSignal) => {
  try {
    const items = await groupRequest<GroupItem[]>('', undefined, signal);
    if (!signal?.aborted) { setGroupList(items); setGroupListError(''); }
  } catch {
    if (!signal?.aborted) setGroupListError('Não foi possível atualizar os grupos.');
  }
}, []);
useEffect(() => {
  const controller = new AbortController();
  const update = () => { if (!document.hidden) void loadGroups(controller.signal); };
  update();
  const interval = setInterval(update, 15_000);
  window.addEventListener('focus', update);
  return () => { controller.abort(); clearInterval(interval); window.removeEventListener('focus', update); };
}, [loadGroups]);

async function groupAction(action: 'create' | 'accept' | 'decline') {
  if (groupBusy || (action !== 'create' && !selectedGroup)) return;
  setGroupBusy(true);
  setGroupError('');
  try {
    if (action === 'create') {
      const name = groupName.trim();
      const item = await groupRequest<{ id: string }>('', { name });
      chooseGroup({ id: item.id, name, count: 1, invitation: false, updated: new Date().toISOString() });
      setNewGroup(false);
      setGroupName('');
      if (filter === 'characters' || filter === 'archived') setFilter('all');
    } else if (selectedGroup) {
      await groupRequest('/' + selectedGroup.id, { action });
      setSelectedGroup(action === 'accept' ? { ...selectedGroup, invitation: false } : null);
    }
    await loadGroups();
  } catch (reason) {
    setGroupError(reason instanceof Error ? reason.message : 'Não foi possível atualizar o grupo.');
  } finally { setGroupBusy(false); }
}
function chooseGroup(group: GroupItem) {
  selected.current = '';
  A(null);
  E('');
  setGroupError('');
  setSelectedGroup(group);
}
const [showTools, setShowTools] = useState(false);
const selected=useRef('');const messageEpoch=useRef(0);const [reply,R]=useState<M|null>(null),[results,Results]=useState<M[]|null>(null),[searchBusy,SB]=useState(false),[truncated,Truncated]=useState(false);async function searchHistory(){if(!active||searchBusy||busy)return;const id=active.id,q=messageSearch.trim();if(q.length<2)return;SB(true);E('');try{const r=await fetch('/api/chat/'+id+'/search?q='+encodeURIComponent(q));if(!r.ok)throw Error('Falha na busca');const data=await r.json();if(selected.current===id){Results(data.messages);Truncated(data.truncated)}}catch(e){E(String(e))}finally{SB(false)}}const [imageRevision,IR]=useState(0);const [list,L]=useState<C[]>([]),[active,A]=useState<C|null>(null),[messages,M]=useState<M[]>([]),[open,O]=useState(false),[text,T]=useState(''),[busy,B]=useState(false),[error,E]=useState(''),[step,S]=useState(0),[loading,Q]=useState(true);const activeId=active?.id;
const checkInEnabled=active?.checkIn?.enabled;
const isArchived=active?.archived;
useEffect(()=>{
 if(!activeId||!checkInEnabled||isArchived||busy||historyLoading||mutationBusy)return;
 const controller=new AbortController();
 async function syncScheduled(){
  if(document.hidden)return;
  const epoch=messageEpoch.current;
  try{
   const response=await fetch('/api/chat/'+activeId+'?scheduled=1',{signal:controller.signal});
   if(!response.ok)return;
   const recent:M[]=await response.json();
   if(controller.signal.aborted||selected.current!==activeId||epoch!==messageEpoch.current)return;
   M(items=>{
    const ids=new Set(items.map(item=>item.id));
    const arrived=recent.filter(item=>!ids.has(item.id));
    if(!arrived.length)return items;
    return [...items,...arrived].sort((a,b)=>(a.created_at??'').localeCompare(b.created_at??'')||(a.id??'').localeCompare(b.id??''));
   });
  }catch{}
 }
 void syncScheduled();
 const timer=setInterval(()=>void syncScheduled(),15000);
 return ()=>{clearInterval(timer);controller.abort();};
},[activeId,checkInEnabled,isArchived,busy,historyLoading,mutationBusy]);
const [draft,D]=useState({name:'',age:22,description:'',traits:'',style:'',interests:''});const [idea, I] = useState(''), [generating, G] = useState(false);
async function generate() {
  G(true);
  E('');
  const fallback = 'Não foi possível gerar o perfil agora. Tente novamente.';
  try {
    const response = await fetch('/api/personality/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: idea }),
    });
    if (!response.ok) {
      const isPlainText = response.headers.get('content-type')?.startsWith('text/plain');
      const message = isPlainText ? (await response.text()).trim() : '';
      E(message && message.length <= 300 && !message.startsWith('<') ? message : fallback);
      return;
    }
    D(await response.json());
  } catch {
    E(fallback);
  } finally {
    G(false);
  }
}
const abort=useRef<AbortController|null>(null);const scroller=useRef<HTMLDivElement>(null);const follow=useRef(true);async function refresh(){try{const r=await fetch('/api/companions');if(!r.ok)throw Error();const rows:C[]=await r.json();L(rows);A(old=>old?rows.find(c=>c.id===old.id)??null:null);}catch{E('Não foi possível carregar as personagens.');}finally{Q(false);}}useEffect(()=>{void refresh();try{document.documentElement.classList.toggle('dark',localStorage.getItem('companion-theme')==='dark')}catch{}},[]);useLayoutEffect(()=>{const box=scroller.current;if(follow.current&&box)box.scrollTop=box.scrollHeight;},[messages,activeId,historyLoading]);async function choose(c:C){setSelectedGroup(null);if(selected.current!==c.id)T('');follow.current=true;setShowTools(false);messageEpoch.current++;chooseAttachment(null);Mutation(null);selected.current=c.id;A(c);M([]);MS('');Results(null);R(null);E('');HL(true);try{const r=await fetch('/api/chat/'+c.id);if(!r.ok)throw Error();const rows=await r.json();if(selected.current===c.id)M(rows);}catch{if(selected.current===c.id)E('Falha ao carregar conversa.');}finally{if(selected.current===c.id)HL(false);}}async function reactTo(m:M,reaction:NonNullable<M['reaction']>){if(!active||!m.id||busy)return;const id=active.id;const value=m.reaction===reaction?null:reaction;try{const r=await fetch(`/api/chat/${id}/messages/${m.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({reaction:value})});if(!r.ok)throw Error('Não foi possível reagir');if(selected.current===id)M(rows=>rows.map(row=>row.id===m.id?{...row,reaction:value}:row));}catch(e){E(String(e))}}async function saveMutation(){if(!mutation||!active||!mutation.message.id||mutationBusy||busy)return;const id=active.id;MutationBusy(true);E('');try{const r=await fetch(`/api/chat/${id}/messages/${mutation.message.id}`,{method:mutation.remove?'DELETE':'PATCH',headers:{'Content-Type':'application/json'},...(mutation.remove?{}:{body:JSON.stringify({content:editDraft})})});if(!r.ok)throw Error((await r.text())||'Não foi possível alterar a mensagem.');Mutation(null);if(selected.current===id){messageEpoch.current++;Results(null);MS('');R(null);const persisted=await fetch('/api/chat/'+id);if(!persisted.ok)throw Error('Alteração salva, mas não foi possível atualizar o histórico.');if(selected.current===id)M(await persisted.json());}}catch(e){E(String(e))}finally{MutationBusy(false)}}async function send(target?: M) {
  if (!active || active.archived || historyLoading || busy || mutationBusy ||
    (!target && ((!text.trim() && !attachment) || (attachment && !imageConsent)))) return;
  const value = text.trim();
  const id = active.id;
  const previous = messages;
  const pending: M = { role: 'user', content: value, created_at: new Date().toISOString(),
    reply_excerpt: (reply?.content || (reply?.image ? 'Imagem anexada' : '')).slice(0, 600) };
  let accepted = false;
  let frame = 0;
  let output = '';
  const controller = new AbortController();
  abort.current = controller;
  follow.current = true;
  if (!target) {
    T('');
    M([...previous, pending]);
  }
  Results(null);
  MS('');
  B(true);
  E('');

  function renderOutput(consecutive: boolean) {
    frame = 0;
    if (selected.current === id) M(rows => rows.map((row, index) =>
      index === rows.length - 1 ? { ...row, content: output, consecutive } : row));
  }
  try {
    const image = !target && attachment ? await imageBase64(attachment) : undefined;
    const response = await fetch('/api/chat/' + id, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(target ? { regenerate: target.id } : { content: value, replyTo: reply?.id, ...(image ? { image, imageConsent: true } : {}) }),
      signal: controller.signal,
    });
    if (!response.ok || !response.body) {
      const type = response.headers.get('content-type') ?? '';
      const message = type.startsWith('text/plain') ? (await response.text()).trim() : '';
      throw Error(message && message.length <= 300 && !message.startsWith('<') ? message : 'Não deu para gerar a resposta. Tente de novo.');
    }
    accepted = true;
    R(null);
    if (!target) chooseAttachment(null);
    const imageId = response.headers.get('x-chat-attachment-id') ?? undefined;
    const consecutive = response.headers.get('x-chat-reply-format') === 'consecutive';
    const placeholder = { role: 'assistant', content: '', consecutive };
    M(target ? [...(target.role === 'assistant' ? previous.slice(0, -1) : previous), placeholder] :
      [...previous, { ...pending, id: imageId, image: Boolean(imageId) }, placeholder]);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      output += decoder.decode(chunk.value, { stream: true });
      if (!frame) frame = requestAnimationFrame(() => renderOutput(consecutive));
    }
    output += decoder.decode();
    cancelAnimationFrame(frame);
    renderOutput(consecutive);
  } catch (error) {
    if (!controller.signal.aborted) E(error instanceof Error ? error.message : 'Não deu para gerar a resposta.');
    if (!accepted && !target) {
      T(value);
      M(previous);
    }
    if (target && selected.current === id) M(previous);
    if (accepted && !target) M(rows => rows.at(-1)?.content === '' && rows.at(-1)?.role === 'assistant' ? rows.slice(0, -1) : rows);
  } finally {
    cancelAnimationFrame(frame);
    if (accepted) {
      try {
        const stored = await fetch('/api/chat/' + id);
        if (stored.ok && selected.current === id) M(await stored.json());
      } catch {}
    }
    B(false);
    abort.current = null;
  }
}
const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR');
const entries = [
  ...list.filter(character => filter !== 'groups' && Boolean(character.archived) === (filter === 'archived'))
    .map(character => ({ type: 'character' as const, id: character.id, name: character.name, date: character.created_at ?? '', priority: character.pinned ? 1 : 0, character })),
  ...groupList.filter(() => filter === 'all' || filter === 'groups')
    .map(group => ({ type: 'group' as const, id: group.id, name: group.name, date: group.updated, priority: group.invitation ? 2 : 0, group })),
].filter(entry => entry.name.toLocaleLowerCase('pt-BR').includes(normalizedSearch))
  .sort((left, right) => right.priority - left.priority || right.date.localeCompare(left.date));
const filters = [{ key: 'all', label: 'Todas' }, { key: 'characters', label: 'Personagens' },
  { key: 'groups', label: 'Grupos' }, { key: 'archived', label: 'Arquivo' }] as const;

return <main className={'workspace chat-refresh unified-workspace '+(active || selectedGroup ? 'has-active' : '')}><aside className="inbox-sidebar">
  <div className="workspace-brand"><Link href="/" aria-label="Página inicial do Companion"><span className="brand-mark" aria-hidden="true">c</span> Companion</Link></div>
  <div className="sidehead"><h1>Conversas</h1>
    <details className="new-conversation">
      <summary aria-label="Nova conversa"><Add size={22} color="currentColor"/><span>Nova</span></summary>
      <div onClick={event => event.currentTarget.closest('details')?.removeAttribute('open')}>
        <button type="button" disabled={busy} onClick={()=>{S(0);O(true);}}>Criar personagem</button>
        <button type="button" disabled={busy} onClick={()=>{setGroupError('');setNewGroup(true);}}>Criar grupo</button>
      </div>
    </details>
  </div>
  <div className="inbox-controls">
    <label className="inbox-search"><SearchNormal size={17} color="currentColor"/><input aria-label="Buscar conversas" placeholder="Buscar conversas" value={search} onChange={e=>Search(e.target.value)}/></label>
    <div className="inbox-filters" aria-label="Filtrar conversas">
      {filters.map(item => <button type="button" key={item.key} aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label}</button>)}
    </div>
  </div>
  <div className="inbox-items">
    {groupListError && filter !== 'characters' && filter !== 'archived' && <p className="muted inbox-notice" role="status">{groupListError}</p>}
    {loading && !entries.length ? <p className="muted inbox-notice">Carregando conversas…</p> : !entries.length ? <p className="muted inbox-notice">{normalizedSearch ? 'Nenhuma conversa encontrada.' : filter === 'archived' ? 'Nenhuma conversa arquivada.' : 'Nenhuma conversa por aqui ainda.'}</p> : entries.map(entry => entry.type === 'character' ?
      <button disabled={busy} className={'contact ' + (active?.id === entry.id ? 'selected' : '')} aria-current={active?.id === entry.id ? 'true' : undefined} key={'character-' + entry.id} onClick={()=>void choose(entry.character)}>
        <CharacterImage id={entry.id} name={entry.name} revision={imageRevision}/><span><b>{entry.character.pinned ? '• ' : ''}{entry.name}</b><small>{entry.character.profile.description}</small></span>
      </button> :
      <button disabled={busy} className={'contact ' + (selectedGroup?.id === entry.id ? 'selected' : '')} aria-current={selectedGroup?.id === entry.id ? 'true' : undefined} key={'group-' + entry.id} onClick={()=>chooseGroup(entry.group)}>
        <span className="group-icon"><People size={21} color="currentColor"/></span><span><b>{entry.name}</b><small>{entry.group.invitation ? 'Convite pendente' : 'Grupo · ' + entry.group.count + (entry.group.count === 1 ? ' participante' : ' participantes')}</small></span>
      </button>)}
  </div>
  <div className="workspace-side-footer">
    <nav className="workspace-utilities" aria-label="Ferramentas da conta"><ImportPanel vision={vision} onStyle={style=>{D(d=>({...d,style}));S(0);O(true);}}/><Link href="/explore" aria-label="Explorar comunidade" title="Explorar comunidade"><Discover size={24} color="currentColor" variant="Linear"/></Link><UsagePanel/><BillingPanel/><NotificationsPanel onConversation={id=>{
 const companion=list.find(item=>item.id===id);
 if(!companion||busy)return false;
 setFilter(companion.archived ? 'archived' : 'all');
 void choose(companion);
 return true;
}}/>{staff&&<Link href="/dashboard/admin" aria-label="Administração" title="Administração"><Setting2 size={24} color="currentColor" variant="Linear"/></Link>}<button title="Alternar tema" onClick={()=>{const dark=document.documentElement.classList.toggle('dark');try{localStorage.setItem('companion-theme',dark?'dark':'light')}catch{}}}><Sun1 size={24} color="currentColor" variant="Linear"/></button><button title="Sair" onClick={async()=>{await createAuthClient().signOut();location.href='/';}}><Logout size={24} color="currentColor" variant="Linear"/></button></nav>
    <Link href="/settings" className="workspace-account" title="Configurações da conta"><span aria-hidden="true">{name.trim().slice(0, 1).toLocaleUpperCase('pt-BR')}</span><b>{name}</b><small>Conta</small></Link>
  </div>
</aside>
<section className="chat unified-chat">
{selectedGroup ? selectedGroup.invitation ? <div className="inbox-invitation">
  <button className="inbox-back" onClick={()=>setSelectedGroup(null)}><ArrowLeft size={18} color="currentColor"/> Conversas</button>
  <span className="group-icon"><People size={24} color="currentColor"/></span>
  <h2>{selectedGroup.name}</h2><p>Você recebeu um convite para este grupo.</p>
  {groupError && <p className="error" role="alert">{groupError}</p>}
  <div className="actions"><button disabled={groupBusy} onClick={()=>void groupAction('decline')}>Recusar</button><button className="primary" disabled={groupBusy} onClick={()=>void groupAction('accept')}>Entrar no grupo</button></div>
</div> : <GroupChat key={selectedGroup.id} id={selectedGroup.id} name={selectedGroup.name} onBack={()=>setSelectedGroup(null)} onLeave={()=>{setSelectedGroup(null);void loadGroups();}}/> :
active?<><header><button className="back" disabled={busy} onClick={()=>{selected.current="";A(null)}} aria-label="Voltar"><ArrowLeft size={24} color="currentColor" variant="Linear"/></button><CharacterImage id={active.id} name={active.name} revision={imageRevision}/><div><b>{active.name}</b><small>{busy ? 'Preparando resposta…' : 'Personagem de IA'}</small></div><div className="chat-header-tools"><button className="chat-search-toggle" type="button" aria-label="Busca e exportação" aria-expanded={showTools} onClick={()=>{setShowTools(!showTools);if(showTools){MS('');Results(null);}}}><SearchNormal size={19} color="currentColor"/></button><ChatTools key={active.id} id={active.id} pinned={active.pinned} archived={active.archived} routine={active.routine} narrative={active.narrative} narrativeEvent={active.narrativeEvent} consecutiveReplies={active.consecutiveReplies} checkIn={active.checkIn} generating={busy}
 onSaved={()=>void refresh()} onReset={()=>{
  messageEpoch.current++; M([]); chooseAttachment(null); R(null); Results(null); MS(''); Mutation(null); E('');
 } }/><PersonalityPanel key={active.id+'-profile'} id={active.id} onImagesChanged={()=>IR(v=>v+1)} onSaved={()=>{void refresh()}}/><MemoryPanel key={active.id} id={active.id}/><PublicationPanel key={active.id+"-publication"} id={active.id} profile={active.profile}/></div></header>{showTools&&<div className="message-tools"><input aria-label="Buscar mensagens" placeholder="Buscar no chat" value={messageSearch} maxLength={120} onChange={e=>{MS(e.target.value);Results(null)}} onKeyDown={e=>{if(e.key==='Enter')void searchHistory()}}/><button disabled={busy||historyLoading||searchBusy||messageSearch.trim().length<2} onClick={()=>void searchHistory()}>{searchBusy?'Buscando…':'Buscar'}</button>{results&&<button onClick={()=>{Results(null);MS('')}}>Limpar</button>}<button disabled={busy||historyLoading} onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(messages,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="conversa.json";a.click();URL.revokeObjectURL(url)}}>Exportar</button></div>}<div className="messages" ref={scroller} onScroll={e=>{const box=e.currentTarget;follow.current=box.scrollHeight-box.scrollTop-box.clientHeight<96;}}>
<div className="message-track">{historyLoading&&<p className="muted">Carregando histórico…</p>}{!historyLoading&&messages.length===0&&<div className="empty"><CharacterImage id={active.id} name={active.name} revision={imageRevision} kind="banner"/><CharacterImage id={active.id} name={active.name} revision={imageRevision} big/><h2>Conheça {active.name}</h2><p>{active.profile.description}</p></div>}{results&&<p className="muted" role="status">{results.length} resultado(s){truncated?' · refine a busca para ver outros':''}</p>}{(results??messages.filter(m=>m.content.toLocaleLowerCase().includes(messageSearch.toLocaleLowerCase()))).map((m,i)=>{
const bubbles=m.role==='assistant'&&m.consecutive?replyBubbles(m.content):[];
const canRetry = m.id && !busy && !historyLoading && !active.archived && !results && m.id === messages.at(-1)?.id &&
  m.kind !== 'check-in' && (m.role === 'user' || messages.at(-2)?.role === 'user');
const isTyping = m.role === 'assistant' && !m.content;
const showMenu = !busy && (m.id || m.content);
return <div key={m.id ?? i} className={'message-row ' + m.role}>
  <div className={'bubble ' + m.role + (bubbles.length > 1 ? ' bubble-group' : '')}>
    {m.reply_excerpt && <blockquote className="reply-quote">{m.reply_excerpt}</blockquote>}
    {m.image && m.id && <ChatAttachmentImage companionId={active.id} messageId={m.id}/>}
    {bubbles.length > 1 ? bubbles.map((bubble, index) => <div className="bubble-part" key={index}>{bubble}</div>) :
      isTyping ? <span className="typing-dots" role="status" aria-label="Digitando"><i/><i/><i/></span> : m.content}
  </div>
  <div className="message-foot">
    {m.kind === 'check-in' && <small>Mensagem espontânea</small>}
    {m.edited_at && <small>Editada</small>}
    {m.created_at && <time dateTime={m.created_at} title={new Date(m.created_at).toLocaleString('pt-BR')}>{new Date(m.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time>}
    {m.reaction && <span className="reaction-pill" title={{ like: 'Gostei', love: 'Amei', laugh: 'Engraçado' }[m.reaction]}>{ { like: '👍', love: '♥', laugh: '😄' }[m.reaction] }</span>}
    {showMenu && <details className="message-menu" name="chat-message-actions" onToggle={event => {
      const details = event.currentTarget;
      const menu = details.lastElementChild;
      const bounds = scroller.current?.getBoundingClientRect();
      if (details.open && menu && bounds) {
        const rect = details.getBoundingClientRect();
        details.classList.toggle('opens-up', bounds.bottom - rect.bottom < menu.clientHeight + 4 && rect.top - bounds.top > bounds.bottom - rect.bottom);
      }
    }}>
      <summary aria-label="Ações da mensagem" title="Ações da mensagem"><More size={19} color="currentColor"/></summary>
      <div onClick={event => event.currentTarget.closest('details')?.removeAttribute('open')}>
        {m.id && <div className="message-reactions">{(['like', 'love', 'laugh'] as const).map((reaction, index) =>
          <button key={reaction} aria-pressed={m.reaction === reaction} aria-label={['Gostei', 'Amei', 'Engraçado'][index]} title={['Gostei', 'Amei', 'Engraçado'][index]} onClick={() => void reactTo(m, reaction)}>{['👍', '♥', '😄'][index]}</button>
        )}</div>}
        {m.id && !active.archived && <button onClick={() => R(m)}>Responder</button>}
        {m.id && m.role === 'user' && <button onClick={() => {EditDraft(m.content); Mutation({ message: m, remove: false });}}>Editar</button>}
        {canRetry && <button disabled={mutationBusy} onClick={() => void send(m)}>{m.role === 'assistant' ? 'Regenerar' : 'Tentar resposta novamente'}</button>}
        {m.content && <button onClick={() => navigator.clipboard.writeText(m.content).catch(() => E('Não foi possível copiar.'))}>Copiar</button>}
        {m.id && <button onClick={() => Mutation({ message: m, remove: true })}>Excluir</button>}
      </div>
    </details>}
  </div>
</div>})}
{busy && !historyLoading && messages.at(-1)?.role === 'user' && <div className="message-row assistant"><div className="bubble assistant"><span className="typing-dots" role="status" aria-label="Aguardando resposta"><i/><i/><i/></span></div></div>}
</div></div>{reply&&<div className="reply-preview"><div><small>Respondendo à mensagem</small><p>{reply.content||(reply.image?'Imagem anexada':'')}</p></div><button onClick={()=>R(null)} aria-label="Cancelar resposta">Cancelar</button></div>}{attachment&&!busy&&!active.archived&&<ChatAttachmentPreview file={attachment} consent={imageConsent} onConsent={setImageConsent} onRemove={()=>chooseAttachment(null)}/>}
<form className="composer" onSubmit={e=>{e.preventDefault();void send()}}>{vision&&!busy&&<ChatAttachmentPicker disabled={Boolean(active.archived||historyLoading)} onChange={chooseAttachment} onError={E}/>}<textarea aria-label="Mensagem" rows={1} placeholder={active.archived ? "Conversa arquivada" : "Escreva uma mensagem"} disabled={active.archived || historyLoading || busy} value={text} onChange={event=>T(event.target.value)} onKeyDown={event=>{
  if(event.key==='Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !window.matchMedia('(pointer: coarse)').matches) {
    event.preventDefault();
    void send();
  }
}} maxLength={4000}/>{busy?<button type="button" onClick={()=>abort.current?.abort()}>Parar</button>:<button className="send" disabled={(!text.trim()&&!attachment)||Boolean(attachment&&!imageConsent)||historyLoading||active.archived} aria-label="Enviar"><Send2 size={24} color="currentColor" variant="Linear"/></button>}</form></>:<div className="workspace-start">
  <span className="brand-mark" aria-hidden="true">c</span>
  <h2>Com quem vamos conversar?</h2>
  <p>Retome uma conversa ou comece uma nova.</p>
  <div className="workspace-start-actions">
    <button className="primary" onClick={()=>{S(0);O(true);}}>Criar personagem</button>
    <button className="button-secondary" onClick={()=>{setGroupError('');setNewGroup(true);}}>Criar grupo</button>
  </div>
</div>}{error&&<p className="error" role="alert">{error}</p>}</section>
<Dialog.Root open={newGroup} onOpenChange={open=>{if(!groupBusy)setNewGroup(open);}}>
  <Dialog.Portal><Dialog.Overlay className="overlay"/>
    <Dialog.Content className="dialog dialog-compact">
      <Dialog.Title>Novo grupo</Dialog.Title><Dialog.Description>Dê um nome ao grupo. Você pode convidar pessoas depois de criar.</Dialog.Description>
      <form onSubmit={event=>{event.preventDefault();void groupAction('create');}}>
        <label>Nome do grupo<input value={groupName} onChange={event=>setGroupName(event.target.value)} required minLength={2} maxLength={70}/></label>
        {groupError && <p className="error" role="alert">{groupError}</p>}
        <div className="actions"><Dialog.Close asChild><button type="button" disabled={groupBusy}>Cancelar</button></Dialog.Close><button className="primary" disabled={groupBusy || groupName.trim().length < 2}>{groupBusy ? 'Criando…' : 'Criar grupo'}</button></div>
      </form>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root><Dialog.Root open={Boolean(mutation)} onOpenChange={value=>{if(!value&&!mutationBusy)Mutation(null)}}><Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="dialog"><Dialog.Title>{mutation?.remove?'Excluir mensagem':'Editar mensagem'}</Dialog.Title><Dialog.Description>{mutation?.remove?'A mensagem e suas citações serão removidas do histórico. Memórias salvas separadamente não serão excluídas.':'A edição não altera respostas já geradas nem memórias existentes.'}</Dialog.Description>{mutation?.remove?<blockquote className="reply-quote">{mutation.message.content.slice(0,400)}</blockquote>:<label>Mensagem<textarea value={editDraft} maxLength={4000} onChange={e=>EditDraft(e.target.value)}/></label>}{error&&<p className="error" role="alert">{error}</p>}<div className="actions"><button disabled={mutationBusy} onClick={()=>Mutation(null)}>Cancelar</button><button className="primary" disabled={mutationBusy||(!mutation?.remove&&!editDraft.trim())} onClick={()=>void saveMutation()}>{mutationBusy?'Salvando…':mutation?.remove?'Excluir':'Salvar'}</button></div></Dialog.Content></Dialog.Portal></Dialog.Root><Dialog.Root open={open} onOpenChange={O}><Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="dialog"><Dialog.Title>Nova personagem</Dialog.Title><Dialog.Description>Etapa {step+1} de 2 · {step===0?'Identidade':'Personalidade'}</Dialog.Description><form onSubmit={async e=>{e.preventDefault();if(step===0){S(1);return;}B(true);try{const r=await fetch('/api/companions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)});if(!r.ok)throw Error('Não foi possível criar a personagem');const c=await r.json();await refresh();await choose(c);O(false);D({name:'',age:22,description:'',traits:'',style:'',interests:''});}catch(e){E(String(e));}finally{B(false);}}}>{step===0?<><div className="character-basics"><label>Nome<input required minLength={2} maxLength={60} value={draft.name} onChange={e=>D({...draft,name:e.target.value})}/></label><label>Idade fictícia<input required type="number" min={18} max={120} value={draft.age} onChange={e=>D({...draft,age:Number(e.target.value)})}/></label></div><label>Descrição<textarea required minLength={3} maxLength={1500} value={draft.description} onChange={e=>D({...draft,description:e.target.value})}/></label><details className="character-generator"><summary>Preencher com IA</summary><div><label>Descreva a personagem para gerar com IA<textarea value={idea} maxLength={2000} onChange={e=>I(e.target.value)}/></label><button className="button-secondary" type="button" disabled={generating||idea.trim().length<10} onClick={()=>void generate()}>{generating?'Gerando…':'Gerar perfil com IA'}</button></div></details></>:<>{(['traits','style','interests'] as const).map((k,i)=><label key={k}>{['Traços','Estilo de comunicação','Interesses'][i]}<textarea maxLength={500} value={draft[k]} onChange={e=>D({...draft,[k]:e.target.value})}/></label>)}</>}<div className="actions"><button type="button" onClick={()=>step?S(0):O(false)}>{step?'Voltar':'Cancelar'}</button><button className="primary" disabled={busy||generating}>{step?'Criar':'Continuar'}</button></div>{error&&<p role="alert">{error}</p>}</form></Dialog.Content></Dialog.Portal></Dialog.Root></main>}
