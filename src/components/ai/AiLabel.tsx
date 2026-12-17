import { Sparkles } from 'lucide-react';
import { Badge } from '../ui/Badge';

/** Marks AI-generated content everywhere it appears. */
export function AiLabel({ children = 'AI-generated' }: { children?: string }) {
  return (
    <Badge tone="violet" icon={<Sparkles className="size-3" aria-hidden />}>
      {children}
    </Badge>
  );
}
