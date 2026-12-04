'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MetricsPanel } from './metrics-panel';
import { RefundPanel } from './refund-panel';
import ReconcilePanel from './reconcile-panel';
import ModelPanel from './model-panel';
import CouponPanel from './coupon-panel';
import PackagePanel from './package-panel';

type AdminData = {
  role: 'owner' | 'admin' | 'moderator';
  counts?: Record<string, number>;
  users?: { id: string; name: string; email: string }[];
  plans?: { id: string; name: string; monthly_tokens: number; companion_limit: number; memory_limit: number; import_limit?: number }[];
  reports: { id: string; reason: string; publication_id: string }[];
  publications: { id: string; profile?: { name?: string } }[];
  finance?: { _id: { sandbox: boolean; status: string }; total: number; count: number }[];
  audit?: { id: string; created_at: string; action: string; target: string }[];
};

const countNames: Record<string, string> = { users: 'Usuários', companions: 'Personagens', messages: 'Mensagens', publications: 'Publicações', reports: 'Denúncias pendentes' };
const roleNames = { owner: 'Proprietário', admin: 'Administrador', moderator: 'Moderador' };
const sections = [
  { id: 'overview', name: 'Visão geral' }, { id: 'reports', name: 'Denúncias' },
  { id: 'users', name: 'Usuários' }, { id: 'plans', name: 'Planos e produtos' },
  { id: 'integrations', name: 'Modelos de IA' }, { id: 'reconciliation', name: 'Pagamentos' },
  { id: 'refunds', name: 'Estornos' }, { id: 'metrics', name: 'Indicadores' }, { id: 'audit', name: 'Auditoria' },
];

