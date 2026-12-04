'use client';

import { useEffect, useState } from 'react';

type Summary = { text: string; createdAt: string };

export function ChatSummary({ companionId }: { companionId: string }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const url = '/api/chat/' + companionId + '/summary';

  useEffect(() => {
    if (!opened) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Não foi possível carregar o resumo.');
      setSummary((await response.json()).summary);
    }).catch(reason => { if (!controller.signal.aborted) setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [opened, url]);

  async function act(method: 'POST' | 'DELETE') {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(url, { method });
      if (!response.ok) throw new Error((await response.text()) || 'O resumo está indisponível.');
      setSummary(method === 'DELETE' ? null : (await response.json()).summary);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'O resumo está indisponível.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="chat-summary" onToggle={event => { const open = event.currentTarget.open; setLoading(open); setOpened(open); }}>
      <summary>Resumo da conversa</summary>
      <p>Ao gerar um resumo, o trecho recente do histórico é enviado à Kafox e usa sua franquia. O resumo fica disponível como contexto das próximas mensagens.</p>
      {summary && <>
        <small>Gerado em {new Date(summary.createdAt).toLocaleString('pt-BR')}</small>
        <blockquote>{summary.text}</blockquote>
      </>}
      <div className="actions">
        <button type="button" disabled={busy || loading} onClick={() => void act('POST')}>{busy || loading ? 'Aguarde…' : summary ? 'Atualizar resumo' : 'Gerar resumo'}</button>
        {summary && <button type="button" disabled={busy || loading} onClick={() => void act('DELETE')}>Apagar resumo</button>}
      </div>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
