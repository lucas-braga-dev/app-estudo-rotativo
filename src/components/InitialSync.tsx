import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { sendInitialImport } from '../auth/account';
import { database } from '../storage/database';
import { applyInitialImport, prepareInitialImport, type ImportState } from '../storage/initialImport';

export default function InitialSync({ accountId, online, busy, onBusy }: {
  accountId: string;
  online: boolean;
  busy: boolean;
  onBusy: (busy: boolean) => void;
}) {
  const [state, setState] = useState<ImportState | null>();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const subscription = liveQuery(() => database.initialImports.toCollection().first()).subscribe({
      next: (stored) => setState(stored ?? null),
      error: () => setError('Não foi possível consultar o vínculo neste aparelho.'),
    });
    return () => subscription.unsubscribe();
  }, []);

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

  return (
    <section aria-labelledby="initial-sync-title" className="stacked-form">
      <h3 id="initial-sync-title">Sincronização inicial</h3>
      {error && <p role="alert" className="error">{error}</p>}
      {busy && <p role="status">Importação inicial em andamento…</p>}
      {state === undefined ? null : state && state.accountId !== accountId ? (
        <p>Já existe um vínculo ou envio pendente para outra conta neste aparelho.</p>
      ) : state && 'completedAt' in state ? (
        <p role="status">Importação inicial concluída em {new Date(state.completedAt).toLocaleString('pt-BR')}.</p>
      ) : state ? (
        <div><button type="button" onClick={sync} disabled={busy || !online}>Retomar envio inicial</button></div>
      ) : confirming ? (
        <>
          <p>O vínculo envia à conta suas disciplinas, listas, seleção ativa e sessões concluídas, incluindo notas e horários. Seus registros ficam preservados no aparelho.</p>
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
