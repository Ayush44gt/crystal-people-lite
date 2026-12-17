# Crystal People (Lite)

Monthly performance check-ins for a Crystal Group team. Managers score each team member from 1 to 5 on **Output Quality**, **Attendance** and **Teamwork** and explain their scores; employees see their own history and feedback as a timeline. Gemini adds two AI features that work only from real review data: **AI Performance Insights** and an **AI feedback assistant** for managers.

**Live app:** https://crystal-people-lite-nine.vercel.app  
**Demo password (all accounts):** `Crystal@2026`

| Account | Role | What it shows |
| --- | --- | --- |
| `meera@crystalpeople.demo` | Manager | Team of 20, partially completed current review cycle |
| `aarav@crystalpeople.demo` | Employee | Consistent high performer |
| `priya@crystalpeople.demo` | Employee | Clear improvement over six months |
| `karan@crystalpeople.demo` | Employee | Declining scores (attendance problems) |
| `sneha@crystalpeople.demo` | Employee | Excellent output, teamwork as the growth area |
| `nikhil@crystalpeople.demo` | Employee | New joiner with a single review (AI handles thin data) |
| `riya@crystalpeople.demo` | Employee | Joined this month, no reviews yet (empty states) |

Every team member can sign in as `firstname@crystalpeople.demo`. The login page has one-click buttons for the accounts above.

---

## Features

**Manager**
- Dashboard for any month: total employees, reviews completed vs eligible, pending reviews, average team score with month-on-month change, six-month team trend chart, pending list and an employee performance overview (filterable to *Pending* or *Needs attention*).
- Team directory with search and department filter; per-employee page with KPIs, score history chart, latest review, AI insights and full review history.
- Review form: pick employee and month, score three dimensions on an accessible 1–5 scale, live overall score, comment with validation, and the previous review shown alongside for consistency.
- Edit and delete reviews (with confirmation). **One review per employee per month** is enforced in the UI (warning + link to edit the existing review) and in the database (unique constraint). Future months and months before an employee joined can't be reviewed.

**Employee**
- Overview: latest score and change, average, number of reviews, fitted overall trend, score history chart and latest manager feedback.
- Review timeline: every month with manager comment and dimension scores, each entry marked **improved / declined / stable** against the previous month (icon + text + colour), sortable newest or oldest first.
- AI insights for their own history. Employees can never read another person's data: this is enforced by Postgres Row Level Security, not just hidden in the UI.

**AI (Gemini)**
- **AI Performance Insights**: summary, evidence-backed strengths and improvement areas, score-trend commentary, recommendations for next month and a short development plan. Trends are calculated in code and the AI only explains them; every claim must cite months, scores or comments; caveats about thin or missing data are generated from the data, not by the model. Results are cached per employee and flagged as out of date when a review is added, edited or deleted.
- **AI feedback assistant**: rewrites a manager's rough notes into constructive, specific feedback without adding facts, and flags where the comment and the scores disagree (e.g. praise for teamwork scored 2). The suggestion only fills the textbox; the manager edits and submits. The AI never writes to the database.
- Clearly labelled as AI-generated, with loading, error and retry states. If Gemini is unavailable the rest of the app keeps working.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router 7, TanStack Query, Recharts, Lucide |
| Database & auth | Supabase (PostgreSQL, Auth, Row Level Security) |
| AI | Google Gemini (`gemini-3.5-flash-lite` by default) via `@google/genai`, structured JSON output |
| API | Vercel serverless functions (`/api`) in TypeScript |
| Hosting | Vercel |
| Quality | Vitest, oxlint, strict TypeScript, GitHub Actions CI |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React SPA]
  end
  subgraph Vercel
    API["/api/ai/* functions<br/>(Gemini key lives here)"]
  end
  subgraph Supabase
    AUTH[Auth]
    DB[(Postgres + RLS)]
  end
  GEM[Gemini API]

  UI -- "anon key + user JWT<br/>(RLS-filtered queries)" --> DB
  UI -- sign in --> AUTH
  UI -- "Bearer JWT" --> API
  API -- "queries as the caller (RLS)" --> DB
  API -- "service role: cache write only" --> DB
  API -- structured prompt --> GEM
```

- The browser talks to Supabase directly with the public anon key. Every query runs as the signed-in user, so **RLS is the permission boundary**: managers can read everything and write reviews; employees can read only their own employee row, reviews and insight.
- AI calls go through serverless functions so the Gemini key never reaches the browser. Each function verifies the caller's Supabase JWT and reads review data **as that user**, so the AI can only analyse what the caller is allowed to see. The service-role key is used for one thing only: writing the AI-insight cache.

### Project structure

```
api/                    Vercel functions: ai/insights, ai/improve-comment, health
server/                 Server-only modules: auth, Gemini client, prompts + output validation
shared/                 Code shared by browser and server: DB types, score/trend maths, month helpers, API contract
src/
  components/           UI primitives (ui/), charts, AI panels, timeline, tables
  pages/                manager/ and employee/ screens, login, 404
  layouts/              Sidebar app shell
  context/ hooks/       Auth + toast providers, React Query hooks
  services/             All Supabase queries and API calls
  lib/                  Supabase client, query client, dashboard analytics (pure functions)
  types/ utils/         Shared TS types, formatting helpers
