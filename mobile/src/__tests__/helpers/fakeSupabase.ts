/** In-memory stand-in for the Supabase client. It never contacts a server. */
export interface FakeSession {
  user: { id: string; email: string };
}

type Listener = (event: string, session: FakeSession | null) => void;

export const SESSION: FakeSession = { user: { id: 'user-1', email: 'citizen@example.com' } };

export function createFakeSupabase() {
  let listener: Listener | null = null;
  const state = {
    initialSession: null as FakeSession | null,
    /** Set to false to simulate a session restore that never completes. */
    restores: true,
    row: {
      full_name: 'Test Citizen',
      phone: null,
      district_code: null,
      locality: null,
      language: 'en',
      commodity_ids: [],
      notify_official: false,
      notify_price_updates: false,
      notify_price_movements: false,
      notify_district: false,
      setup_completed_at: null,
    } as Record<string, unknown> | null,
    rowError: null as unknown,
    updates: [] as Record<string, unknown>[],
  };
  const emit: Listener = (event, session) => listener?.(event, session);

  const auth = {
    onAuthStateChange: jest.fn((callback: Listener) => {
      listener = callback;
      if (state.restores) queueMicrotask(() => emit('INITIAL_SESSION', state.initialSession));
      return { data: { subscription: { unsubscribe: jest.fn() } } };
    }),
    startAutoRefresh: jest.fn(async () => undefined),
    stopAutoRefresh: jest.fn(async () => undefined),
    signInWithPassword: jest.fn(async (_credentials: unknown): Promise<{ error: unknown }> => {
      emit('SIGNED_IN', SESSION);
      return { error: null };
    }),
    signUp: jest.fn(
      async (_input: unknown): Promise<{ data: { session: unknown }; error: unknown }> => ({
        data: { session: null },
        error: null,
      }),
    ),
    signOut: jest.fn(async (options?: { scope?: string }): Promise<{ error: unknown }> => {
      if (options?.scope !== 'others') emit('SIGNED_OUT', null);
      return { error: null };
    }),
    resetPasswordForEmail: jest.fn(
      async (_email: string, _options: unknown): Promise<{ error: unknown }> => ({ error: null }),
    ),
    resend: jest.fn(async (_input: unknown): Promise<{ error: unknown }> => ({ error: null })),
    exchangeCodeForSession: jest.fn(
      async (code: string): Promise<{ data: { redirectType: string | null }; error: unknown }> => {
        const isRecovery = code === 'recovery-code';
        emit(isRecovery ? 'PASSWORD_RECOVERY' : 'SIGNED_IN', SESSION);
        return { data: { redirectType: isRecovery ? 'recovery' : null }, error: null };
      },
    ),
    updateUser: jest.fn(
      async (_attributes: unknown): Promise<{ error: unknown }> => ({ error: null }),
    ),
  };

  const response = async () => ({ data: state.row, error: state.rowError });
  const from = jest.fn((_table: string) => ({
    select: () => ({ eq: () => ({ maybeSingle: response }) }),
    update: (row: Record<string, unknown>) => {
      state.updates.push(row);
      if (state.row && !state.rowError) state.row = { ...state.row, ...row };
      return { eq: () => ({ select: () => ({ maybeSingle: response }) }) };
    },
  }));

  return { auth, from, state, emit };
}

export type FakeSupabase = ReturnType<typeof createFakeSupabase>;
