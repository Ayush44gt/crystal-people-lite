// Server-side configuration. The VITE_ fallbacks let the functions reuse the
// public Supabase URL/anon key that the frontend build already needs.

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export const serverEnv = {
  get supabaseUrl() {
    return read('SUPABASE_URL') ?? read('VITE_SUPABASE_URL');
  },
  get supabaseAnonKey() {
    return read('SUPABASE_ANON_KEY') ?? read('VITE_SUPABASE_ANON_KEY');
  },
  get supabaseServiceRoleKey() {
    return read('SUPABASE_SERVICE_ROLE_KEY');
  },
  get geminiApiKey() {
    return read('GEMINI_API_KEY');
  },
  get geminiModel() {
    return read('GEMINI_MODEL') ?? DEFAULT_GEMINI_MODEL;
  },
};
