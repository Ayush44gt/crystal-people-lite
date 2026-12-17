import { AiInsightsPanel } from '../../components/ai/AiInsightsPanel';
import { PageHeader } from '../../components/ui/PageHeader';
import { PageSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/States';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useMyReviews } from '../../hooks/useMyReviews';

export function MyInsightsPage() {
  useDocumentTitle('AI insights');
  const { profile, history, isPending, error, refetch } = useMyReviews();

  if (isPending) return <PageSkeleton stats={0} />;
  if (error) return <ErrorState error={error} title="Couldn't load your reviews" onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="AI insights"
        description="An evidence-based read of your review history, with practical next steps. Your manager sees the same analysis."
      />
      {profile.employee_id && (
        <AiInsightsPanel employeeId={profile.employee_id} employeeName={profile.full_name} reviews={history} audience="employee" />
      )}
    </>
  );
}
