import type { ReactNode } from "react";
import {
  AlertCircle,
  CalendarPlus,
  Copy,
  Dumbbell,
  Info,
  Loader2,
  RotateCcw,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { EmptyState } from "@/components/ui";
import { MarkdownContent } from "@/components/ai/MarkdownContent";
import {
  PLANNER_TAB_META,
  formatGeneratedAt,
  type PlannerTab,
} from "@/lib/aiPlanner";

const TAB_ICONS: Record<PlannerTab, ReactNode> = {
  workout: <Dumbbell />,
  diet: <UtensilsCrossed />,
  insights: <Sparkles />,
};

function ResultAction({
  icon,
  onClick,
  children,
}: {
  icon: ReactNode;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-white/15 bg-white/10 px-3 text-[12.5px] font-semibold text-white transition-colors",
        "hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/25",
      )}
    >
      <span className="[&_svg]:h-4 [&_svg]:w-4" aria-hidden="true">
        {icon}
      </span>
      {children}
    </button>
  );
}

export interface AiResultPanelProps {
  tab: PlannerTab;
  result: string;
  isPending: boolean;
  /** Friendly, ready-to-read error message (already mapped from the API error). */
  error: string | null;
  /** Epoch ms of the last successful generation. */
  generatedAt?: number;
  onCopy: () => void;
  onRegenerate: () => void;
  /** Workout results only — the path into the structured plan builder. */
  onSaveAsPlan?: () => void;
}

export function AiResultPanel({
  tab,
  result,
  isPending,
  error,
  generatedAt,
  onCopy,
  onRegenerate,
  onSaveAsPlan,
}: AiResultPanelProps) {
  const meta = PLANNER_TAB_META[tab];
  const hasResult = result.trim().length > 0;

  const statusLine = isPending
    ? "Drafting your plan — this usually takes 5–15 seconds."
    : error
      ? "Generation failed. Nothing was saved."
      : hasResult
        ? [formatGeneratedAt(generatedAt) ? `Generated at ${formatGeneratedAt(generatedAt)}` : "Generated just now", "Review before following."]
            .filter(Boolean)
            .join(" · ")
        : "Nothing generated yet.";

  return (
    <section className="flex min-h-[460px] flex-col overflow-hidden rounded-card border border-line bg-surface shadow-soft">
      <div className="ai-gradient px-5 py-5 text-white sm:px-6 sm:py-6">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
            <span className="[&_svg]:h-5 [&_svg]:w-5" aria-hidden="true">
              {TAB_ICONS[tab]}
            </span>
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/65">
              AI-generated
            </p>
            <h3 className="mt-1 text-[20px] font-bold leading-snug tracking-[-0.01em] text-white">
              {meta.panelTitle}
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-white/75">{statusLine}</p>
          </div>
        </div>

        {hasResult && !isPending && !error ? (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3.5 sm:justify-end">
            <ResultAction icon={<Copy />} onClick={onCopy}>
              Copy
            </ResultAction>
            <ResultAction icon={<RotateCcw />} onClick={onRegenerate}>
              Regenerate
            </ResultAction>
            {onSaveAsPlan ? (
              <ResultAction icon={<CalendarPlus />} onClick={onSaveAsPlan}>
                Save as plan
              </ResultAction>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex-1 bg-white p-5 sm:p-6" aria-live="polite">
        {isPending ? (
          <>
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-ink">{meta.pendingTitle}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  Looking at your inputs and shaping a plan. This can take a few seconds.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3" aria-hidden="true">
              <div className="h-4 w-2/5 animate-pulse rounded-full bg-[#EEF2F1]" />
              <div className="h-3 w-full animate-pulse rounded-full bg-[#EEF2F1]" />
              <div className="h-3 w-11/12 animate-pulse rounded-full bg-[#EEF2F1]" />
              <div className="h-3 w-4/5 animate-pulse rounded-full bg-[#EEF2F1]" />
              <div className="h-3 w-full animate-pulse rounded-full bg-[#EEF2F1]" />
              <div className="h-3 w-3/5 animate-pulse rounded-full bg-[#EEF2F1]" />
            </div>

            <div className="mt-6 flex items-start gap-2 rounded-xl border border-[#D7EDE4] bg-[#F1FAF6] px-3.5 py-3 text-[11.5px] leading-relaxed text-body">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                You can switch tabs while this runs — generation continues in the background and
                will be here when you come back.
              </span>
            </div>
          </>
        ) : error ? (
          <>
            <div className="rounded-xl border border-accent-red/20 bg-accent-red-soft px-4 py-4">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent-red" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#B23C3C]">
                    We couldn&apos;t generate this plan
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#9C3E3E]">{error}</p>
                </div>
              </div>
            </div>

            <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
              AI generation can fail when the service is busy. Your inputs are still here, and
              nothing was saved. Try again in a moment.
            </p>

            <button
              type="button"
              onClick={onRegenerate}
              className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:border-[#D3DDD9] hover:bg-[#FAFCFB] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </>
        ) : hasResult ? (
          <>
            <MarkdownContent content={result} className="min-w-0" />
            <div className="mt-6 flex items-start gap-2 border-t border-line pt-4 text-[11.5px] leading-relaxed text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              <span>
                AI can make mistakes. Review this plan against your health needs before following
                it — it isn&apos;t medical advice.
              </span>
            </div>
          </>
        ) : (
          <EmptyState
            icon={TAB_ICONS[tab]}
            title={meta.emptyTitle}
            description={meta.emptyDescription}
            className="min-h-[340px] py-10"
          />
        )}
      </div>
    </section>
  );
}
