import { AlertCircle, ArrowLeft, FileQuestion, Info, RotateCcw } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { COMMENT_MAX_LENGTH, COMMENT_MIN_LENGTH } from '../../../shared/ai';
import { currentMonthKey, formatMonthLong, monthEnd, recentMonths } from '../../../shared/months';
import { DIMENSIONS, overallScore, SCORE_LABELS, type DimensionKey } from '../../../shared/scoring';
import { CommentAssistant } from '../../components/ai/CommentAssistant';
import { DimensionBars } from '../../components/DimensionBars';
import { ScoreBadge } from '../../components/ScoreBadge';
import { ScoreInput } from '../../components/ScoreInput';
import { Avatar } from '../../components/ui/Avatar';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { Field, Select, Textarea } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { PageSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useEmployees, useReview, useReviews, useSaveReview } from '../../hooks/queries';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../services/errors';
import type { Employee, Review } from '../../types';
import { cn } from '../../utils/cn';
import { formatDate, formatScore } from '../../utils/format';

type Scores = Record<DimensionKey, number | null>;
type Errors = Partial<Record<'employee' | 'month' | 'comment' | DimensionKey, string>>;

const EMPTY_SCORES: Scores = { output_quality: null, attendance: null, teamwork: null };
const MONTH_OPTIONS = 12;

export function ReviewFormPage() {
  const { reviewId } = useParams();
  const [params] = useSearchParams();
  const existing = useReview(reviewId);
  const employees = useEmployees();
  const reviews = useReviews();
  useDocumentTitle(reviewId ? 'Edit review' : 'New review');

  if (employees.isPending || reviews.isPending || (reviewId && existing.isPending)) return <PageSkeleton stats={0} />;
  if (employees.isError || reviews.isError || existing.isError) {
    return (
      <ErrorState
        error={employees.error ?? reviews.error ?? existing.error}
        onRetry={() => {
          employees.refetch();
          reviews.refetch();
          if (reviewId) existing.refetch();
        }}
      />
    );
  }
  if (reviewId && !existing.data) {
    return (
      <EmptyState
        icon={<FileQuestion />}
        title="Review not found"
        description="It may have been deleted."
        action={<ButtonLink to="/manager/reviews" variant="secondary">All reviews</ButtonLink>}
      />
    );
  }

  const requestedMonth = params.get('month');
  const validMonths = recentMonths(MONTH_OPTIONS);
  return (
    <ReviewForm
      key={reviewId ?? 'new'}
      review={existing.data ?? null}
      employees={employees.data}
      allReviews={reviews.data}
      initialEmployeeId={params.get('employee') ?? ''}
      initialMonth={requestedMonth && validMonths.includes(requestedMonth) ? requestedMonth : currentMonthKey()}
    />
  );
}

interface ReviewFormProps {
  review: Review | null;
  employees: Employee[];
  allReviews: Review[];
  initialEmployeeId: string;
  initialMonth: string;
}

