'use client';

import { useEffect, useState } from 'react';

type Order = {
  id: string;
  plan_id: string;
  price_cents: number;
  provider_id: string;
  status: 'paid' | 'refunded';
  refund?: { reference: string; recorded_at: string };
};
const money = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function RefundPanel({ onRecorded }: { onRecorded: () => void }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [mode, setMode] = useState('');
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [receipt, setReceipt] = useState('');
  const [amount, setAmount] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function load(id = '') {
    const response = await fetch('/api/admin/refunds' + (id ? '?order=' + encodeURIComponent(id) : ''));
    if (!response.ok) throw Error((await response.text()) || 'Não foi possível carregar os pagamentos.');
    const data = await response.json();
    setMode(data.enabled ? data.sandbox ? 'Sandbox' : 'Produção' : 'Desativado');
    setOrders(data.orders);
  }

  useEffect(() => { load().catch(reason => setError(reason.message)); }, []);

  async function lookup() {
    setBusy(true);
    setError('');
    setStatus('');
    setSelected(null);
    try { await load(filter.trim()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Falha na consulta.'); }
    finally { setBusy(false); }
  }

  async function register() {
    if (!selected || !confirmed) return;
    const match = /^(\d{1,12})(?:[,.](\d{1,2}))?$/.exec(amount.trim());
    if (!match) { setError('Informe o valor em reais, com até duas casas decimais.'); return; }
    const amountCents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
    if (amountCents !== selected.price_cents) { setError('Informe o valor integral do pedido.'); return; }
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const response = await fetch('/api/admin/refunds', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: selected.id, reference: receipt, amountCents, externallyConfirmed: true }),
      });
      if (!response.ok) throw Error((await response.text()) || 'Falha no registro.');
      const recordedId = selected.id;
      setSelected(null);
      setOrders(rows => rows.map(order => order.id === recordedId ? { ...order, status: 'refunded' } : order));
      setStatus('Estorno registrado.');
      onRecorded();
      await load(filter.trim()).catch(() => setError('Não foi possível atualizar a lista.'));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha no registro.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="refunds">
      <h2>Estornos</h2>
      <p>Registre aqui um reembolso integral já confirmado no provedor. O registro encerra os benefícios vinculados ao pedido.</p>
      {mode && <small>Ambiente financeiro · {mode}</small>}
      {mode && mode !== 'Desativado' && <>
        <form onSubmit={event => { event.preventDefault(); void lookup(); }}>
          <label>ID do pedido<input value={filter} maxLength={36} disabled={busy} onChange={event => setFilter(event.target.value)} /></label>
          <button disabled={busy}>Consultar pedidos</button>
        </form>
        {orders.map(order => (
          <article key={order.id}>
            <strong>{order.plan_id} · {money(order.price_cents)}</strong>
            <small>Pedido {order.id}</small>
            <small>Pagamento {order.provider_id}</small>
            {order.status === 'refunded'
              ? <p>Estornado{order.refund ? ' · ' + order.refund.reference : ''}</p>
              : <button disabled={busy} onClick={() => {
                setSelected(order); setReceipt(''); setAmount(''); setConfirmed(false); setStatus(''); setError('');
              }}>Registrar estorno</button>}
          </article>
        ))}
        {!orders.length && <p>Nenhum pedido correspondente.</p>}
        {selected && <form onSubmit={event => { event.preventDefault(); void register(); }}>
          <h3>{selected.plan_id} · {money(selected.price_cents)}</h3>
          <small>Pagamento {selected.provider_id}</small>
          <label>Referência do reembolso<input value={receipt} required minLength={6} maxLength={128} disabled={busy} onChange={event => setReceipt(event.target.value)} /></label>
          <label>Valor reembolsado em reais<input inputMode="decimal" required value={amount} maxLength={16} disabled={busy} onChange={event => setAmount(event.target.value)} /></label>
          <label className="check">
            <input type="checkbox" required checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)} />
            Conferi o pagamento e o reembolso integral no provedor.
          </label>
          <div className="actions">
            <button type="button" disabled={busy} onClick={() => setSelected(null)}>Cancelar</button>
            <button className="primary" disabled={busy || !confirmed || !receipt.trim() || !amount.trim()}>{busy ? 'Registrando…' : 'Confirmar registro'}</button>
          </div>
        </form>}
      </>}
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
