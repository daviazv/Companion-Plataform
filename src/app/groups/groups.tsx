'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, Send2, Setting2 } from 'iconsax-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export type GroupItem = { id: string; name: string; invitation: boolean; count?: number; updated: string };
type Person = { id: string; name: string; username: string };
type Group = { name: string; owner: string; self: string; members: Person[]; invited: Person[] };
type Message = { sequence: number; sender: string; name: string; content: string; created_at: string };
type Page = { group: Group; messages: Message[]; more: boolean };

export async function groupRequest<T>(path: string, action?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/groups' + path, {
    cache: 'no-store', signal, ...(action && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action),
    }),
  });
  if (!response.ok) {
    const responseType = response.headers.get('content-type') ?? '';
    const message = responseType.startsWith('application/json') ? (await response.json()).error : undefined;
    throw new Error(message || (response.status === 429 ? 'Muitas tentativas. Aguarde um pouco.' : 'Não foi possível concluir a ação.'));
  }
  return response.json();
}

export function GroupChat({ id, name, onBack, onLeave }: { id: string; name: string; onBack: () => void; onLeave: () => void }) {
  const [group, setGroup] = useState<Group | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState('');
  const [invite, setInvite] = useState('');
  const [sending, setSending] = useState(false);
  const [managing, setManaging] = useState(false);
  const [settings, setSettings] = useState(false);
  const [more, setMore] = useState(false);
  const [older, setOlder] = useState(false);
  const last = useRef<number | null>(null);
  const follow = useRef(true);
  const refreshBusy = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const beforeHeight = useRef<number | null>(null);
  const retry = useRef<{ content: string; requestId: string } | null>(null);
  const path = '/' + id;

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (refreshBusy.current) return;
    refreshBusy.current = true;
    try {
      const cursor = last.current;
      const page = await groupRequest<Page>(path + (cursor === null ? '' : '?after=' + cursor), undefined, signal);
      setGroup(page.group);
      if (cursor === null) setMore(page.more);
      if (page.messages.length) last.current = page.messages.at(-1)!.sequence;
      else if (cursor === null) last.current = 0;
      setMessages(current => [...current, ...page.messages.filter(row => !current.some(item => item.sequence === row.sequence))]);
    } finally { refreshBusy.current = false; }
  }, [path]);

  useEffect(() => {
    const controller = new AbortController();
    const update = () => { if (!document.hidden) void refresh(controller.signal).catch(error => {
      if (!controller.signal.aborted) {
        if (error.message === 'Grupo indisponível.') { setGroup(null); setMessages([]); }
        setError(error.message);
      }
    }); };
    update();
    const timer = setInterval(update, 4000);
    window.addEventListener('focus', update);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener('focus', update); };
  }, [refresh]);
  useLayoutEffect(() => {
    if (!box.current) return;
    if (beforeHeight.current !== null) {
      box.current.scrollTop += box.current.scrollHeight - beforeHeight.current;
      beforeHeight.current = null;
    } else if (follow.current) box.current.scrollTop = box.current.scrollHeight;
  }, [messages]);

  async function loadOlder() {
    if (older || !messages.length) return;
    setOlder(true);
    setError('');
    try {
      const page = await groupRequest<Page>(path + '?before=' + messages[0].sequence);
      beforeHeight.current = box.current?.scrollHeight ?? null;
      setMessages(current => [...page.messages, ...current]);
      setMore(page.more);
    } catch (error) { setError((error as Error).message); }
    finally { setOlder(false); }
  }

  async function send() {
    const content = draft.trim();
    if (!content || sending) return;
    const payload = retry.current?.content === content ? retry.current : { content, requestId: crypto.randomUUID() };
    retry.current = payload;
    setSending(true);
    setError('');
    try {
      await groupRequest(path, { action: 'message', ...payload });
      retry.current = null;
      setDraft(current => current.trim() === content ? '' : current);
      follow.current = true;
      await refresh();
    } catch (error) { setError((error as Error).message); }
    finally { setSending(false); }
  }

  async function manage(action: string, extra?: object) {
    if (managing) return;
    setManaging(true);
    setError('');
    setNotice('');
    try {
      await groupRequest(path, { action, ...extra });
      if (action === 'leave') { onLeave(); return; }
      if (action === 'invite') { setInvite(''); setNotice('Convite enviado.'); }
      await refresh();
    } catch (error) { setError((error as Error).message); }
    finally { setManaging(false); }
  }

  const owner = group?.self === group?.owner;
  return <section className="group-chat" aria-label={name}>
    <header>
      <button className="groups-back" onClick={onBack} aria-label="Voltar aos grupos"><ArrowLeft size={21} color="currentColor"/></button>
      <div><h2>{group?.name ?? name}</h2>{group && <small>{group.members.length} {group.members.length === 1 ? 'participante' : 'participantes'}</small>}</div>
      {group && <button className="group-settings-toggle" aria-label="Participantes e convites" title="Participantes e convites" aria-expanded={settings} onClick={() => setSettings(!settings)}><Setting2 size={22} color="currentColor"/></button>}
    </header>
    {error && !settings && <p className="error group-alert" role="alert">{error}</p>}
    {group && <Dialog.Root open={settings} onOpenChange={open=>{if(!managing)setSettings(open);}}>
      <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="dialog group-settings-dialog">
      <div className="dialog-heading"><div><Dialog.Title>Participantes</Dialog.Title><Dialog.Description>{group.name}</Dialog.Description></div>
      <Dialog.Close asChild><button type="button" className="dialog-close" aria-label="Fechar">×</button></Dialog.Close></div>
      {error && <p className="error" role="alert">{error}</p>}
      {owner && <form className="group-invite" onSubmit={e => { e.preventDefault(); void manage('invite', { username: invite }); }}>
        <input aria-label="Nome de usuário" placeholder="@nome de usuário" value={invite} maxLength={31} onChange={e => setInvite(e.target.value)} required/>
        <button className="primary" disabled={managing}>Convidar</button>
      </form>}
      {notice && <p role="status">{notice}</p>}
      <ul>{group.members.map(person => <li key={person.id}>
        <span>{person.name}{person.username && <small> · @{person.username}</small>}{person.id === group.owner && <small> · Proprietário</small>}</span>
        {owner && person.id !== group.self && <span className="group-actions">
          <button disabled={managing} onClick={() => { if (window.confirm(`Transferir a propriedade do grupo para ${person.name}?`)) void manage('transfer', { member: person.id }); }}>Transferir</button>
          <button disabled={managing} onClick={() => void manage('remove', { member: person.id })}>Remover</button>
        </span>}
      </li>)}</ul>
      {group.invited.length > 0 && <><h3>Convites pendentes</h3><ul>{group.invited.map(person => <li key={person.id}>
        <span>{person.name}{person.username && <small> · @{person.username}</small>}</span>
        <button disabled={managing} onClick={() => void manage('revoke', { member: person.id })}>Cancelar convite</button>
      </li>)}</ul></>}
      {!owner && <button disabled={managing} onClick={() => { if (window.confirm('Sair deste grupo?')) void manage('leave'); }}>Sair do grupo</button>}
    </Dialog.Content></Dialog.Portal></Dialog.Root>}
    <div className="group-messages" ref={box} onScroll={e => {
      const element = e.currentTarget;
      follow.current = element.scrollHeight - element.clientHeight - element.scrollTop < 90;
    }}>
      {more && <button className="group-older" disabled={older} onClick={() => void loadOlder()}>{older ? 'Carregando…' : 'Mensagens anteriores'}</button>}
      {!group && !error && <p className="muted">Abrindo grupo…</p>}
      {group && messages.length === 0 && <p className="muted">Nenhuma mensagem ainda. Pode mandar a primeira.</p>}
      {messages.map(row => <article key={row.sequence} className={'group-message' + (row.sender === group?.self ? ' own' : '')}>
        {row.sender !== group?.self && <strong>{row.name}</strong>}
        <p>{row.content}</p>
        <time dateTime={row.created_at} title={new Date(row.created_at).toLocaleString('pt-BR')}>{new Date(row.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time>
      </article>)}
    </div>
    {group && <form className="group-composer" onSubmit={e => { e.preventDefault(); void send(); }}>
      <input aria-label="Mensagem" placeholder="Escreva no grupo" value={draft} onChange={e => setDraft(e.target.value)} maxLength={4000}/>
      <button className="primary" disabled={sending || !draft.trim()} aria-label="Enviar"><Send2 size={21} color="currentColor"/></button>
    </form>}
  </section>;
}
