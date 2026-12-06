import { useEffect, useRef, useState } from 'react';
import {
  accountErrorMessage,
  observeAccount,
  requestAccountCode,
  signOutOfAccount,
  verifyAccountCode,
} from '../auth/account';
import { pendingCodeEmail, rememberCodeEmail } from '../auth/pendingCode';
import InitialSync from './InitialSync';

export default function AccountProfile({ online, initialSyncEnabled }: {
  online: boolean;
  initialSyncEnabled: boolean;
}) {
  const [account, setAccount] = useState<{ id: string; email: string } | null>();
  const [email, setEmail] = useState('');
  const [destination, setDestination] = useState(pendingCodeEmail);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => observeAccount((signedInAccount) => {
    if (signedInAccount) {
      rememberCodeEmail('');
      setDestination('');
      setCode('');
    }
    setAccount(signedInAccount);
  }), []);
  useEffect(() => {
    if (destination) codeInput.current?.focus();
  }, [account, destination]);

  async function run(operation: () => Promise<void>, fallback: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await operation();
    } catch (failure) {
      setError(accountErrorMessage(failure, fallback));
    } finally {
      setBusy(false);
    }
  }

  function sendCode(address: string) {
    void run(async () => {
      await requestAccountCode(address);
      rememberCodeEmail(address);
      setDestination(address);
      setCode('');
      setNotice('Solicitação aceita. Confira sua caixa de entrada e a pasta de spam.');
    }, 'Não foi possível enviar o código. Tente novamente.');
  }

  function confirmCode() {
    void run(async () => {
      await verifyAccountCode(destination, code.trim());
      setEmail('');
      setNotice('Acesso confirmado.');
    }, 'Não foi possível confirmar o código. Tente novamente.');
  }

  function changeEmail() {
    rememberCodeEmail('');
    setEmail(destination);
    setDestination('');
    setCode('');
    setError('');
    setNotice('');
  }

  function leaveAccount() {
    void run(async () => {
      await signOutOfAccount();
      setNotice('Você saiu da conta neste navegador.');
    }, 'Não foi possível confirmar o encerramento da sessão com o servidor.');
  }

  return (
    <section className="card" aria-labelledby="profile-title">
      <h2 id="profile-title">Perfil</h2>
      <p className="muted">A conta é opcional. Seus registros continuam disponíveis neste aparelho.</p>
      {notice && <p role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {account === undefined ? (
        <p role="status">Verificando a sessão da conta…</p>
      ) : account ? (
        <div className="stacked-form">
          <p>Conta conectada com <strong>{account.email}</strong></p>
          {initialSyncEnabled && (
            <InitialSync key={account.id} accountId={account.id} online={online} busy={syncing} onBusy={setSyncing} />
          )}
          <div><button type="button" disabled={busy || syncing} onClick={leaveAccount}>Sair da conta</button></div>
        </div>
      ) : destination ? (
        <form className="stacked-form" onSubmit={(event) => { event.preventDefault(); confirmCode(); }}>
          <p>E-mail de destino <strong>{destination}</strong></p>
          <label>
            Código de acesso
            <input ref={codeInput} value={code} onChange={(event) => setCode(event.target.value)}
              autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]+" required disabled={busy} />
          </label>
          <div className="row">
            <button className="primary" type="submit" disabled={busy || !online}>Confirmar código</button>
            <button type="button" disabled={busy || !online} onClick={() => sendCode(destination)}>Reenviar código</button>
            <button type="button" disabled={busy} onClick={changeEmail}>Alterar e-mail</button>
          </div>
        </form>
      ) : (
        <form className="stacked-form" onSubmit={(event) => { event.preventDefault(); sendCode(email.trim()); }}>
          <p>Use seu e-mail para criar uma conta ou acessar sua conta em outro aparelho.</p>
          <label>
            E-mail
            <input type="email" autoComplete="email" required value={email}
              onChange={(event) => setEmail(event.target.value)} disabled={busy} />
          </label>
          <div><button className="primary" type="submit" disabled={busy || !online}>Enviar código</button></div>
        </form>
      )}
      {!online && !account && <p className="muted">Conecte-se à internet para acessar sua conta.</p>}
    </section>
  );
}
