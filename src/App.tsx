import { useEffect, useState } from 'react';
import type { StudySession } from './domain/models';
import { createSmokeSession, database, listSessions } from './storage/database';

const buildVersion = import.meta.env.VITE_APP_BUILD || 'desenvolvimento';

export default function App() {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    let active = true;

    listSessions(database)
      .then((storedSessions) => {
        if (active) setSessions(storedSessions);
      })
      .catch(() => {
        if (active) setError('Não foi possível ler os dados locais. Recarregue a página para tentar novamente.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const updateConnection = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);

    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  async function saveSmokeSession() {
    setSaving(true);
    setError('');
    setMessage('');

    try {
      if (navigator.storage?.persist) void navigator.storage.persist().catch(() => false);
      await createSmokeSession(database, Date.now());
      setSessions(await listSessions(database));
      setMessage('Registro fictício salvo neste aparelho. Recarregue a página para conferir a persistência.');
    } catch {
      setError('Não foi possível salvar o registro. Verifique o espaço e as permissões do navegador e tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="site-header">
        <div className="container header-content">
          <a className="brand" href="/" aria-label="Estudo Rotativo — Início">
            <img src="/icon.svg" alt="" width="36" height="36" />
            <span>Estudo Rotativo</span>
          </a>
          <nav aria-label="Navegação principal">
            <a href="/" aria-current="page">Início</a>
            <button type="button" disabled title="Disponível no incremento W2">Listas</button>
            <button type="button" disabled title="Disponível no incremento W4">Ajuda</button>
          </nav>
        </div>
      </header>

      <main className="container main-content">
        <p className={`connection ${online ? '' : 'offline'}`} role="status">
          {online ? 'Pronto para uso local' : 'Sem conexão — os dados locais continuam disponíveis'}
        </p>

        <section className="hero" aria-labelledby="hero-title">
          <p className="eyebrow">Base da PWA · W1</p>
          <h1 id="hero-title">Seu estudo continua de onde você parou.</h1>
          <p>
            A fundação do Estudo Rotativo guarda os registros neste aparelho e prepara a aplicação para funcionar offline.
          </p>
        </section>

        <section className="card" aria-labelledby="storage-title">
          <div>
            <p className="eyebrow">Verificação do armazenamento</p>
            <h2 id="storage-title">IndexedDB versionado e persistente</h2>
            <p className="muted">
              Salve um registro fictício para verificar a gravação local. Nenhum conteúdo de estudo é enviado a servidores.
            </p>
          </div>
          <button className="primary" type="button" onClick={saveSmokeSession} disabled={loading || saving}>
            {saving ? 'Salvando…' : 'Salvar registro de verificação'}
          </button>

          <div className="storage-status" aria-live="polite">
            {loading && <p>Carregando os dados locais…</p>}
            {!loading && !error && (
              <p data-testid="session-count">
                {sessions.length === 0
                  ? 'Nenhum registro salvo nesta instalação.'
                  : `${sessions.length} ${sessions.length === 1 ? 'registro local recuperado' : 'registros locais recuperados'}.`}
              </p>
            )}
            {sessions[0] && <p className="latest-record">Último tópico: {sessions[0].topic}</p>}
            {message && <p className="success" role="status">{message}</p>}
            {error && <p className="error" role="alert">{error}</p>}
          </div>
        </section>

        <section className="foundation" aria-labelledby="foundation-title">
          <h2 id="foundation-title">Fundação técnica concluída nesta base</h2>
          <ul>
            <li>React e TypeScript para a interface responsiva.</li>
            <li>Dexie e IndexedDB para os dados locais versionados.</li>
            <li>Manifesto e service worker Workbox para instalação e uso offline.</li>
          </ul>
        </section>
      </main>

      <footer className="container site-footer">
        <span>Dados privados por padrão.</span>
        <span data-testid="build-version">Build {buildVersion}</span>
      </footer>
    </>
  );
}