export default function Admin() {
  const [data, setData] = useState<AdminData | null>(null);
  const [section, setSection] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch('/api/admin', { cache: 'no-store' });
    if (!response.ok) throw Error('Não foi possível carregar o painel.');
    setData(await response.json());
  }, []);

  useEffect(() => { void load().catch(e => setError(e.message)); }, [load]);
  useEffect(() => {
    const read = () => setSection(location.hash.slice(1));
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  async function act(action: Record<string, unknown>) {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const response = await fetch('/api/admin', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action),
      });
      if (!response.ok) throw Error('A alteração não foi salva.');
      await load();
      setStatus('Alteração salva.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'O painel encontrou um erro.');
    } finally { setBusy(false); }
  }

  const available = sections.filter(({ id }) => id === 'reports' || id === 'overview' && data?.counts ||
    id === 'users' && data?.users || data?.role === 'owner');
  const current = available.find(item => item.id === section) ?? available[0];
  const users = data?.users?.filter(u => (u.name + ' ' + u.email).toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR')));

  return <main className="admin-shell admin-layout">
    <header className="admin-top">
      <div><Link href="/workspace">← Conversas</Link><h1>Administração</h1></div>
      {data && <span>{roleNames[data.role]}</span>}
    </header>
    <nav className="admin-nav" aria-label="Seções administrativas">
      {available.map(item => <a key={item.id} href={'#' + item.id} aria-current={item.id === current.id ? 'page' : undefined}>{item.name}</a>)}
    </nav>
    <div className="admin-main">
      {error && <p className="error" role="alert">{error} {!data && <button onClick={() => { setError(''); void load().catch(e => setError(e.message)); }}>Tentar novamente</button>}</p>}
      {status && <p className="admin-feedback" role="status">{status}</p>}
      {!data ? !error && <p className="muted">Carregando painel…</p> : <div key={current.id}>
        <h2 className="admin-title">{current.name}</h2>
        {current.id === 'overview' && <div className="admin-stats">
          {Object.entries(data.counts ?? {}).map(([key, value]) => <div key={key}><small>{countNames[key] ?? key}</small><strong>{value.toLocaleString('pt-BR')}</strong></div>)}
        </div>}
        {current.id === 'reports' && <section aria-label="Denúncias pendentes">
          {!data.reports.length && <p className="admin-empty">Nenhuma denúncia pendente.</p>}
          {data.reports.map(report => <article key={report.id} className="admin-row">
            <div><strong>{data.publications.find(item => item.id === report.publication_id)?.profile?.name ?? 'Publicação indisponível'}</strong><p>{report.reason}</p></div>
            <div className="admin-actions">
              <button disabled={busy} onClick={() => void act({ action: 'moderate', id: report.id, hide: false })}>Dispensar</button>
              <button disabled={busy} onClick={() => void act({ action: 'moderate', id: report.id, hide: true })}>Ocultar publicação</button>
            </div>
          </article>)}
        </section>}
        {current.id === 'users' && <section aria-label="Usuários">
          <input className="admin-search" aria-label="Buscar usuário" placeholder="Buscar por nome ou e-mail" value={query} onChange={e => setQuery(e.target.value)} />
          {!users?.length && <p className="admin-empty">Nenhum usuário encontrado.</p>}
          {users?.map(user => <article key={user.id} className="admin-row">
            <div><strong>{user.name}</strong><p>{user.email}</p></div>
            {data.role === 'owner' && <form className="admin-actions" onSubmit={e => {
              e.preventDefault();
              void act({ action: 'role', id: user.id, role: new FormData(e.currentTarget).get('role') });
            }}>
              <select name="role" aria-label={'Novo cargo para ' + user.name} defaultValue="" required>
                <option disabled value="">Selecionar cargo</option><option value="user">Usuário</option>
                <option value="moderator">Moderador</option><option value="admin">Administrador</option>
              </select><button disabled={busy}>Salvar cargo</button>
            </form>}
          </article>)}
        </section>}
        {current.id === 'plans' && <><section aria-label="Limites dos planos">
          <h3>Limites dos planos</h3>
          {data.plans?.map(plan => <form key={plan.id} className="admin-plan" onSubmit={e => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            void act({ action: 'plan', id: plan.id, monthly_tokens: Number(fields.get('tokens')), companion_limit: Number(fields.get('companions')),
              memory_limit: Number(fields.get('memories')), import_limit: Number(fields.get('imports')) });
          }}>
            <h4>{plan.name}</h4>
            <label>Tokens<input name="tokens" type="number" defaultValue={plan.monthly_tokens} min="1" max="100000000" required /></label>
            <label>Personagens<input name="companions" type="number" defaultValue={plan.companion_limit} min="1" max="100" required /></label>
            <label>Memórias<input name="memories" type="number" defaultValue={plan.memory_limit} min="1" max="10000" required /></label>
            <label>Importações<input name="imports" type="number" defaultValue={plan.import_limit ?? 0} min="0" max="1000" required /></label>
            <button disabled={busy}>Salvar limites</button>
          </form>)}
        </section><PackagePanel/><CouponPanel/></>}
        {current.id === 'integrations' && <ModelPanel/>}
        {current.id === 'reconciliation' && <><ReconcilePanel/><section><h3>Pedidos por status</h3>
          {!data.finance?.length && <p className="admin-empty">Nenhum pedido registrado.</p>}
          {data.finance?.map(order => <div className="admin-row" key={JSON.stringify(order._id)}>
            <span>{order._id.sandbox ? 'Sandbox' : 'Produção'} · {order._id.status}</span>
            <span>{order.count} · {(order.total / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
          </div>)}
        </section></>}
        {current.id === 'refunds' && <RefundPanel onRecorded={() => void load().catch(e => setError(e.message))}/>}
        {current.id === 'metrics' && <MetricsPanel/>}
        {current.id === 'audit' && <section aria-label="Histórico de alterações">
          {!data.audit?.length && <p className="admin-empty">Nenhuma alteração registrada.</p>}
          {data.audit?.map(entry => <div key={entry.id} className="admin-row"><div><strong>{entry.action}</strong><p>{entry.target}</p></div>
            <time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString('pt-BR')}</time></div>)}
        </section>}
      </div>}
    </div>
  </main>;
}
