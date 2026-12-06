import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { Play } from 'lucide-react';
import { accountConfig } from './auth/config';
import { pendingCodeEmail } from './auth/pendingCode';
import { OpenSession, SessionHistory, StartSession, sessionDiscipline } from './components/StudySessions';
import { historyOrder } from './domain/sessions';
import Help from './components/Help';
import ListManager from './components/ListManager';
import { orderedListItems } from './domain/rotation';
import { database } from './storage/database';
import {
  completeTutorial,
  loadWorkspace,
  type Workspace,
} from './storage/workspace';

const buildVersion = import.meta.env.VITE_APP_BUILD || 'desenvolvimento';
const accountsEnabled = accountConfig(import.meta.env) !== null;
const initialSyncEnabled = accountsEnabled && import.meta.env.VITE_INITIAL_SYNC_ENABLED === 'true';
const AccountProfile = lazy(() => import('./components/AccountProfile'));
type Page = 'inicio' | 'listas' | 'ajuda' | 'perfil';

interface HomeProps {
  workspace: Workspace;
  onManageLists: () => void;
}

function Home({ workspace, onManageLists }: HomeProps) {
  const [starting, setStarting] = useState(false);
  const [notice, setNotice] = useState('');
  const open = workspace.sessions.find((session) => session.status === 'aberta');
  const firstSession = !workspace.sessions.some((session) => session.status === 'concluida');
  const activeList = workspace.lists.find((list) => list.id === workspace.activeListId);
  const items = activeList
    ? orderedListItems(workspace.listItems.filter((item) => item.listId === activeList.id))
    : [];
  const pendingItem = items.find((item) => item.id === activeList?.pendingItemId) ?? items[0];
  const pendingDiscipline = workspace.disciplines.find((discipline) => discipline.id === pendingItem?.disciplineId);

  return (
    <section aria-label="Início">
      {notice && <p role="status">{notice}</p>}
      {open ? (
        <OpenSession key={open.id} session={open} discipline={sessionDiscipline(open, workspace)}
          onComplete={() => setNotice(firstSession
            ? 'Sessão concluída. Abra o cartão da sessão no Histórico para consultar suas notas.'
            : 'Sessão concluída.')} />
      ) : (
        <section
          className="card study planned"
          aria-label={activeList ? `Lista ${activeList.name}` : 'Sessão'}
          style={{ borderLeftColor: activeList?.color ?? 'transparent' }}
        >
          <h2>Sessão planejada</h2>
          <h3>{pendingDiscipline?.name ?? (activeList ? 'Nenhuma disciplina na lista ativa' : 'Nenhuma lista selecionada')}</h3>
          <p className="muted">
            {activeList
              ? [activeList.name, pendingDiscipline && (pendingDiscipline.category === 'humanas' ? 'Humanas' : 'Exatas')].filter(Boolean).join(' · ')
              : 'Selecione uma lista para retomar sua rotação.'}
          </p>
          <div className="session-action">
            {activeList ? (
              <button className="primary" type="button" onClick={() => { setNotice(''); setStarting(true); }}>
                <Play aria-hidden="true" /> {pendingDiscipline ? 'Iniciar sessão' : 'Iniciar avulsa'}
              </button>
            ) : <button className="primary" type="button" onClick={onManageLists}>Abrir Listas</button>}
          </div>
        </section>
      )}
      {starting && activeList && !open && (
        <StartSession list={activeList} pending={pendingDiscipline}
          disciplines={workspace.disciplines.filter((discipline) => items.some((item) => item.disciplineId === discipline.id))}
          history={workspace.sessions.filter((session) => session.status === 'concluida').sort(historyOrder)}
          onClose={() => setStarting(false)} />
      )}
      {firstSession && activeList && (
        <aside className="card" aria-labelledby="first-session-title">
          <h2 id="first-session-title">Sua primeira sessão</h2>
          <ol>
            <li>Use <strong>{pendingDiscipline ? 'Iniciar sessão' : 'Iniciar avulsa'}</strong>, informe o tópico e selecione <strong>Iniciar estudo</strong>.</li>
            <li>Ao terminar, use <strong>Encerrar a sessão</strong>, escolha o tipo, registre suas notas e selecione <strong>Concluir sessão</strong>.</li>
            <li>No <strong>Histórico</strong>, abra o cartão pelo tópico para consultar suas notas.</li>
          </ol>
        </aside>
      )}
      <SessionHistory workspace={workspace} />
    </section>
  );
}

