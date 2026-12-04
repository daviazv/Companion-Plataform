'use client';

import { useEffect, useState } from 'react';

type Finance = { sandbox: boolean; product: string; paid: number; refunds: number; paidOrders: number; refundOrders: number };
type Model = {
  name: string; requests: number; failed: number; tokens: number; usageSamples: number;
  averageDurationMs: number | null; estimatedCostMicro: number; costSamples: number;
};
type Metrics = {
  days: number;
  since: string;
  current: { signedInUsers: number; subscribers: number; pendingPayments: number };
  finance: Finance[];
  models: Model[];
};
const number = new Intl.NumberFormat('pt-BR');
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const cost = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 6 });
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });

export function MetricsPanel() {
  const [days, setDays] = useState(30);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<Metrics | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/metrics?days=' + days, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error((await response.text()) || 'Não foi possível consultar os indicadores.');
        const metrics = await response.json();
        if (!controller.signal.aborted) setData(metrics);
      })
      .catch(reason => { if (!controller.signal.aborted) setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [days, refresh]);

  function reload(value: number) {
    setDays(value);
    setBusy(true);
    setError('');
    setData(null);
    setRefresh(count => count + 1);
  }

  return (
    <section id="metrics">
      <div className="metrics-header">
        <h2>Indicadores</h2>
        <label>Período<select value={days} onChange={event => reload(Number(event.target.value))}>
          {[7, 30, 90].map(value => <option key={value} value={value}>{value} dias</option>)}
        </select></label>
        <button disabled={busy} onClick={() => reload(days)}>Atualizar indicadores</button>
      </div>
      {busy && <p role="status">Consultando indicadores…</p>}
      {error && <p role="alert">{error}</p>}
      {data && <>
        <dl className="metrics-current">
          <div><dt>Contas com sessão válida</dt><dd>{number.format(data.current.signedInUsers)}</dd></div>
          <div><dt>Contas com assinatura ativa</dt><dd>{number.format(data.current.subscribers)}</dd></div>
          <div><dt>Pagamentos pendentes</dt><dd>{number.format(data.current.pendingPayments)}</dd></div>
        </dl>
        <h3>Pagamentos e estornos</h3>
        <small>Período desde {new Date(data.since).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} (UTC)</small>
        <p>Valores brutos. O saldo da tabela desconta os estornos registrados no período, antes de taxas.</p>
        {data.finance.length ? <div className="metrics-table" tabIndex={0} role="region" aria-label="Pagamentos por produto">
          <table>
            <thead><tr><th scope="col">Produto</th><th scope="col">Ambiente</th><th scope="col">Pagamentos</th><th scope="col">Estornos</th><th scope="col">Saldo</th></tr></thead>
            <tbody>{data.finance.map(row => <tr key={JSON.stringify([row.sandbox, row.product])}>
              <th scope="row">{row.product}</th><td>{row.sandbox ? 'Sandbox' : 'Produção'}</td>
              <td>{money.format(row.paid / 100)} <small>{row.paidOrders} pedidos</small></td>
              <td>{money.format(row.refunds / 100)} <small>{row.refundOrders} pedidos</small></td>
              <td>{money.format((row.paid - row.refunds) / 100)}</td>
            </tr>)}</tbody>
          </table>
        </div> : <p>Nenhum pagamento ou estorno no período.</p>}
        <h3>Uso de IA por modelo</h3>
        <p>Custos estimados pela maior tarifa da reserva. Os totais incluem as requisições com medição disponível.</p>
        {data.models.length ? <div className="metrics-table" tabIndex={0} role="region" aria-label="Uso de IA por modelo">
          <table>
            <thead><tr><th scope="col">Modelo</th><th scope="col">Requisições</th><th scope="col">Falhas</th><th scope="col">Tokens</th><th scope="col">Latência média</th><th scope="col">Custo estimado</th></tr></thead>
            <tbody>{data.models.map(row => <tr key={row.name}>
              <th scope="row">{row.name}</th><td>{number.format(row.requests)}</td><td>{percent.format(row.failed / row.requests)}</td>
              <td>{row.usageSamples ? number.format(row.tokens) : '—'}{row.usageSamples < row.requests && <small>{row.usageSamples}/{row.requests} medidas</small>}</td>
              <td>{row.averageDurationMs !== null ? number.format(Math.round(row.averageDurationMs)) + ' ms' : '—'}</td>
              <td>{row.costSamples ? cost.format(row.estimatedCostMicro / 1_000_000) : '—'}{row.costSamples < row.requests && <small>{row.costSamples}/{row.requests} medidas</small>}</td>
            </tr>)}</tbody>
          </table>
        </div> : <p>Nenhuma requisição de IA no período.</p>}
      </>}
    </section>
  );
}
