# Crystal People (Lite) — Technical Document

**What it is:** an internal tool for monthly performance check-ins. A manager scores each of 20 employees from 1 to 5 on Output Quality, Attendance and Teamwork and writes a comment; employees see their own score history and feedback as a timeline. Gemini powers two AI features: evidence-based Performance Insights and a feedback-writing assistant.

## Architecture

```
React SPA (Vercel CDN) ──anon key + user JWT──▶ Supabase Postgres (RLS) / Auth
        │
        └──Bearer JWT──▶ Vercel functions /api/ai/* ──as caller (RLS)──▶ Supabase
                                     └──structured prompt──▶ Gemini API
```

- **Frontend:** React 19 + TypeScript + Vite, Tailwind v4, React Router 7, TanStack Query (caching and invalidation after mutations), Recharts. Supabase queries live in `src/services`, pure dashboard logic in `src/lib/analytics.ts`, presentation in `components/` and `pages/`. Routes are lazy-loaded, so the charting code never ships with the login page.
- **Backend:** three Vercel serverless functions (`/api/ai/insights`, `/api/ai/improve-comment`, `/api/health`). Shared server logic is in `server/` (auth, Gemini client, prompts, output validation). Code used by both sides, such as score and trend maths, month helpers and the API contract, is in `shared/`, so the browser and the AI always agree on numbers.
- **Local dev parity:** a small Vite plugin mounts the same `/api` handlers in `npm run dev`, so no Vercel CLI is needed.

## Technology choices

| Choice | Why |
| --- | --- |
| Supabase Auth + RLS rather than "hardcoded users in the frontend" | The brief allows hardcoded users, but then an employee could read anyone's reviews from the browser. Real (seeded) accounts plus RLS make "employees only see their own data" a database guarantee. |
| Vercel functions for AI | Keeps `GEMINI_API_KEY` server-side; same host as the SPA, so there are no CORS or extra services. |
| TanStack Query | Loading, error and retry states and cache invalidation (submit a review and the dashboard, timeline and insight staleness all update) without hand-rolled state. |
| `gemini-3.5-flash-lite` with JSON-schema output | Free tier, fast, and structured output means the UI renders typed sections instead of parsing prose. The model is configurable via `GEMINI_MODEL`. |

## Database design

- `employees` (unique email, `joined_on`), `profiles` (auth user → role + employee, with a check that employee logins map to exactly one employee), `reviews`, and `ai_insights` (cache).
- `reviews`: `unique (employee_id, review_month)` makes duplicates impossible; scores are checked `between 1 and 5`; `review_month` must be the first of a month; comments must be 20–2000 characters; `overall_score` is a **generated column** so it can never drift from the three scores; a trigger rejects future months and keeps `created_at` and `reviewed_by` immutable while stamping `updated_at`.
- Indexes: `(employee_id, review_month)` from the unique constraint (per-employee history), `review_month` (dashboard month views), `employees.department`.
- Migrations are plain SQL in `supabase/migrations` (Supabase-CLI compatible) and applied by a small tracked runner. The seed script is idempotent and relative to the current date, so the demo always has six months of history and a part-finished current cycle.

## AI integration

1. **Performance Insights.** The function loads the employee's reviews *as the caller*, computes the stats in code (least-squares trend per dimension, month-on-month change, strongest and weakest area, months without a review), then asks Gemini to explain them in a fixed JSON schema: summary, strengths and improvement areas each with cited evidence, trend commentary, 2–4 recommendations and a development plan. Caveats such as "single review" or "no review for Sep" are generated from the data, not by the model. With zero reviews the model is not called at all. Output is validated before use and cached with a SHA-256 signature of the source reviews; the UI shows when it's stale and offers an update.
2. **Comment assistant.** It rewrites the manager's draft (preserving every fact and adding none) and runs a consistency check between the comment and the scores. The result is a suggestion the manager can apply, edit, undo or ignore. It never writes to the database.

Failure handling: one retry on 429 or 5xx responses, then typed errors (`AI_RATE_LIMITED`, `AI_UNAVAILABLE`, …) that the UI turns into messages with a Retry button. `/api/health` lets the UI disable AI controls up front when AI isn't configured. Everything else works without AI.

## Security considerations

- RLS on every table; anonymous visitors get nothing, employees get only their own rows, and only managers can write reviews. Helper functions are `security definer` with a pinned `search_path`.
- Only the anon key reaches the browser. The service-role key is used solely server-side for the AI cache and in the local seed script.
- AI endpoints verify the JWT, enforce role (the comment assistant is manager-only), validate inputs (UUIDs, month format, score range, comment length), and instruct the model to treat review text as data to blunt prompt injection.
- Secrets live in `.env.local` (gitignored) and Vercel env vars; `.env.example` documents names only. Security headers (`nosniff`, `DENY` framing, referrer policy) are set in `vercel.json`.