export default function App() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [page, setPage] = useState<Page>(() => accountsEnabled && pendingCodeEmail() ? 'perfil' : 'inicio');
  const [online, setOnline] = useState(navigator.onLine);

  const refresh = useCallback(async () => {
    setWorkspace(await loadWorkspace(database));
  }, []);

  useEffect(() => {
    const subscription = liveQuery(() => loadWorkspace(database)).subscribe({
      next(stored) {
        setWorkspace(stored);
        setLoading(false);
      },
      error() {
        setLoadError('Não foi possível ler os dados locais. Tente novamente sem apagar o armazenamento do navegador.');
        setLoading(false);
      },
    });
    return () => subscription.unsubscribe();
  }, [loadAttempt]);

  useEffect(() => {
    const updateConnection = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  function retry() {
    setLoading(true);
    setLoadError('');
    setLoadAttempt((attempt) => attempt + 1);
  }

  async function finishTutorial() {
    await completeTutorial(database);
    await refresh();
    setPage('inicio');
  }

  const sessionOpen = workspace?.sessions.some((session) => session.status === 'aberta');
  const visiblePage = sessionOpen && page === 'listas' ? 'inicio' : page;
  const tutorialPending = workspace ? !workspace.tutorialCompleted : false;

  return (
    <>
      <header className="site-header">
        <div className="container bar">
          <div className="brand">
            <img className="brand-logo" src="/Estudo%20Rotativo.png" alt="" />
            <h1>Estudo Rotativo</h1>
          </div>
          <nav aria-label="Navegação principal">
            <button className="nav" type="button" aria-current={visiblePage === 'inicio' && !tutorialPending ? 'page' : undefined} onClick={() => setPage('inicio')} disabled={tutorialPending}>Início</button>
            <button className="nav" type="button" aria-current={visiblePage === 'listas' && !tutorialPending ? 'page' : undefined} onClick={() => setPage('listas')} disabled={tutorialPending || sessionOpen}>Listas</button>
            <button className="nav" type="button" aria-current={visiblePage === 'ajuda' && !tutorialPending ? 'page' : undefined} onClick={() => setPage('ajuda')} disabled={tutorialPending}>Ajuda</button>
            <button className="nav" type="button" aria-current={visiblePage === 'perfil' ? 'page' : undefined}
              onClick={() => setPage('perfil')} disabled={!accountsEnabled || loading || tutorialPending}
              title={accountsEnabled ? undefined : 'Perfil indisponível'}>Perfil</button>
          </nav>
        </div>
      </header>

      <main className="container main-content">
        <p className={`connection ${online ? '' : 'offline'}`} role="status">
          {online ? 'Dados locais disponíveis' : 'Sem conexão — os dados locais continuam disponíveis'}
        </p>

        {loading && <p role="status">Carregando os dados locais…</p>}
        {loadError && (
          <div className="panel" role="alert">
            <p className="error">{loadError}</p>
            <button type="button" onClick={retry}>Tentar novamente</button>
          </div>
        )}

        {workspace && tutorialPending && (
          <>
            <section className="card first-access" aria-labelledby="onboarding-title">
              <h2>Primeiro acesso</h2>
              <h3 id="onboarding-title">Configure sua primeira lista</h3>
            </section>
            <ListManager workspace={workspace} onChange={refresh} onConfirm={finishTutorial} onboarding />
          </>
        )}

        {workspace && !tutorialPending && visiblePage === 'inicio' && (
          <Home workspace={workspace} onManageLists={() => setPage('listas')} />
        )}

        {workspace && !tutorialPending && visiblePage === 'listas' && (
          <>
            <section className="page-heading" aria-labelledby="lists-title">
              <h2 id="lists-title">Listas</h2>
            </section>
            <ListManager workspace={workspace} onChange={refresh} />
          </>
        )}

        {workspace && !tutorialPending && visiblePage === 'ajuda' && (
          <Help initialSyncEnabled={initialSyncEnabled} onChange={refresh} onDataCleared={() => setPage('inicio')} />
        )}
        {accountsEnabled && !tutorialPending && visiblePage === 'perfil' && (
          <Suspense fallback={<p role="status">Abrindo o perfil…</p>}>
            <AccountProfile online={online} initialSyncEnabled={initialSyncEnabled} />
          </Suspense>
        )}
      </main>

      <span data-testid="build-version" hidden>Build {buildVersion}</span>
    </>
  );
}
