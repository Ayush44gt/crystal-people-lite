// Seeds the demo team: Supabase Auth accounts, employees, profiles and review history.
// Idempotent — re-running updates existing rows instead of duplicating them.
//
// Usage: npm run db:seed            (upsert demo data)
//        npm run db:seed -- --reset (also delete every review and cached AI insight first)
//
// Needs VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local. The
// service-role key bypasses RLS, so it is only ever used here and on the server.
import { createClient } from '@supabase/supabase-js';
import type { Database, ReviewInsert } from '../shared/database.js';
import { addMonths, currentMonthKey } from '../shared/months.js';
import { requireEnv } from './load-env.js';
import { DEMO_PASSWORD, demoEmail } from '../shared/demo.js';
import { EMPLOYEES, MANAGER, type SeedEmployee } from './seed-data.js';

const supabase = createClient<Database>(requireEnv('VITE_SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const password = DEMO_PASSWORD;
const reset = process.argv.includes('--reset');
const thisMonth = currentMonthKey();

const emailFor = demoEmail;

function joinedOn(employee: SeedEmployee): string {
  if (typeof employee.joinedOn === 'string') return employee.joinedOn;
  const month = addMonths(thisMonth, -employee.joinedOn.monthsAgo);
  return `${month.slice(0, 8)}${String(employee.joinedOn.day).padStart(2, '0')}`;
}

/** Reviews are "submitted" a few days after the month they cover (or earlier today for the current month). */
function submittedAt(reviewMonth: string, index: number): string {
  const next = addMonths(reviewMonth, 1);
  const submitted = new Date(`${next.slice(0, 8)}0${2 + (index % 4)}T10:30:00Z`);
  const now = new Date();
  if (submitted > now) {
    const earlier = new Date(now.getTime() - (index + 1) * 3 * 60 * 60 * 1000);
    const monthStart = new Date(`${reviewMonth}T09:00:00Z`);
    return (earlier > monthStart ? earlier : monthStart).toISOString();
  }
  return submitted.toISOString();
}

async function check<T>(
  label: string,
  promise: PromiseLike<{ data: T | null; error: { message: string } | null }>,
): Promise<T | null> {
  const { data, error } = await promise;
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
}

async function upsertAuthUser(email: string, fullName: string, existing: Map<string, string>): Promise<string> {
  const id = existing.get(email);
  if (id) {
    const { error } = await supabase.auth.admin.updateUserById(id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw new Error(`Updating ${email}: ${error.message}`);
    return id;
  }
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) throw new Error(`Creating ${email}: ${error?.message ?? 'no user returned'}`);
  return data.user.id;
}

async function main() {
  console.log(`Seeding Crystal People demo data (current month ${thisMonth.slice(0, 7)})…\n`);

  if (reset) {
    await check('Clearing AI insights', supabase.from('ai_insights').delete().not('employee_id', 'is', null));
    await check('Clearing reviews', supabase.from('reviews').delete().not('id', 'is', null));
    console.log('✔ Cleared existing reviews and AI insights');
  }

  // 1. Employees
  const employeeRows = await check(
    'Upserting employees',
    supabase
      .from('employees')
      .upsert(
        EMPLOYEES.map((e) => ({
          name: e.name,
          email: emailFor(e.login),
          designation: e.designation,
          department: e.department,
          joined_on: joinedOn(e),
        })),
        { onConflict: 'email' },
      )
      .select('id, email'),
  );
  const employeeIdByEmail = new Map((employeeRows ?? []).map((row) => [row.email, row.id]));
  console.log(`✔ ${employeeIdByEmail.size} employees`);

  // 2. Auth users (one shared demo password)
  const existingUsers = new Map<string, string>();
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`Listing users: ${error.message}`);
    data.users.forEach((u) => u.email && existingUsers.set(u.email, u.id));
    if (data.users.length < 1000) break;
  }

  const managerUserId = await upsertAuthUser(emailFor(MANAGER.login), MANAGER.name, existingUsers);
  const employeeUserIds = new Map<string, string>();
  for (const employee of EMPLOYEES) {
    const email = emailFor(employee.login);
    employeeUserIds.set(email, await upsertAuthUser(email, employee.name, existingUsers));
  }
  console.log(`✔ ${employeeUserIds.size + 1} login accounts`);

  // 3. Profiles (role mapping)
  await check(
    'Upserting profiles',
    supabase.from('profiles').upsert([
      { id: managerUserId, full_name: MANAGER.name, title: MANAGER.title, role: 'manager', employee_id: null },
      ...EMPLOYEES.map((e) => {
        const email = emailFor(e.login);
        return {
          id: employeeUserIds.get(email)!,
          full_name: e.name,
          title: e.designation,
          role: 'employee' as const,
          employee_id: employeeIdByEmail.get(email)!,
        };
      }),
    ]),
  );
  console.log('✔ Profiles linked');

  // 4. Review history
  const reviews: ReviewInsert[] = EMPLOYEES.flatMap((e, employeeIndex) =>
    e.reviews.map((review, reviewIndex) => {
      const month = addMonths(thisMonth, review.offset);
      const at = submittedAt(month, employeeIndex + reviewIndex);
      return {
        employee_id: employeeIdByEmail.get(emailFor(e.login))!,
        review_month: month,
        output_quality: review.scores[0],
        attendance: review.scores[1],
        teamwork: review.scores[2],
        manager_comment: review.comment,
        reviewed_by: managerUserId,
        created_at: at,
        updated_at: at,
      };
    }),
  );
  await check('Upserting reviews', supabase.from('reviews').upsert(reviews, { onConflict: 'employee_id,review_month' }));
  console.log(`✔ ${reviews.length} reviews`);

  console.log(`\nDone. Sign in with any of these (password: ${DEMO_PASSWORD}):`);
  console.log(`  Manager   ${emailFor(MANAGER.login)}`);
  console.log(`  Employee  ${EMPLOYEES.slice(0, 4).map((e) => emailFor(e.login)).join(', ')}, …`);
}

main().catch((error: unknown) => {
  console.error(`✖ ${(error as Error).message}`);
  process.exit(1);
});
