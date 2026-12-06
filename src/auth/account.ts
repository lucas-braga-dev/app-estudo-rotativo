import { AuthClient, type AuthError } from '@supabase/auth-js';

const projectUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export const accountsEnabled = import.meta.env.VITE_ACCOUNTS_ENABLED === 'true'
  && /^https:\/\/[a-z0-9.-]+(?::\d+)?\/?$/i.test(projectUrl ?? '')
  && /^sb_publishable_[\w-]+$/.test(publicKey ?? '');

let client: InstanceType<typeof AuthClient> | undefined;

function auth() {
  if (!accountsEnabled) throw new Error('Contas indisponíveis');
  client ??= new AuthClient({
    url: `${projectUrl!.replace(/\/$/, '')}/auth/v1`,
    headers: { apikey: publicKey!, Authorization: `Bearer ${publicKey}` },
    storageKey: `estudo-rotativo-auth:${projectUrl!.replace(/\/$/, '')}`,
    detectSessionInUrl: false,
  });
  return client;
}

export function observeAccount(onChange: (email: string | null) => void) {
  const { data: { subscription } } = auth().onAuthStateChange((_event, session) => {
    onChange(session?.user.email ?? null);
  });
  return () => subscription.unsubscribe();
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
  if (status === 429) return 'Muitas tentativas. Aguarde um pouco antes de tentar novamente.';
  return fallback;
}