supabase/migrations/    Schema + RLS (works with `npm run db:migrate` or `supabase db push`)
scripts/                Migration runner and idempotent seed (demo team + history)
tests/                  Unit tests for scoring, months and AI output handling
tooling/                Vite plugin that serves /api locally (no Vercel CLI needed)
docs/                   Technical document and AI note
```

## Database

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `employees` | People being reviewed | unique email, `joined_on` |
| `profiles` | Maps a Supabase Auth user to a role (`manager` / `employee`) and employee | role/employee consistency check |
| `reviews` | One row per employee per month | `unique (employee_id, review_month)`, scores `between 1 and 5`, month must be the 1st, comment 20–2000 chars, `overall_score` generated column, trigger blocks future months and protects audit fields |
| `ai_insights` | Latest AI analysis per employee | `data_signature` hash of the reviews it was built from |

Indexes: `reviews (employee_id, review_month)` via the unique constraint, `reviews (review_month)`, `employees (department)`.

RLS summary:

| | managers | employees | anonymous |
| --- | --- | --- | --- |
| `employees` | read all | read own row | none |
| `reviews` | read / insert / update / delete | read own | none |
| `ai_insights` | read all | read own | none |
| `profiles` | read own | read own | none |

Writes to `ai_insights`, `employees` and `profiles` happen only with the service-role key (server and seed script).

## Running locally

**Prerequisites:** Node 20+, a free [Supabase](https://supabase.com) project and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
npm install
cp .env.example .env.local      # fill in the values (see comments in the file)
npm run db:setup                # apply migrations + seed demo team and history
npm run dev                     # http://localhost:5173, /api served by the Vite plugin
```

`npm run db:setup` needs `DATABASE_URL` (Supabase → **Connect** → *Session pooler* URI) for migrations, plus `VITE_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for the seed. Alternatives for the schema: paste the files in `supabase/migrations/` into the Supabase SQL editor in order, or run `supabase db push` with the Supabase CLI.

The seed is idempotent and **relative to today**: it always creates six months of history plus a partly completed current month. `npm run db:seed -- --reset` wipes reviews and AI insights first. No emails are sent; demo users are created already confirmed.

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | browser + server | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | browser + server | Public anon/publishable key (RLS protects data) |
| `SUPABASE_SERVICE_ROLE_KEY` | server, seed | Writes the AI cache; seeds users. **Never** prefix with `VITE_` |
| `GEMINI_API_KEY` | server | Gemini access |
| `GEMINI_MODEL` | server (optional) | Defaults to `gemini-3.5-flash-lite` |
| `DATABASE_URL` | local only | Used by `npm run db:migrate` |

## Deploying to Vercel

1. Import the repo in Vercel (framework preset **Vite**; `vercel.json` sets the SPA rewrite, function timeout and security headers).
2. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) for Production.
3. Deploy. Or from the CLI: `vercel --prod`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with the API functions mounted |
| `npm run build` | Typecheck everything (`tsc -b`) and build |
| `npm run lint` | oxlint |
| `npm test` | Vitest unit tests |
| `npm run db:migrate` | Apply new SQL migrations (tracked in `app_private.schema_migrations`) |
| `npm run db:seed` | Upsert demo accounts, team and review history |
| `npm run db:setup` | Both of the above |
| `npm run db:check-rls` | Signs in as anonymous / manager / employee with the public key and verifies 15 RLS and constraint rules against the live database |

## Security notes

- **Authorisation lives in Postgres.** The UI's route guards mirror RLS, but even a hand-crafted request with a valid employee token cannot read anyone else's reviews.
- Only the anon key is bundled into the frontend. `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` exist only in Vercel's server environment and `.env.local` (gitignored).
- AI endpoints verify the Supabase JWT, check the role (comment assistant is manager-only), validate every input, and treat review comments as data (prompts tell the model to ignore instructions inside them).
- Model output is validated against the expected shape and length before it's stored or shown.
- Demo credentials are intentionally public. A real deployment would use SSO and remove the demo list.

## Testing

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

- **Unit tests** (`npm test`): score and trend maths, month arithmetic, data caveats, cache signatures and validation of AI output.
- **Live security checks** (`npm run db:check-rls`): anonymous users read nothing; employees read only their own employee row, reviews and profile, and cannot create, edit or delete reviews; duplicates, future months and out-of-range scores are rejected by the database; only the server can write AI insights.
- **End-to-end** (checked in the browser, locally and on the deployed app): both roles, review create/edit/delete with confirmation, duplicate-month prevention, validation messages, AI comment assistant (apply/undo, consistency flags), AI insights (generate, cache, stale detection, regenerate, empty and single-review cases), role-based redirects, sign-out, and phone-width layouts.

## More

- [Technical document & user guide (PDF)](docs/Crystal-People-Technical-Docs-and-User-Guide.pdf): one-page technical overview, illustrated user guide for both roles, and the AI note (source: `docs/guide/guide.html`)
- [Technical document](docs/TECHNICAL.md): architecture, decisions, database, AI, security
- [AI note](docs/AI_NOTE.md): why AI is used this way and what I would improve
