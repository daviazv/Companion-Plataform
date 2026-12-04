'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createAuthClient } from 'better-auth/react';
import ProfileImages from './profile-images';
import SecurityPanel from './security-panel';

type Profile = { id: string; displayName: string; bio: string; public: boolean; notifications: { favorite: boolean; review: boolean; use: boolean } };
const auth = createAuthClient();
const sections = [
  { id: 'profile', name: 'Perfil' },
  { id: 'notifications', name: 'Notificações' },
  { id: 'security', name: 'Segurança' },
] as const;
const notificationLabels = { favorite: 'Favoritos nas minhas publicações', review: 'Avaliações nas minhas publicações', use: 'Uso das minhas personagens' };

export default function Settings() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [section, setSection] = useState<(typeof sections)[number]['id']>('profile');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/account', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw Error();
      if (!controller.signal.aborted) setProfile(await response.json());
    }).catch(() => { if (!controller.signal.aborted) setNotice('Não foi possível carregar suas configurações.'); });
    return () => controller.abort();
  }, []);

  async function save() {
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch('/api/account', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profile) });
      if (!response.ok) throw Error();
      setNotice('Alterações salvas.');
    } catch { setNotice('Não foi possível salvar.'); }
    finally { setBusy(false); }
  }

  async function changePassword(form: HTMLFormElement) {
    const fields = new FormData(form);
    setBusy(true);
    setNotice('');
    try {
      const result = await auth.changePassword({ currentPassword: String(fields.get('current')), newPassword: String(fields.get('next')), revokeOtherSessions: true });
      if (result.error) setNotice('Não foi possível alterar a senha.');
      else { form.reset(); setNotice('Senha alterada. Outras sessões foram encerradas.'); }
    } catch { setNotice('Falha de conexão.'); }
    finally { setBusy(false); }
  }

  return <main className="settings-page account-layout">
    <header><Link href="/workspace">← Conversas</Link><h1>Configurações</h1></header>
    <div className="account-grid">
      <nav className="account-nav" aria-label="Configurações da conta">
        {sections.map(item => <button type="button" key={item.id} aria-pressed={section === item.id} disabled={busy} onClick={() => { setSection(item.id); setNotice(''); }}>{item.name}</button>)}
      </nav>
      <div className="account-content">
        {!profile && !notice && <p className="muted">Carregando suas configurações…</p>}
        {profile && section === 'profile' && <>
          <section><h2>Perfil</h2>
            <form onSubmit={event => { event.preventDefault(); void save(); }}>
              <label>Nome de exibição<input required minLength={2} maxLength={60} value={profile.displayName} onChange={event => setProfile({ ...profile, displayName: event.target.value })}/></label>
              <label>Biografia<textarea maxLength={500} value={profile.bio} onChange={event => setProfile({ ...profile, bio: event.target.value })}/></label>
              <label className="check"><input type="checkbox" checked={profile.public} onChange={event => setProfile({ ...profile, public: event.target.checked })}/>Mostrar meu perfil publicamente</label>
              <div className="account-actions"><button disabled={busy} className="primary">{busy ? 'Salvando…' : 'Salvar perfil'}</button>{profile.public && <Link href={'/profile/' + profile.id}>Abrir perfil público</Link>}</div>
            </form>
          </section>
          <ProfileImages id={profile.id}/>
        </>}
        {profile && section === 'notifications' && <section><h2>Notificações</h2>
          <form onSubmit={event => { event.preventDefault(); void save(); }}>
            {(['favorite', 'review', 'use'] as const).map(key => <label className="check" key={key}>
              <input type="checkbox" checked={profile.notifications[key]} onChange={event => setProfile({ ...profile, notifications: { ...profile.notifications, [key]: event.target.checked } })}/>
              {notificationLabels[key]}
            </label>)}
            <button className="primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar notificações'}</button>
          </form>
        </section>}
        {profile && section === 'security' && <>
          <section><h2>Alterar senha</h2>
            <form onSubmit={event => { event.preventDefault(); void changePassword(event.currentTarget); }}>
              <label>Senha atual<input name="current" type="password" required autoComplete="current-password"/></label>
              <label>Nova senha<input name="next" type="password" minLength={12} required autoComplete="new-password"/></label>
              <button className="primary" disabled={busy}>Alterar senha</button>
            </form>
          </section>
          <SecurityPanel/>
        </>}
        {notice && <p className="account-notice" role="status">{notice}</p>}
      </div>
    </div>
  </main>;
}
