import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { readWorkspaceRevisions, sendCompletedSession, sendCreation, sendInitialImport } from '../auth/account';
import { database } from '../storage/database';
import { applyInitialImport, prepareInitialImport, type CompletedImport, type ImportState } from '../storage/initialImport';
import { integrateNewRecords, receiveWorkspaceRevisions } from '../storage/workspaceRevisions';
import { sendQueuedSessions } from '../storage/sessionOutbox';
import { sendQueuedCreations } from '../storage/creationOutbox';

export default function InitialSync({ accountId, online, busy, onBusy }: {
  accountId: string;
  online: boolean;
  busy: boolean;
  onBusy: (busy: boolean) => void;
}) {
  const [state, setState] = useState<ImportState | null>();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [pendingSessions, setPendingSessions] = useState(0);
  const [pendingCreations, setPendingCreations] = useState(0);

  useEffect(() => {
    const subscription = liveQuery(() => database.initialImports.toCollection().first()).subscribe({
      next: (stored) => setState(stored ?? null),
      error: () => setError('Não foi possível consultar o vínculo neste aparelho.'),
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    const subscription = liveQuery(() => database.sessionOutbox.where('accountId').equals(accountId).count()).subscribe({
      next: setPendingSessions,
      error: () => setError('Não foi possível consultar as sessões pendentes.'),
    });
    return () => subscription.unsubscribe();
  }, [accountId]);
  useEffect(() => {
    const subscription = liveQuery(() => database.creationOutbox.where('accountId').equals(accountId).count()).subscribe({
      next: setPendingCreations,
      error: () => setError('Não foi possível consultar as listas e disciplinas pendentes.'),
    });
    return () => subscription.unsubscribe();
  }, [accountId]);

  async function sync() {
    setConfirming(false);
    setError('');
    onBusy(true);
    try {
      const operation = await prepareInitialImport(database, accountId);
      const snapshot = await sendInitialImport(operation);
      await applyInitialImport(database, operation, snapshot);
    } catch {
      setError('Não foi possível concluir o vínculo. Confira a conexão e tente novamente.');
    } finally {
      onBusy(false);
    }
  }

  async function checkRevisions(binding: CompletedImport) {
    setError('');
    onBusy(true);
    try {
      await sendQueuedCreations(database, binding, sendCreation);
      await sendQueuedSessions(database, binding, sendCompletedSession);
      const cursor = await receiveWorkspaceRevisions(database, binding, readWorkspaceRevisions);
      await integrateNewRecords(database, binding, cursor);
    } catch {
      setError('Não foi possível concluir a consulta. Tente novamente para retomar de onde parou.');
    } finally {
      onBusy(false);
    }
  }

  return (
    <section aria-labelledby="initial-sync-title" className="stacked-form">
      <h3 id="initial-sync-title">Sincronização inicial</h3>
      {error && <p role="alert" className="error">{error}</p>}
      {busy && <p role="status">{state && 'completedAt' in state
        ? 'Enviando registros pendentes e consultando revisões…' : 'Importação inicial em andamento…'}</p>}
      {state === undefined ? null : state && state.accountId !== accountId ? (
        <p>Já existe um vínculo ou envio pendente para outra conta neste aparelho.</p>
      ) : state && 'completedAt' in state ? (
        <>
          <p role="status">Importação inicial concluída em {new Date(state.completedAt).toLocaleString('pt-BR')}.</p>
          <div><button type="button" onClick={() => void checkRevisions(state)} disabled={busy || !online}>
            Consultar revisões da conta
          </button></div>
          {pendingSessions > 0 && <p role="status">Sessões aguardando envio neste aparelho. Consulte as revisões para tentar enviá-las.</p>}
          {pendingCreations > 0 && <p role="status">Listas ou disciplinas novas aguardam envio.</p>}
          {state.lastRevisionReadAt !== undefined && (
            <p role="status">Última consulta concluída em {new Date(state.lastRevisionReadAt).toLocaleString('pt-BR')}.</p>
          )}
          {state.receivedCursor && state.receivedCursor !== '0' && (
            <p>Listas, disciplinas e sessões novas ficam disponíveis neste aparelho quando seus vínculos podem ser preservados. Mudanças na lista ativa da conta são aplicadas após concluir qualquer sessão em andamento.</p>
          )}
        </>
      ) : state ? (
        <div><button type="button" onClick={sync} disabled={busy || !online}>Retomar envio inicial</button></div>
      ) : confirming ? (
        <>
          <p>O vínculo envia à conta suas disciplinas, listas, seleção ativa e sessões concluídas, incluindo notas e horários. Seus registros ficam preservados no aparelho.</p>
          <p>Após o vínculo, consultar as revisões também envia listas, disciplinas e sessões concluídas novas deste aparelho.</p>
          <p>Se a conta já tiver listas, as listas deste aparelho recebem o sufixo “ - local” e a seleção ativa passa a seguir a conta.</p>
          <div className="row">
            <button className="primary" type="button" onClick={sync} disabled={busy || !online}>Confirmar vínculo e enviar</button>
            <button type="button" onClick={() => setConfirming(false)}>Cancelar</button>
          </div>
        </>
      ) : (
        <div><button type="button" disabled={busy || !online} onClick={() => setConfirming(true)}>Vincular dados deste aparelho</button></div>
      )}
    </section>
  );
}