function ReviewForm({ review, employees, allReviews, initialEmployeeId, initialMonth }: ReviewFormProps) {
  const navigate = useNavigate();
  const { notify } = useToast();
  const isEdit = review !== null;
  const save = useSaveReview(review?.id);

  const [employeeId, setEmployeeId] = useState(
    review?.employee_id ?? (employees.some((e) => e.id === initialEmployeeId) ? initialEmployeeId : ''),
  );
  const [month, setMonth] = useState(review?.review_month ?? initialMonth);
  const [scores, setScores] = useState<Scores>(
    review ? { output_quality: review.output_quality, attendance: review.attendance, teamwork: review.teamwork } : EMPTY_SCORES,
  );
  const [comment, setComment] = useState(review?.manager_comment ?? '');
  const [preAiDraft, setPreAiDraft] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const employee = employees.find((e) => e.id === employeeId) ?? null;
  const reviewedThisMonth = useMemo(
    () => new Set(allReviews.filter((r) => r.review_month === month && r.id !== review?.id).map((r) => r.employee_id)),
    [allReviews, month, review?.id],
  );
  const duplicate = employeeId
    ? allReviews.find((r) => r.employee_id === employeeId && r.review_month === month && r.id !== review?.id)
    : undefined;
  const notYetJoined = employee ? employee.joined_on > monthEnd(month) : false;
  const previous = useMemo(
    () =>
      allReviews
        .filter((r) => r.employee_id === employeeId && r.review_month < month)
        .sort((a, b) => b.review_month.localeCompare(a.review_month))[0] ?? null,
    [allReviews, employeeId, month],
  );
  const complete = DIMENSIONS.every(({ key }) => scores[key] !== null);
  const overall = complete ? overallScore(scores as Record<DimensionKey, number>) : null;
  const trimmedLength = comment.trim().length;
  const blocked = Boolean(duplicate) || notYetJoined;
  // Field errors clear as each field is fixed, so this banner disappears with them.
  const banner = formError ?? (Object.values(errors).some(Boolean) ? 'Please fix the highlighted fields.' : null);

  function validate(): Errors {
    const next: Errors = {};
    if (!employeeId) next.employee = 'Choose who you are reviewing.';
    if (!month) next.month = 'Choose the month this review covers.';
    for (const { key, label } of DIMENSIONS) {
      if (scores[key] === null) next[key] = `Score ${label} from 1 to 5.`;
    }
    if (trimmedLength < COMMENT_MIN_LENGTH) {
      next.comment = `Write at least ${COMMENT_MIN_LENGTH} characters so ${employee ? employee.name.split(' ')[0] : 'the employee'} knows why they got these scores.`;
    } else if (trimmedLength > COMMENT_MAX_LENGTH) {
      next.comment = `Keep the comment under ${COMMENT_MAX_LENGTH} characters.`;
    }
    return next;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (blocked) return;

    try {
      const saved = await save.mutateAsync({
        employeeId,
        reviewMonth: month,
        scores: scores as Record<DimensionKey, number>,
        comment,
      });
      notify({
        tone: 'success',
        title: isEdit ? 'Review updated' : 'Review submitted',
        description: `${employee?.name} · ${formatMonthLong(saved.review_month)} · overall ${formatScore(saved.overall_score)}`,
      });
      navigate(`/manager/team/${saved.employee_id}`);
    } catch (error) {
      setFormError(errorMessage(error));
      notify({ tone: 'error', title: isEdit ? "Couldn't save changes" : "Couldn't submit review", description: errorMessage(error) });
    }
  }

  const backTo = employeeId ? `/manager/team/${employeeId}` : '/manager/reviews';

  return (
    <>
      <Link to={backTo} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" aria-hidden /> {employee ? employee.name : 'Reviews'}
      </Link>
      <PageHeader
        title={isEdit ? 'Edit review' : 'New monthly review'}
        description={
          isEdit
            ? `Update the ${formatMonthLong(month)} review for ${employee?.name}. The employee sees changes immediately.`
            : 'Score three dimensions, explain your scores, and submit. The employee sees it on their timeline.'
        }
      />

      <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Who and when" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              {isEdit ? (
                <>
                  <ReadOnlyField label="Employee" value={employee?.name ?? '—'} />
                  <ReadOnlyField label="Review month" value={formatMonthLong(month)} />
                </>
              ) : (
                <>
                  <Field id="employee" label="Employee" error={errors.employee}>
                    <Select
                      id="employee"
                      value={employeeId}
                      invalid={Boolean(errors.employee)}
                      onChange={(e) => {
                        setEmployeeId(e.target.value);
                        setErrors((prev) => ({ ...prev, employee: undefined }));
                      }}
                    >
                      <option value="">Select an employee…</option>
                      {employees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                          {reviewedThisMonth.has(e.id) ? ' · already reviewed' : ''}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field id="month" label="Review month" error={errors.month} hint="Future months can't be reviewed.">
                    <Select id="month" value={month} onChange={(e) => setMonth(e.target.value)}>
                      {recentMonths(MONTH_OPTIONS).map((m) => (
                        <option key={m} value={m}>
                          {formatMonthLong(m)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </>
              )}
            </div>
            {duplicate && (
              <div role="alert" className="mx-5 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <span className="flex items-center gap-2">
                  <AlertCircle className="size-4 shrink-0" aria-hidden />
                  {employee?.name} already has a {formatMonthLong(month)} review (submitted {formatDate(duplicate.created_at)}).
                </span>
                <ButtonLink to={`/manager/reviews/${duplicate.id}/edit`} variant="secondary" size="sm">
                  Edit that review
                </ButtonLink>
              </div>
            )}
            {notYetJoined && employee && (
              <div role="alert" className="mx-5 mb-5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <AlertCircle className="size-4 shrink-0" aria-hidden />
                {employee.name} joined on {formatDate(employee.joined_on)}, so there's nothing to review for {formatMonthLong(month)}.
              </div>
            )}
          </Card>

          <fieldset disabled={blocked} className="space-y-6 disabled:opacity-60">
            <Card>
              <CardHeader
                title="Scores"
                description="1 = needs significant improvement · 3 = meets expectations · 5 = outstanding"
                action={
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    Overall <ScoreBadge score={overall} size="md" />
                  </div>
                }
              />
              <div className="grid gap-6 p-5 xl:grid-cols-3 xl:gap-5">
                {DIMENSIONS.map((dimension) => (
                  <ScoreInput
                    key={dimension.key}
                    dimension={dimension}
                    value={scores[dimension.key]}
                    error={errors[dimension.key]}
                    onChange={(value) => {
                      setScores((prev) => ({ ...prev, [dimension.key]: value }));
                      setErrors((prev) => ({ ...prev, [dimension.key]: undefined }));
                    }}
                  />
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="Manager comment" description="Visible to the employee on their review timeline." />
              <div className="space-y-4 p-5">
                <Field
                  id="comment"
                  label="Feedback"
                  error={errors.comment}
                  hint="Say what went well, what needs to change, and one concrete next step."
                  labelAside={
                    <span className={cn('tabular text-xs', trimmedLength > COMMENT_MAX_LENGTH ? 'text-rose-600' : 'text-slate-400')}>
                      {trimmedLength}/{COMMENT_MAX_LENGTH}
                    </span>
                  }
                >
                  <Textarea
                    id="comment"
                    rows={6}
                    value={comment}
                    invalid={Boolean(errors.comment)}
                    aria-describedby={errors.comment ? 'comment-error' : 'comment-hint'}
                    placeholder="e.g. Route plans were on time all month, but two loads went out under capacity. Next month: check pallet counts before locking plans."
                    onChange={(e) => {
                      setComment(e.target.value);
                      setErrors((prev) => ({ ...prev, comment: undefined }));
                    }}
                  />
                </Field>
                {preAiDraft !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setComment(preAiDraft);
                      setPreAiDraft(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900"
                  >
                    <RotateCcw className="size-3.5" aria-hidden /> Restore my original draft
                  </button>
                )}
                {employeeId && !blocked && (
                  <CommentAssistant
                    employeeId={employeeId}
                    reviewMonth={month}
                    scores={scores}
                    draft={comment}
                    onApply={(text) => {
                      setPreAiDraft((prev) => prev ?? comment);
                      setComment(text);
                      setErrors((prev) => ({ ...prev, comment: undefined }));
                    }}
                  />
                )}
              </div>
            </Card>
          </fieldset>

          {banner && (
            <p role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <AlertCircle className="size-4 shrink-0" aria-hidden />
              {banner}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <ButtonLink to={backTo} variant="secondary">
              Cancel
            </ButtonLink>
            <Button type="submit" loading={save.isPending} disabled={blocked}>
              {isEdit ? 'Save changes' : 'Submit review'}
            </Button>
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start">
          {employee ? (
            <Card>
              <div className="flex items-center gap-3 border-b border-slate-100 p-5">
                <Avatar name={employee.name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{employee.name}</p>
                  <p className="truncate text-xs text-slate-500">{employee.designation}</p>
                </div>
              </div>
              <div className="p-5">
                {previous ? (
                  <>
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                        Previous · {formatMonthLong(previous.review_month)}
                      </p>
                      <ScoreBadge score={previous.overall_score} />
                    </div>
                    <DimensionBars scores={previous} dense />
                    <p className="mt-3 line-clamp-6 text-[13px] leading-relaxed text-slate-600">{previous.manager_comment}</p>
                  </>
                ) : (
                  <p className="flex items-start gap-2 text-[13px] text-slate-500">
                    <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                    No earlier review. This will be {employee.name.split(' ')[0]}'s first.
                  </p>
                )}
              </div>
            </Card>
          ) : null}
          <Card className="p-5">
            <p className="mb-3 text-xs font-medium tracking-wide text-slate-500 uppercase">Scoring guide</p>
            <dl className="space-y-2">
              {[5, 4, 3, 2, 1].map((score) => (
                <div key={score} className="flex items-center gap-3 text-[13px]">
                  <dt className="tabular flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-semibold text-slate-700">
                    {score}
                  </dt>
                  <dd className="text-slate-600">{SCORE_LABELS[score]}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </aside>
      </form>
    </>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-800">{label}</p>
      <p className="flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700">{value}</p>
    </div>
  );
}
