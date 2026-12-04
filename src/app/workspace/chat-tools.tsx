"use client";

import { Reminders } from './reminders';
import { useState } from 'react';
import { Setting2 } from 'iconsax-react';
import * as Dialog from '@radix-ui/react-dialog';
import { defaultRoutine, type Routine } from '@/engines/behavior/routine';
import { defaultCheckIn, checkInIntervals, type CheckIn } from '@/engines/behavior/check-in';
import { narrativeEventIds, narrativeEvents, type NarrativeEventId } from '@/engines/behavior/events';
import type { Narrative } from '@/engines/behavior/narrative';

type Props = {
  id: string;
  pinned?: boolean;
  archived?: boolean;
  routine?: Routine;
  narrative?: Narrative;
  narrativeEvent?: NarrativeEventId | null;
  consecutiveReplies?: boolean;
  checkIn?: CheckIn;
  generating: boolean;
  onSaved: () => void;
  onReset: () => void;
};

export function ChatTools({ id, pinned, archived, routine, narrative, narrativeEvent, consecutiveReplies, checkIn, generating, onSaved, onReset }: Props) {
  const sections = [
    { id: 'start', title: 'Iniciativa' }, { id: 'replies', title: 'Respostas' },
    { id: 'scene', title: 'Cena e rotina' }, { id: 'history', title: 'Histórico' },
  ] as const;
  const [section, setSection] = useState<(typeof sections)[number]['id']>('start');
  const [draft, setDraft] = useState(routine ?? defaultRoutine);
  const [scene, setScene] = useState(narrative ?? { setting: '', situation: '' });
  const [eventId, setEventId] = useState<NarrativeEventId | null>(narrativeEvent ?? null);
  const [consecutive, setConsecutive] = useState(consecutiveReplies === true);
  const [schedule, setSchedule] = useState(checkIn ?? defaultCheckIn);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const base = `/api/chat/${id}`;

  async function update(request: Promise<Response>, onSuccess: () => void, message: string) {
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      const response = await request;
      if (!response.ok) throw new Error((await response.text()) || 'Não foi possível atualizar a conversa.');
      onSuccess();
      setFeedback(message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha ao atualizar a conversa.');
    } finally {
      setBusy(false);
    }
  }

  function save(value: object, message: string) {
    return update(fetch(base + '/preferences', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    }), onSaved, message);
  }

  function reset() {
    return update(fetch(base + '/history', { method: 'DELETE' }), () => {
      onReset();
      setConfirmReset(false);
    }, 'Histórico apagado.');
  }

  return (
    <Dialog.Root onOpenChange={open => {
      if (!open) return;
      setSection('start');
      setDraft(routine ?? defaultRoutine);
      setScene(narrative ?? { setting: '', situation: '' });
      setEventId(narrativeEvent ?? null);
      setConsecutive(consecutiveReplies === true);
      setSchedule(checkIn ?? defaultCheckIn);
      setConfirmReset(false);
      setFeedback('');
      setError('');
    }}>
      <Dialog.Trigger asChild><button aria-label="Preferências da conversa" title="Preferências da conversa"><Setting2 size={21} color="currentColor"/></button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog dialog-preferences"
          onEscapeKeyDown={event => { if (busy) event.preventDefault(); }}
          onPointerDownOutside={event => { if (busy) event.preventDefault(); }}>
          <div className="dialog-heading">
            <div><Dialog.Title>Preferências da conversa</Dialog.Title><Dialog.Description>Escolha como a personagem conversa com você.</Dialog.Description></div>
            <Dialog.Close asChild><button type="button" className="dialog-close" aria-label="Fechar" disabled={busy}>×</button></Dialog.Close>
          </div>
          <div className="panel-switcher" aria-label="Seções da conversa">{sections.map(item =>
            <button type="button" key={item.id} aria-pressed={section === item.id} onClick={() => { setSection(item.id); setFeedback(''); setError(''); }}>{item.title}</button>
          )}</div>
          {section === 'history' && <>
          <div className="actions">
            <button disabled={busy} onClick={() => void save({ pinned: !pinned }, pinned ? 'Conversa desafixada.' : 'Conversa fixada.')}>
              {pinned ? 'Desafixar' : 'Fixar conversa'}
            </button>
            <button disabled={busy || generating} onClick={() => void save({ archived: !archived }, archived ? 'Conversa desarquivada.' : 'Conversa arquivada.')}>
              {archived ? 'Desarquivar' : 'Arquivar conversa'}
            </button>
          </div>
          </>}
          {section === 'scene' && (
          <form onSubmit={event => { event.preventDefault(); void save({ narrative: scene, routine: draft }, 'Contexto salvo.'); }}>
            <fieldset disabled={busy}>
              <legend>Cena fictícia</legend>
              <label>Cenário<input maxLength={300} value={scene.setting} onChange={event => setScene({ ...scene, setting: event.target.value })} /></label>
              <label>Situação atual<textarea maxLength={600} value={scene.situation} onChange={event => setScene({ ...scene, situation: event.target.value })} /></label>
            </fieldset>
            <fieldset disabled={busy}>
              <legend>Rotina fictícia</legend>
              <label className="check"><input type="checkbox" checked={draft.enabled} onChange={event => setDraft({ ...draft, enabled: event.target.checked })} />Ativar rotina simulada</label>
              <label>Fuso horário<input required maxLength={80} value={draft.timezone} onChange={event => setDraft({ ...draft, timezone: event.target.value })} /></label>
              {(['morning', 'afternoon', 'evening'] as const).map((period, index) => (
                <label key={period}>{['Manhã', 'Tarde', 'Noite e madrugada'][index]}
                  <textarea maxLength={300} value={draft[period]} onChange={event => setDraft({ ...draft, [period]: event.target.value })} />
                </label>
              ))}
            </fieldset>
            <button className="primary" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar contexto'}</button>
          </form>
          )}
          {section === 'start' && (
          <form onSubmit={event => {
            event.preventDefault();
            void save({ checkIn: schedule }, 'Mensagens programadas atualizadas.');
          }}>
            <fieldset disabled={busy}>
              <legend>Iniciar conversas</legend>
              <label className="check">
                <input type="checkbox" checked={schedule.enabled} onChange={event => setSchedule({ ...schedule, enabled: event.target.checked })} />
                Deixar a personagem puxar assunto
              </label>
              {schedule.enabled && <>
                <small>Se o chat estiver vazio, ela pode mandar a primeira mensagem. Depois, só volta a chamar após o tempo escolhido sem conversar e espera sua resposta.</small>
                <label>Tempo sem conversar
                  <select value={schedule.intervalHours} onChange={event => setSchedule({
                    ...schedule, intervalHours: Number(event.target.value) as CheckIn['intervalHours'],
                  })}>
                    {checkInIntervals.map(hours => <option key={hours} value={hours}>{hours < 24 ? hours + ' horas' : hours === 24 ? '1 dia' : hours / 24 + ' dias'}</option>)}
                  </select>
                </label>
                <label>Fuso das mensagens<input required maxLength={80} value={schedule.timezone} onChange={event => setSchedule({ ...schedule, timezone: event.target.value })} /></label>
                <div className="check-in-hours">
                  {(['quietStart', 'quietEnd'] as const).map((field, index) => <label key={field}>
                    {index === 0 ? 'Silêncio a partir de' : 'Silêncio até'}
                    <select value={schedule[field]} onChange={event => setSchedule({ ...schedule, [field]: Number(event.target.value) })}>
                      {Array.from({ length: 24 }, (_, hour) => <option value={hour} key={hour}>{String(hour).padStart(2, '0')}:00</option>)}
                    </select>
                  </label>)}
                </div>
              </>}
            </fieldset>
            <button className="primary" disabled={busy || (schedule.enabled && schedule.quietStart === schedule.quietEnd)}>Salvar iniciativa</button>
          </form>
          )}
          {section === 'replies' && (
          <form onSubmit={event => {
            event.preventDefault();
            void save({ narrativeEvent: eventId, consecutiveReplies: consecutive }, 'Preferências de resposta salvas.');
          }}>
            <fieldset disabled={busy}>
              <legend>Estilo da conversa</legend>
              <label>Evento narrativo opcional
                <select value={eventId ?? ''} onChange={event => setEventId((event.target.value || null) as NarrativeEventId | null)}>
                  <option value="">Nenhum evento</option>
                  {narrativeEventIds.map(value => <option key={value} value={value}>{narrativeEvents[value].title}</option>)}
                </select>
              </label>
              {eventId && <small>{narrativeEvents[eventId].situation}</small>}
              <label className="check">
                <input type="checkbox" checked={consecutive} onChange={event => setConsecutive(event.target.checked)} />
                Mostrar respostas em balões consecutivos
              </label>
            </fieldset>
            <button className="primary" disabled={busy}>Salvar estilo da conversa</button>
          </form>
          )}
          {section === 'history' && <>
          <Reminders companionId={id} />
          {confirmReset ? (
            <div>
              <p>Apagar todas as mensagens desta conversa? A personagem e as memórias salvas serão mantidas.</p>
              <div className="actions">
                <button disabled={busy} onClick={() => setConfirmReset(false)}>Cancelar</button>
                <button disabled={busy || generating} onClick={() => void reset()}>Apagar mensagens</button>
              </div>
            </div>
          ) : <button disabled={busy || generating} onClick={() => setConfirmReset(true)}>Reiniciar conversa</button>}
          </>}
          {feedback && <p role="status">{feedback}</p>}
          {error && <p role="alert">{error}</p>}

        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
