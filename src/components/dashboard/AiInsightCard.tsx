import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/api";
import { useInsightMutation } from "@/hooks/useDashboard";
import { MarkdownContent } from "@/components/ai/MarkdownContent";

const COLLAPSE_THRESHOLD = 320;

function InsightButton({
  onClick,
  disabled,
  loading,
  icon,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={loading || undefined}
      className={cn(
        "mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-primary transition-colors",
        "hover:bg-white/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30",
        "disabled:cursor-not-allowed disabled:opacity-80",
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

/** Dark-teal AI insight card. Generation is always user-triggered. */
export function AiInsightCard({ weekStart }: { weekStart: string }) {
  const mutation = useInsightMutation();
  const [expanded, setExpanded] = useState(false);
  const result = mutation.data?.result?.trim() ?? "";
  const isLong = result.length > COLLAPSE_THRESHOLD;

  const generate = () => {
    setExpanded(false);
    mutation.mutate(weekStart);
  };

  return (
    <section className="ai-gradient relative flex h-full flex-col overflow-hidden rounded-card p-6 text-white shadow-soft">
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
        <Sparkles className="h-[21px] w-[21px]" aria-hidden="true" />
      </span>

      <p className="mt-5 text-[13px] font-medium text-white/80">AI Insight of the week</p>

      {mutation.isPending ? (
        <>
          <h3 className="mt-2 text-[23px] font-bold leading-snug tracking-[-0.01em] text-white">
            Reading this week&apos;s signals…
          </h3>
          <p className="mt-2 text-[13px] leading-relaxed text-white/75">
            Looking at your movement, meals, and recovery. This can take a few seconds.
          </p>
          <div className="mt-4 space-y-2" aria-hidden="true">
            <div className="h-2.5 w-full animate-pulse rounded-full bg-white/20" />
            <div className="h-2.5 w-5/6 animate-pulse rounded-full bg-white/20" />
            <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-white/20" />
          </div>
          <div className="mt-auto">
            <InsightButton onClick={generate} disabled loading icon={null}>
              Generating insight…
            </InsightButton>
          </div>
        </>
      ) : mutation.isError ? (
        <>
          <h3 className="mt-2 text-[23px] font-bold leading-snug tracking-[-0.01em] text-white">
            Insight unavailable right now.
          </h3>
          <p className="mt-2 text-[13px] leading-relaxed text-white/80">
            {getErrorMessage(mutation.error, "The insight service didn't respond. Please try again.")}
          </p>
          <div className="mt-auto">
            <InsightButton onClick={generate} icon={<RotateCcw className="h-4 w-4" />}>
              Try again
            </InsightButton>
          </div>
        </>
      ) : result ? (
        <>
          <div className={cn("mt-2 min-w-0", !expanded && isLong && "max-h-[260px] overflow-hidden")}>
            <MarkdownContent content={result} tone="dark" className="[&_h3]:text-[23px]" />
          </div>
          {isLong ? (
            <InsightButton
              onClick={() => setExpanded((value) => !value)}
              icon={
                expanded ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {expanded ? "Show less" : "Show more"}
            </InsightButton>
          ) : null}
        </>
      ) : (
        <>
          <h3 className="mt-2 text-[23px] font-bold leading-snug tracking-[-0.01em] text-white">
            A clearer read on your week.
          </h3>
          <p className="mt-2 text-[13px] leading-relaxed text-white/80">
            Generate a short, personal read on this week&apos;s movement, meals, and recovery.
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-white/70">
            Nothing is generated until you ask — your data stays yours.
          </p>
          <div className="mt-auto">
            <InsightButton onClick={generate} icon={<Sparkles className="h-4 w-4" />}>
              Generate insight
            </InsightButton>
          </div>
        </>
      )}
    </section>
  );
}
