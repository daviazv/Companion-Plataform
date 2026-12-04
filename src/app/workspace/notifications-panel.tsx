'use client';

import { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Notification } from 'iconsax-react';
import Link from 'next/link';

type Common = { id: string; name: string; read: boolean; created_at: string };
type Item = Common & (
  { kind: 'favorite' | 'review' | 'use'; publication: string } |
  { kind: 'reminder'; companion_id: string; text: string; due_at: string } |
  { kind: 'check-in'; companion_id: string }
);
const activity = { favorite: 'Uma pessoa favoritou', review: 'Uma pessoa avaliou', use: 'Uma pessoa utilizou' };

export function NotificationsPanel({ onConversation }: { onConversation: (id: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');

  async function load() {
    try {
      const response = await fetch('/api/notifications');
      if (!response.ok) throw Error();
      const data = await response.json();
      setItems(data.items);
      setUnread(data.unread);
      setError('');
    } catch {
      setError('Não foi possível carregar notificações.');
    }
  }

  useEffect(() => {
    void load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);

  async function read(id?: string) {
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(id ? { id } : { all: true }),
      });
      if (!response.ok) throw Error();
      await load();
    } catch {
      setError('Não foi possível atualizar notificações.');
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={value => { setOpen(value); if (value) void load(); }}>
      <Dialog.Trigger asChild>
        <button className="notification-trigger" aria-label={`Notificações (${unread} não lidas)`}>
          <Notification size={24} color="currentColor" variant="Linear" />
          {unread > 0 && <span>{unread > 99 ? '99+' : unread}</span>}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog">
          <Dialog.Title>Notificações</Dialog.Title>
          <Dialog.Description>Atividades das suas personalidades e lembretes.</Dialog.Description>
          <button disabled={!unread} onClick={() => void read()}>Marcar todas como lidas</button>
          {error && <p role="alert">{error}</p>}
          {!items.length && !error && <p>Nenhuma notificação.</p>}
          {items.map(item => (
            <article className={'notification-row ' + (!item.read ? 'unread' : '')} key={item.id}>
              {(item.kind === 'reminder' || item.kind === 'check-in') ? <>
                <strong>{item.kind === 'reminder' ? item.text : item.name + ' puxou assunto'}</strong>
                <small>{item.kind === 'reminder' ? 'Lembrete' : 'Nova mensagem'} · {item.name}</small>
                <button onClick={() => {
                  if (!onConversation(item.companion_id)) {
                    setError('A conversa está indisponível no momento.');
                    return;
                  }
                  setOpen(false);
                  if (!item.read) void read(item.id);
                }}>Abrir conversa</button>
              </> : <Link href={'/explore/' + item.publication}>{activity[item.kind]} {item.name}</Link>}
              <small>{new Date(item.kind === 'reminder' ? item.due_at : item.created_at).toLocaleString('pt-BR')}</small>
              {!item.read && <button onClick={() => void read(item.id)}>Marcar como lida</button>}
            </article>
          ))}
          <Dialog.Close asChild><button>Fechar</button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
