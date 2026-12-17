import { useMutation } from '@tanstack/react-query';
import { AlertTriangle, Check, RefreshCw, Sparkles, X } from 'lucide-react';
import type { CommentSuggestion } from '../../../shared/ai';
import { COMMENT_MIN_LENGTH } from '../../../shared/ai';
import { DIMENSIONS, type DimensionKey } from '../../../shared/scoring';
import { useAiHealth } from '../../hooks/queries';
import { improveComment } from '../../services/ai';
import { errorMessage } from '../../services/errors';
import { Button } from '../ui/Button';
import { AiLabel } from './AiLabel';

interface CommentAssistantProps {
  employeeId: string;
  reviewMonth: string;
  scores: Record<DimensionKey, number | null>;
  draft: string;
  /** Replace the textarea content with the suggestion (the manager can still edit it). */
  onApply: (text: string) => void;
}

const DIMENSION_LABEL = Object.fromEntries(DIMENSIONS.map((d) => [d.key, d.label])) as Record<DimensionKey, string>;

function isComplete(scores: Record<DimensionKey, number | null>): scores is Record<DimensionKey, number> {
  return DIMENSIONS.every(({ key }) => scores[key] !== null);
}

/**
 * Rewrites a rough manager comment into constructive feedback and checks it
 * against the scores. Suggestions are only applied when the manager chooses to,
 * and nothing is ever submitted automatically.
 */
export function CommentAssistant({ employeeId, reviewMonth, scores, draft, onApply }: CommentAssistantProps) {
  const health = useAiHealth();
  const mutation = useMutation({
    mutationFn: () => {
      if (!isComplete(scores)) throw new Error('scores incomplete');
      return improveComment({ employeeId, reviewMonth, scores, draft: draft.trim() });
    },
  });

  const aiConfigured = health.data?.ai.configured ?? true;
  const draftReady = draft.trim().length >= COMMENT_MIN_LENGTH;
  const scoresReady = isComplete(scores);
  const blocker = !aiConfigured
    ? 'AI assistance is unavailable right now. You can still write and submit the review.'
    : !scoresReady
      ? 'Score all three dimensions first so the AI can check your comment against them.'
      : !draftReady
        ? `Write at least ${COMMENT_MIN_LENGTH} characters of rough notes; the AI improves your words, it doesn't invent them.`
        : null;

  const suggestion: CommentSuggestion | undefined = mutation.data?.suggestion;

  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/40">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Sparkles className="size-4 text-violet-600" aria-hidden />
            AI feedback assistant
          </p>
          <p className="mt-0.5 text-[13px] text-slate-600">
            {blocker ?? 'Rewrites your notes into clear, actionable feedback and checks them against your scores.'}
          </p>
        </div>
        <Button
          variant="ai"
          size="sm"
          icon={suggestion ? <RefreshCw className="size-3.5" /> : <Sparkles className="size-3.5" />}
          onClick={() => mutation.mutate()}
          loading={mutation.isPending}
          disabled={Boolean(blocker)}
        >
          {mutation.isPending ? 'Improving…' : suggestion ? 'Try again' : 'Improve with AI'}
        </Button>
      </div>

      {mutation.isError && (
        <div role="alert" className="mx-4 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-rose-800">
          <span className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            {errorMessage(mutation.error)}
          </span>
          <Button variant="ghost" size="sm" onClick={() => mutation.mutate()}>
            Retry
          </Button>
        </div>
      )}

      {suggestion && !mutation.isPending && (
        <div className="animate-fade-in space-y-4 border-t border-violet-200 bg-white px-4 py-4 rounded-b-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AiLabel>AI suggestion — review before using</AiLabel>
          </div>

          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line text-slate-800">
            {suggestion.improvedComment}
          </p>

          {suggestion.consistencyFlags.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-amber-900">
                <AlertTriangle className="size-4" aria-hidden />
                Check before submitting
              </p>
              <ul className="mt-1.5 space-y-1 text-[13px] text-amber-900">
                {suggestion.consistencyFlags.map((flag) => (
                  <li key={flag.note}>
                    <span className="font-medium">
                      {flag.dimension === 'general' ? 'General' : DIMENSION_LABEL[flag.dimension]}:
                    </span>{' '}
                    {flag.note}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {suggestion.changes.length > 0 && (
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">What changed</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[13px] text-slate-600">
                {suggestion.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<Check className="size-3.5" />}
              onClick={() => {
                onApply(suggestion.improvedComment);
                mutation.reset();
              }}
            >
              Use this version
            </Button>
            <Button variant="ghost" size="sm" icon={<X className="size-3.5" />} onClick={() => mutation.reset()}>
              Keep my comment
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            Using the suggestion only fills the comment box. You can edit it, and nothing is saved until you submit.
          </p>
        </div>
      )}
    </div>
  );
}
