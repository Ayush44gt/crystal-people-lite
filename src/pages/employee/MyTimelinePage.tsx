import { ArrowDownRight, ArrowUpRight, History, Minus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { classifyChange } from '../../../shared/scoring';
import { ReviewTimeline } from '../../components/ReviewTimeline';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { PageSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useMyReviews } from '../../hooks/useMyReviews';
import { pluralize } from '../../utils/format';

type Order = 'newest' | 'oldest';

export function MyTimelinePage() {
  useDocumentTitle('Review timeline');
  const { history, isPending, error, refetch } = useMyReviews();
  const [order, setOrder] = useState<Order>('newest');

  const counts = useMemo(() => {
    const result = { improved: 0, declined: 0, stable: 0 };
    history.forEach((review, i) => {
      if (i === 0) return;
      result[classifyChange(review.overall_score - history[i - 1].overall_score)] += 1;
    });
    return result;
  }, [history]);

  if (isPending) return <PageSkeleton stats={0} />;
  if (error) return <ErrorState error={error} title="Couldn't load your reviews" onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="Review timeline"
        description="Every monthly review with your manager's feedback, compared with the month before."
        actions={
          history.length > 1 && (
            <SegmentedControl<Order>
              label="Sort order"
              value={order}
              onChange={setOrder}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'oldest', label: 'Oldest first' },
              ]}
            />
          )
        }
      />

      {history.length === 0 ? (
        <Card>
          <EmptyState
            icon={<History />}
            title="Your timeline is empty"
            description="Once your manager submits your first monthly review, it will appear here with their comments."
          />
        </Card>
      ) : (
        <>
          {history.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2 text-[13px]">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">
                <ArrowUpRight className="size-4 text-emerald-600" aria-hidden />
                {pluralize(counts.improved, 'month')} improved
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">
                <Minus className="size-4 text-slate-500" aria-hidden />
                {counts.stable} stable
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">
                <ArrowDownRight className="size-4 text-rose-600" aria-hidden />
                {counts.declined} declined
              </span>
            </div>
          )}
          <ReviewTimeline reviews={history} order={order} />
        </>
      )}
    </>
  );
}
