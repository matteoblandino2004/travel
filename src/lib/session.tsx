import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { LocalRepo, SupabaseRepo, type Repo } from './repo';
import { supabase, supabaseConfigured } from './supabase';

interface SessionState {
  ready: boolean;
  repo: Repo | null;
  email: string | null;
}

const Ctx = createContext<SessionState>({ ready: false, repo: null, email: null });

const localRepo = supabaseConfigured ? null : new LocalRepo();

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;
  const value = useMemo<SessionState>(() => {
    if (localRepo) return { ready: true, repo: localRepo, email: null };
    return {
      ready,
      repo: supabase && userId ? new SupabaseRepo(supabase, userId) : null,
      email: session?.user.email ?? null,
    };
  }, [ready, userId, session?.user.email]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  return useContext(Ctx);
}

// Screens behind the sign-in guard can render one last time while signing out.
// They get a stand-in whose calls fail quietly instead of crashing the app.
const SIGNED_OUT = new Proxy({ mode: 'cloud', userId: '' } as Repo, {
  get: (target, prop) =>
    prop in target ? target[prop as keyof Repo] : () => Promise.reject(new Error('Signed out')),
});

/** The data repository. Only call from screens behind the sign-in guard. */
export function useRepo(): Repo {
  return useContext(Ctx).repo ?? SIGNED_OUT;
}
