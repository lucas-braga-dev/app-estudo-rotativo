export function accountConfig(env: Record<string, string | undefined>) {
  const url = env.VITE_SUPABASE_URL?.trim();
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (env.VITE_ACCOUNTS_ENABLED !== 'true'
    || !url || !/^https:\/\/[a-z0-9.-]+(?::\d+)?\/?$/i.test(url)
    || !key || !/^sb_publishable_[\w-]+$/.test(key)) return null;

  try {
    return { origin: new URL(url).origin, key };
  } catch {
    return null;
  }
}
