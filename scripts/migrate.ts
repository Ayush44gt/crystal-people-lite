// Applies supabase/migrations/*.sql in order, recording each one so it only runs once.
// Usage: npm run db:migrate   (needs DATABASE_URL in .env.local)
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import { requireEnv } from './load-env.js';

const MIGRATIONS_DIR = path.resolve('supabase/migrations');

async function main() {
  const client = new pg.Client({
    connectionString: requireEnv('DATABASE_URL'),
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  try {
    await client.query(`
      create schema if not exists app_private;
      create table if not exists app_private.schema_migrations (
        version    text primary key,
        applied_at timestamptz not null default now()
      );
      alter table app_private.schema_migrations enable row level security;
    `);

    const applied = new Set(
      (await client.query<{ version: string }>('select version from app_private.schema_migrations')).rows.map(
        (row) => row.version,
      ),
    );
    const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();

    let ran = 0;
    for (const file of files) {
      if (applied.has(file)) {
        console.log(`• ${file} (already applied)`);
        continue;
      }
      const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query('begin');
      try {
        await client.query(sql);
        await client.query('insert into app_private.schema_migrations (version) values ($1)', [file]);
        await client.query('commit');
        console.log(`✔ ${file}`);
        ran += 1;
      } catch (error) {
        await client.query('rollback');
        throw new Error(`Migration ${file} failed: ${(error as Error).message}`);
      }
    }
    console.log(ran ? `\nApplied ${ran} migration(s).` : '\nDatabase is up to date.');
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(`✖ ${(error as Error).message}`);
  process.exit(1);
});
