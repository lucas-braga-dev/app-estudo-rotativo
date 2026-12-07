import { AuthClient, type AuthError } from '@supabase/auth-js';
import { accountConfig } from './config';
import type { InitialImport, ImportSnapshot } from '../storage/initialImport';
import { parseRevisionPage } from '../storage/workspaceRevisions';
import type { QueuedSession, SessionUploadResult } from '../storage/sessionOutbox';
import type { CreationPayload, CreationUploadResult } from '../storage/creationOutbox';

const config = accountConfig(import.meta.env);

let client: InstanceType<typeof AuthClient> | undefined;

function auth() {
  if (!config) throw new Error('Contas indisponíveis');
  client ??= new AuthClient({
    url: `${config.origin}/auth/v1`,
    headers: { apikey: config.key, Authorization: `Bearer ${config.key}` },
    storageKey: `estudo-rotativo-auth:${config.origin}`,
    detectSessionInUrl: false,
  });
  return client;
}

export function observeAccount(onChange: (account: { id: string; email: string } | null) => void) {
  const { data: { subscription } } = auth().onAuthStateChange((_event, session) => {
    onChange(session?.user.email ? { id: session.user.id, email: session.user.email } : null);
  });
  return () => subscription.unsubscribe();
}

async function accountRpc(accountId: string, name: string, body: object): Promise<unknown> {
  const { data: { session }, error } = await auth().getSession();
  if (error || !session || session.user.id !== accountId || !config) {
    throw new Error('A sessão desta conta está indisponível.');
  }
  const response = await fetch(`${config.origin}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('Falha na comunicação com o serviço de sincronização.');
  return response.json();
}

export async function sendInitialImport(operation: InitialImport): Promise<ImportSnapshot> {
  const snapshot = await accountRpc(operation.accountId, 'import_initial_workspace', {
    p_operation_id: operation.operationId, p_payload: operation.payload,
  }) as ImportSnapshot | null;
  if (snapshot?.version !== 1
    || ![snapshot.disciplines, snapshot.lists, snapshot.listItems, snapshot.sessions].every(
      (records) => Array.isArray(records) && records.every((record) => typeof record?.id === 'string'),
    )
    || snapshot.sessions.some((session) => session.status !== 'concluida')
    || !(snapshot.activeListId === null || snapshot.lists.some(({ id }) => id === snapshot.activeListId))) {
    throw new Error('Resposta de importação inválida.');
  }
  return snapshot;
}

export async function readWorkspaceRevisions(accountId: string, after: string) {
  return parseRevisionPage(await accountRpc(accountId, 'read_workspace_changes', { p_after: after }), after);
}

export async function sendCompletedSession(operation: QueuedSession): Promise<SessionUploadResult> {
  const result = await accountRpc(operation.accountId, 'append_completed_session', { p_session: operation.session });
  if (result === 'accepted' || result === 'dependency_missing' || result === 'conflict') return result;
  throw new Error('Resposta de envio de sessão inválida.');
}

export async function sendCreation(accountId: string, payload: CreationPayload): Promise<CreationUploadResult> {
  const result = await accountRpc(accountId, 'append_workspace_creation', { p_creation: payload });
  if (result === 'accepted' || result === 'dependency_missing' || result === 'conflict') return result;
  throw new Error('Resposta de envio de registro inválida.');
}

export async function requestAccountCode(email: string) {
  const { error } = await auth().signInWithOtp({ email });
  if (error) throw error;
}

export async function verifyAccountCode(email: string, token: string) {
  const { error } = await auth().verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
}

export async function signOutOfAccount() {
  const { error } = await auth().signOut({ scope: 'local' });
  if (error) throw error;
}

export function accountErrorMessage(error: unknown, fallback: string) {
  const { code, status } = (error ?? {}) as Partial<AuthError>;
  if (code === 'otp_expired') return 'Código inválido ou expirado. Confira o código ou solicite outro.';
  if (code === 'email_address_not_authorized') return 'O serviço de e-mail não autorizou o envio para este endereço.';
  if (code === 'over_email_send_rate_limit') return 'O limite de envio de e-mails foi atingido. Aguarde antes de pedir outro código.';
  if (status === 429) return 'Muitas tentativas. Aguarde um pouco antes de tentar novamente.';
  return fallback;
}
