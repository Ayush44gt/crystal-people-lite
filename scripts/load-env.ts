import { config } from 'dotenv';

// Scripts read the same .env.local the Vite app uses (falling back to .env).
config({ path: ['.env.local', '.env'], quiet: true });

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`✖ Missing ${name}. Add it to .env.local (see .env.example).`);
    process.exit(1);
  }
  return value;
}
