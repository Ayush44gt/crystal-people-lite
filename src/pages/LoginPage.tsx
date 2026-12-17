import { ArrowRight, BarChart3, Eye, EyeOff, History, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, demoEmail, type DemoAccount } from '../../shared/demo';
import { Logo } from '../components/Logo';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Field';
import { homePathFor, useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { errorMessage } from '../services/errors';
import type { Role } from '../types';

const HIGHLIGHTS = [
  { icon: BarChart3, title: 'Monthly scores that mean something', text: 'Output Quality, Attendance and Teamwork on a clear 1–5 scale.' },
  { icon: History, title: 'One timeline per person', text: 'Employees see every review and comment, month by month.' },
  { icon: Sparkles, title: 'AI that works from real data', text: 'Evidence-based insights and better-written feedback.' },
];

function safeRedirect(from: unknown, role: Role): string {
  const home = homePathFor(role);
  return typeof from === 'string' && from.startsWith(home) ? from : home;
}

export function LoginPage() {
  useDocumentTitle('Sign in');
  const { state, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  if (state.status === 'signed_in' && !pending) {
    return <Navigate to={safeRedirect(from, state.profile.role)} replace />;
  }

  async function attempt(emailValue: string, passwordValue: string, key: string) {
    setError(null);
    setPending(key);
    try {
      const profile = await signIn(emailValue, passwordValue);
      navigate(safeRedirect(from, profile.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setPending(null);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    attempt(email, password, 'form');
  }

  function signInAsDemo(account: DemoAccount) {
    setEmail(demoEmail(account.login));
    setPassword(DEMO_PASSWORD);
    attempt(demoEmail(account.login), DEMO_PASSWORD, account.login);
  }

  const busy = pending !== null;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-brand-950 p-10 text-white lg:flex lg:flex-col xl:p-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -right-40 size-[28rem] rounded-full border border-white/5"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-24 size-[20rem] rounded-full border border-white/5"
        />
        <Logo inverted />
        <div className="my-auto max-w-md py-12">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight xl:text-4xl">
            Monthly check-ins that lead to better conversations.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-brand-100/80">
            Crystal People keeps performance reviews simple for managers and transparent for employees.
          </p>
          <ul className="mt-10 space-y-6">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                  <Icon className="size-4 text-brand-200" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-sm text-brand-100/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="flex items-center gap-2 text-xs text-brand-100/60">
          <ShieldCheck className="size-4" aria-hidden />
          Access is enforced in the database: employees only ever see their own reviews.
        </p>
      </section>

      {/* Sign-in */}
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in</h2>
          <p className="mt-1 text-sm text-slate-500">Use your Crystal Group account, or pick a demo account below.</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <Field id="email" label="Email">
              <Input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="name@crystalpeople.demo"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
              />
            </Field>
            <Field id="password" label="Password">
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            {error && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" loading={pending === 'form'} disabled={busy}>
              Sign in
            </Button>
          </form>

          <div className="mt-10">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">Demo accounts</h3>
              <p className="text-xs text-slate-500">
                Password <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">{DEMO_PASSWORD}</code>
              </p>
            </div>
            <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
              {DEMO_ACCOUNTS.map((account) => (
                <li key={account.login}>
                  <button
                    type="button"
                    onClick={() => signInAsDemo(account)}
                    disabled={busy}
                    className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 disabled:opacity-60"
                  >
                    <Avatar name={account.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm font-medium text-slate-900">
                        {account.name}
                        <Badge tone={account.role === 'manager' ? 'brand' : 'neutral'}>
                          {account.role === 'manager' ? 'Manager' : 'Employee'}
                        </Badge>
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {demoEmail(account.login)} · {account.note}
                      </p>
                    </div>
                    {pending === account.login ? (
                      <Loader2 className="size-4 animate-spin text-slate-400" aria-hidden />
                    ) : (
                      <ArrowRight className="size-4 text-slate-300 transition-colors group-hover:text-slate-500" aria-hidden />
                    )}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500">
              All 20 team members can sign in as <span className="font-mono">firstname@{'crystalpeople.demo'}</span>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
