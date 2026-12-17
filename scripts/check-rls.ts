// End-to-end check of Row Level Security against a live Supabase project,
// using only the public anon key (exactly what a browser has).
// Usage: npm run db:check-rls   (after npm run db:seed)
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../shared/database.js';
import { DEMO_PASSWORD, demoEmail } from '../shared/demo.js';
import { requireEnv } from './load-env.js';

const url = requireEnv('VITE_SUPABASE_URL');
const anonKey = requireEnv('VITE_SUPABASE_ANON_KEY');

let failures = 0;
function expect(label: string, ok: boolean, detail = '') {
  console.log(`${ok ? '✔' : '✖'} ${label}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures += 1;
}

async function clientFor(login?: string) {
  const client = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
  if (login) {
    const { error } = await client.auth.signInWithPassword({ email: demoEmail(login), password: DEMO_PASSWORD });
    if (error) throw new Error(`Sign-in failed for ${login}: ${error.message}`);
  }
  return client;
}

async function main() {
  // Anonymous visitor
  const anon = await clientFor();
  const anonReviews = await anon.from('reviews').select('id');
  expect('anonymous: cannot read reviews', (anonReviews.data ?? []).length === 0, anonReviews.error?.code ?? 'empty');
  const anonEmployees = await anon.from('employees').select('id');
  expect('anonymous: cannot read employees', (anonEmployees.data ?? []).length === 0, anonEmployees.error?.code ?? 'empty');

  // Manager
  const manager = await clientFor('meera');
  const allEmployees = await manager.from('employees').select('id, email');
  const allReviews = await manager.from('reviews').select('id, employee_id');
  expect('manager: reads the whole team', (allEmployees.data ?? []).length >= 20, `${allEmployees.data?.length} employees`);
  expect('manager: reads every review', (allReviews.data ?? []).length > 0, `${allReviews.data?.length} reviews`);

  // Employee
  const priyaId = allEmployees.data?.find((e) => e.email === demoEmail('priya'))?.id;
  const karanId = allEmployees.data?.find((e) => e.email === demoEmail('karan'))?.id;
  const priya = await clientFor('priya');
  const ownEmployees = await priya.from('employees').select('id');
  expect('employee: sees only their own employee row', ownEmployees.data?.length === 1 && ownEmployees.data[0].id === priyaId);
  const ownReviews = await priya.from('reviews').select('employee_id');
  expect(
    'employee: sees only their own reviews',
    (ownReviews.data ?? []).length > 0 && ownReviews.data!.every((r) => r.employee_id === priyaId),
    `${ownReviews.data?.length} reviews`,
  );
  const otherReviews = await priya.from('reviews').select('id').eq('employee_id', karanId!);
  expect("employee: cannot read a colleague's reviews by id", (otherReviews.data ?? []).length === 0);
  const otherProfile = await priya.from('profiles').select('id');
  expect('employee: sees only their own profile', otherProfile.data?.length === 1);

  const insert = await priya.from('reviews').insert({
    employee_id: priyaId!,
    review_month: '2020-01-01',
    output_quality: 5,
    attendance: 5,
    teamwork: 5,
    manager_comment: 'Trying to review myself, which must be rejected.',
  });
  expect('employee: cannot create reviews', insert.error?.code === '42501', insert.error?.code ?? 'no error');
  const update = await priya.from('reviews').update({ output_quality: 5 }).eq('employee_id', priyaId!).select('id');
  expect('employee: cannot edit reviews', (update.data ?? []).length === 0, update.error?.code ?? '0 rows');
  const del = await priya.from('reviews').delete().eq('employee_id', priyaId!).select('id');
  expect('employee: cannot delete reviews', (del.data ?? []).length === 0, del.error?.code ?? '0 rows');

  // Database constraints (as manager)
  const existing = allReviews.data!.find((r) => r.employee_id === priyaId)!;
  const dupMonth = await manager.from('reviews').select('review_month').eq('id', existing.id).single();
  const duplicate = await manager.from('reviews').insert({
    employee_id: priyaId!,
    review_month: dupMonth.data!.review_month,
    output_quality: 3,
    attendance: 3,
    teamwork: 3,
    manager_comment: 'Second review for the same month must be rejected.',
  });
  expect('constraint: one review per employee per month', duplicate.error?.code === '23505', duplicate.error?.code ?? 'no error');
  const future = await manager.from('reviews').insert({
    employee_id: priyaId!,
    review_month: '2999-01-01',
    output_quality: 3,
    attendance: 3,
    teamwork: 3,
    manager_comment: 'Reviews for future months must be rejected.',
  });
  expect('constraint: no reviews for future months', future.error?.code === '22023', future.error?.code ?? 'no error');
  const outOfRange = await manager.from('reviews').insert({
    employee_id: priyaId!,
    review_month: '2020-01-01',
    output_quality: 6,
    attendance: 3,
    teamwork: 3,
    manager_comment: 'Scores above five must be rejected by the check.',
  });
  expect('constraint: scores must be 1–5', outOfRange.error?.code === '23514', outOfRange.error?.code ?? 'no error');

  const cacheWrite = await manager
    .from('ai_insights')
    .insert({ employee_id: priyaId!, data_signature: 'x', review_count: 0, insight: {}, model: 'fake' });
  expect('nobody but the server can write AI insights', Boolean(cacheWrite.error), cacheWrite.error?.code ?? 'no error');

  console.log(failures ? `\n${failures} check(s) failed.` : '\nAll RLS and constraint checks passed.');
  process.exit(failures ? 1 : 0);
}

main().catch((error: unknown) => {
  console.error(`✖ ${(error as Error).message}`);
  process.exit(1);
});
