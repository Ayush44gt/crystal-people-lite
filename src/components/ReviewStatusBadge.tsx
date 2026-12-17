import { CheckCircle2, CircleDashed, Clock } from 'lucide-react';
import type { ReviewStatus } from '../types';
import { Badge } from './ui/Badge';

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  if (status === 'reviewed') {
    return (
      <Badge tone="success" icon={<CheckCircle2 className="size-3.5" aria-hidden />}>
        Reviewed
      </Badge>
    );
  }
  if (status === 'pending') {
    return (
      <Badge tone="warning" icon={<Clock className="size-3.5" aria-hidden />}>
        Pending
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" icon={<CircleDashed className="size-3.5" aria-hidden />}>
      Not yet joined
    </Badge>
  );
}
