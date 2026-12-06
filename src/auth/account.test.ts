import { afterEach, expect, test, vi } from 'vitest';
import { accountConfig } from './config';

const settings = {
  VITE_ACCOUNTS_ENABLED: 'true',
  VITE_SUPABASE_URL: 'https://accounts.example.test/',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('exige ativação, origem HTTPS e chave publicável', () => {
  expect(accountConfig({})).toBeNull();
  expect(accountConfig({ ...settings, VITE_ACCOUNTS_ENABLED: 'false' })).toBeNull();
  expect(accountConfig({ ...settings, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_test' })).toBeNull();
  expect(accountConfig({ ...settings, VITE_SUPABASE_URL: 'https://accounts.example.test/path' })).toBeNull();
  expect(accountConfig(settings)?.origin).toBe('https://accounts.example.test');
});

test('solicita código, aceita nova tentativa após expiração e encerra a sessão deste aparelho', async () => {
  for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value);
  const email = 'estudante@example.test';
  const fetchMock = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json(
      { code: 'otp_expired', msg: 'Expired' },
      { status: 403, headers: { 'x-supabase-api-version': '2024-01-01' } },
    ))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({
      access_token: 'test-access',
      refresh_token: 'test-refresh',
      token_type: 'bearer',
      expires_in: 3600,
      user: { id: 'test-account', email },
    }))
    .mockResolvedValueOnce(Response.json({
      version: 1, disciplines: [], lists: [], listItems: [], sessions: [], activeListId: null,
    }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchMock);

  const account = await import('./account');
  const onChange = vi.fn();
  const stop = account.observeAccount(onChange);
  try {
    await vi.waitFor(() => expect(onChange).toHaveBeenLastCalledWith(null));
    await account.requestAccountCode(email);
    expect(fetchMock.mock.calls[0][0]).toBe('https://accounts.example.test/auth/v1/otp');
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toMatchObject({ email, create_user: true });

    await expect(account.verifyAccountCode(email, '123456')).rejects.toMatchObject({ code: 'otp_expired' });
    expect(onChange).toHaveBeenLastCalledWith(null);

    await account.requestAccountCode(email);
    await account.verifyAccountCode(email, '789012');
    expect(onChange).toHaveBeenLastCalledWith({ id: 'test-account', email });
    expect(JSON.parse(fetchMock.mock.calls[3][1]?.body as string)).toMatchObject({
      email, token: '789012', type: 'email',
    });

    const operation = {
      accountId: 'test-account',
      operationId: crypto.randomUUID(),
      payload: { version: 1 as const, disciplines: [], lists: [], listItems: [], sessions: [], activeListId: null },
    };
    await expect(account.sendInitialImport({ ...operation, accountId: 'another-account' })).rejects.toThrow();
    await expect(account.sendInitialImport(operation)).resolves.toEqual(operation.payload);
    expect(fetchMock.mock.calls[4][0]).toBe('https://accounts.example.test/rest/v1/rpc/import_initial_workspace');
    expect(fetchMock.mock.calls[4][1]?.headers).toMatchObject({ Authorization: 'Bearer test-access' });
    expect(JSON.parse(fetchMock.mock.calls[4][1]?.body as string)).toEqual({
      p_operation_id: operation.operationId, p_payload: operation.payload,
    });

    await account.signOutOfAccount();
    expect(fetchMock.mock.calls[5][0]).toBe('https://accounts.example.test/auth/v1/logout?scope=local');
    expect(onChange).toHaveBeenLastCalledWith(null);
  } finally {
    stop();
  }
});
