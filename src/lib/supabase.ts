import { createClient, SupabaseClient } from '@supabase/supabase-js';

const STORAGE_URL_KEY = 'alameen_supabase_url';
const STORAGE_ANON_KEY = 'alameen_supabase_anon_key';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseConfig(): { url: string; anonKey: string } {
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const envKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  if (envUrl && envKey && !envUrl.includes('YOUR_PROJECT_ID')) {
    return { url: envUrl, anonKey: envKey };
  }

  if (typeof window !== 'undefined') {
    const lsUrl = window.localStorage.getItem(STORAGE_URL_KEY) || '';
    const lsKey = window.localStorage.getItem(STORAGE_ANON_KEY) || '';
    if (lsUrl && lsKey) {
      return { url: lsUrl, anonKey: lsKey };
    }
  }

  return { url: '', anonKey: '' };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey);
}

export function saveSupabaseRuntimeConfig(url: string, anonKey: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_URL_KEY, url.trim());
  window.localStorage.setItem(STORAGE_ANON_KEY, anonKey.trim());
  cachedClient = null;
  cachedKey = '';
}

export function clearSupabaseRuntimeConfig(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_URL_KEY);
  window.localStorage.removeItem(STORAGE_ANON_KEY);
  cachedClient = null;
  cachedKey = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;

  const key = `${url}|${anonKey}`;
  if (cachedClient && cachedKey === key) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey);
  cachedKey = key;
  return cachedClient;
}
