import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const RUNTIME_CFG_KEY = 'mosphere_supabase_runtime_cfg';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

function normalizeSupabaseUrl(raw: string): string {
  return raw.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (envUrl && envKey) {
    return { url: normalizeSupabaseUrl(envUrl), anonKey: envKey.trim() };
  }

  try {
    const raw = localStorage.getItem(RUNTIME_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SupabaseConfig;
      if (parsed.url && parsed.anonKey) {
        return { url: normalizeSupabaseUrl(parsed.url), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {
    // Ignore invalid stored config
  }

  return null;
}

export function saveRuntimeSupabaseConfig(cfg: SupabaseConfig) {
  localStorage.setItem(RUNTIME_CFG_KEY, JSON.stringify(cfg));
}

export function clearRuntimeSupabaseConfig() {
  localStorage.removeItem(RUNTIME_CFG_KEY);
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const sig = `${cfg.url}|${cfg.anonKey}`;
  if (!cachedClient || cachedKey !== sig) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    cachedKey = sig;
  }
  return cachedClient;
}

/**
 * Creates a new Supabase Auth login without replacing the current Admin session.
 */
export async function createStaffAuthAccount(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string; needsEmailConfirm?: boolean }> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return { ok: false, error: 'Supabase is not connected.' };
  }

  const tempClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await tempClient.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const needsEmailConfirm = Boolean(data.user && !data.session);
  return { ok: true, needsEmailConfirm };
}
