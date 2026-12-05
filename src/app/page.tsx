import Link from 'next/link';
import { brand } from '@/config/brand';

export default function Home() {
  return <main className="companion-home">
    <header className="home-header">
      <Link className="wordmark" href="/"><span className="brand-mark" aria-hidden="true">c</span>{brand.name}</Link>
      <nav aria-label="Navegação principal">
        <Link href="/explore">Explorar</Link>
        <Link href="/plans">Planos</Link>
        <Link href="/login" className="outline-button">Entrar</Link>
      </nav>
    </header>
    <section className="home-intro">
      <div>
        <h1>Uma personagem sua.<br/><em>Um papo do seu jeito.</em></h1>
        <p>Invente alguém, escolha como ela fala e veja a conversa tomar forma. Você decide o que fica na memória dela.</p>
        <div className="home-actions">
          <Link className="primary" href="/workspace">Criar personagem</Link>
          <Link className="home-text-link" href="/explore">Ver personagens <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <figure className="home-conversation">
        <div className="home-preview-bar"><span>Conversas</span><span>Companion</span></div>
        <div className="home-conversation-title">
          <span className="home-avatar" aria-hidden="true">L</span>
          <div><strong>Lia</strong><small>Personagem de IA</small></div>
        </div>
        <div className="home-conversation-body">
          <p className="home-sent">Passei naquela padaria que você falou.</p>
          <p className="home-received">A da esquina? Me diz que você provou o pão de queijo.</p>
          <p className="home-sent">Ia pegar um. Levei seis.</p>
          <p className="home-received">Ótimo. Agora já sei o que te pedir quando passar lá de novo.</p>
        </div>
        <figcaption>Exemplo de conversa</figcaption>
      </figure>
    </section>
    <section className="home-features" aria-label="O que você pode fazer">
      <article><h2>Dê personalidade</h2><p>Escolha o nome, os interesses e o jeito de falar. Se quiser, comece com uma descrição e deixe a IA montar o perfil.</p></article>
      <article><h2>Escolha o que fica</h2><p>Veja o que a personagem lembra da conversa. Você pode editar ou apagar essas memórias.</p></article>
      <article><h2>Converse em grupo</h2><p>Crie um grupo privado e convide outras pessoas pelo nome de usuário.</p><Link href="/groups">Abrir grupos <span aria-hidden="true">↗</span></Link></article>
    </section>
    <footer className="home-footer">
      <strong>{brand.name}</strong>
      <nav className="public-links" aria-label="Sobre o Companion">
        <Link href="/about">Sobre</Link><Link href="/faq">Perguntas frequentes</Link><Link href="/guidelines">Diretrizes</Link>
        <Link href="/privacy">Privacidade</Link><Link href="/terms">Termos</Link><Link href="/cookies">Cookies</Link><Link href="/contact">Contato</Link>
      </nav>
    </footer>
  </main>;
}
