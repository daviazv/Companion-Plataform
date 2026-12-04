'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createAuthClient } from 'better-auth/react';

const auth = createAuthClient();

export default function Login() {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    setBusy(true);
    setError('');
    try {
      if (signup) {
        const response = await fetch('/api/auth/sign-up/email', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name: form.get('name'), username: form.get('username'),
            adult: form.get('adult') === 'on', consentVersion: '2026-12-03' }),
        });
        if (!response.ok) { setError('Não foi possível criar a conta. Confira os dados e tente de novo.'); return; }
        const mail = await fetch('/api/account/mail-status').then(response => response.json());
        location.href = mail.enabled ? '/verify-account' : '/workspace';
      } else {
        const result = await auth.signIn.email({ email, password });
        if (result.error) { setError(result.error.message || 'Não foi possível entrar.'); return; }
        location.href = '/workspace';
      }
    } catch { setError('Falha de conexão. Tente de novo.'); }
    finally { setBusy(false); }
  }

  return <main className="auth auth-entry">
    <div className="auth-entry-shell">
      <Link className="wordmark" href="/">companion.</Link>
      <form onSubmit={submit}>
        <h1>{signup ? 'Crie sua conta' : 'Entre no Companion'}</h1>
        {signup && <>
          <label>Nome<input name="name" autoComplete="name" required/></label>
          <label>Nome de usuário<input name="username" autoComplete="username" minLength={3} required/></label>
        </>}
        <label>E-mail<input name="email" required type="email" autoComplete="email"/></label>
        <label>Senha<input name="password" type="password" required minLength={12} autoComplete={signup ? 'new-password' : 'current-password'}/></label>
        {signup && <label className="check auth-consent"><input type="checkbox" name="adult" required/>
          <span>Confirmo que tenho 18 anos ou mais e aceito os <Link href="/terms">termos de uso</Link> e a <Link href="/privacy">política de privacidade</Link>.</span>
        </label>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Aguarde…' : signup ? 'Cadastrar' : 'Entrar'}</button>
        <div className="auth-entry-switch">
          <span>{signup ? 'Já tem cadastro?' : 'Ainda não tem conta?'}</span>
          <button type="button" disabled={busy} onClick={() => { setSignup(!signup); setError(''); }}>{signup ? 'Já tenho conta' : 'Criar conta'}</button>
        </div>
      </form>
      <nav aria-label="Acesso à conta"><Link href="/recover">Esqueci minha senha</Link><Link href="/verify-account">Confirmar e-mail</Link></nav>
    </div>
  </main>;
}
