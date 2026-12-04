'use client';

import { useEffect, useRef, useState } from 'react';

type Reminder = { id: string; text: string; due_at: string; delivered_at: string | null; annual?: { timezone: string }; last_delivered_at?: string };
const format = (date: string) => new Date(date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function Reminders({ companionId }: { companionId: string }) {
  const [expanded, setExpanded] = useState(false);
  const [items, setItems] = useState<Reminder[]>([]);
  const [text, setText] = useState('');
  const [localTime, setLocalTime] = useState('');
  const [annual, setAnnual] = useState(false);
  const [deliveryConfigured, setDeliveryConfigured] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const submission = useRef<string | null>(null);
  const url = '/api/chat/' + companionId + '/reminders';

  useEffect(() => {
    if (!expanded) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw Error('Não foi possível carregar os lembretes.');
      const data = await response.json();
      if (!controller.signal.aborted) { setItems(data.reminders); setDeliveryConfigured(data.deliveryConfigured); }
    }).catch(reason => { if (!controller.signal.aborted) setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [url, expanded]);

  async function add() {
    const due = new Date(localTime);
    if (!Number.isFinite(+due) || +due <= Date.now()) { setError('Escolha um horário futuro.'); return; }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      submission.current ??= crypto.randomUUID();
      const response = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: submission.current, text, dueAt: due.toISOString(),
          ...(annual ? { annual: { local: localTime, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } } : {}),
        }),
      });
      if (!response.ok) throw Error((await response.text()) || 'Não foi possível agendar o lembrete.');
      const reminder: Reminder = await response.json();
      setItems(rows => [...rows.filter(row => row.id !== reminder.id), reminder]);
      setText('');
      setLocalTime('');
      setAnnual(false);
      submission.current = null;
      setMessage('Lembrete agendado.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível agendar o lembrete.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(url + '?reminder=' + encodeURIComponent(id), { method: 'DELETE' });
      if (!response.ok) throw Error('Não foi possível remover o lembrete.');
      setItems(rows => rows.filter(row => row.id !== id));
      setMessage('Lembrete removido.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível remover o lembrete.');
    } finally {
      setBusy(false);
    }
  }

  const pending = items.filter(row => !row.delivered_at).sort((a, b) => a.due_at.localeCompare(b.due_at));
  const delivered = items.filter(row => row.delivered_at);
  return (
    <details className="chat-summary" onToggle={event => {
      const open = event.currentTarget.open;
      setError('');
      setLoading(open);
      setExpanded(open);
    }}>
      <summary>Lembretes</summary>
      <p>O aviso aparece na central de notificações. A data e a hora seguem o fuso do seu dispositivo.</p>
      {!deliveryConfigured && <p>A entrega aguarda a configuração da rotina do servidor.</p>}
      <form onSubmit={event => { event.preventDefault(); void add(); }}>
        <label>Texto do lembrete
          <input required maxLength={240} disabled={busy} value={text} onChange={event => {
            submission.current = null;
            setText(event.target.value);
          }} />
        </label>
        <label>Data e hora do lembrete
          <input type="datetime-local" required disabled={busy} value={localTime} onChange={event => {
            submission.current = null;
            setLocalTime(event.target.value);
          }} />
        </label>
        <label className="check">
          <input type="checkbox" disabled={busy} checked={annual} onChange={event => {
            submission.current = null;
            setAnnual(event.target.checked);
          }} />
          Repetir a cada ano
        </label>
        <button className="primary" disabled={loading || busy || !text.trim() || !localTime}>Agendar lembrete</button>
      </form>
      {loading && <p role="status">Carregando lembretes…</p>}
      {!loading && !items.length && <p>Nenhum lembrete registrado.</p>}
      {[...pending, ...delivered].map(row => (
        <article className="notification-row" key={row.id}>
          <strong>{row.text}</strong>
          <small>{format(row.due_at)} · {row.annual ? 'Anual · ' + row.annual.timezone : row.delivered_at ? 'Enviado' : 'Agendado'}</small>
          <button type="button" disabled={busy || loading} onClick={() => void remove(row.id)}>
            {row.delivered_at ? 'Remover lembrete' : 'Cancelar lembrete'}
          </button>
        </article>
      ))}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
