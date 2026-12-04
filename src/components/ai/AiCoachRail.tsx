import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BrainCircuit, Clock3, History, ShieldCheck, Sparkles } from "lucide-react";
import { Card } from "@/components/ui";

function RailRow({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary [&_svg]:h-4 [&_svg]:w-4">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold leading-snug text-ink">{title}</p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{description}</p>
      </div>
    </li>
  );
}

/**
 * Right rail for the coach: the planner bridge in the established dark-teal AI
 * card language, plus a truthful explanation of the server-owned chat state.
 */
export function AiCoachRail() {
  return (
    <div className="space-y-4">
      <section className="ai-gradient overflow-hidden rounded-card p-5 text-white shadow-soft">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white">
          <Sparkles className="h-[21px] w-[21px]" aria-hidden="true" />
        </span>
        <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-white/65">
          Personal guidance
        </p>
        <h3 className="mt-1.5 text-[19px] font-bold leading-snug tracking-[-0.01em] text-white">
          Build a plan with AI
        </h3>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/75">
          Turn the advice into a weekly workout plan, a sample diet day, or a read on your week.
        </p>
        <Link
          to="/ai/planner"
          className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-primary transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
        >
          Open AI Planner
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      <Card className="p-5">
        <h3 className="text-[15px] font-semibold leading-tight text-ink">How this chat works</h3>
        <ul className="mt-4 space-y-3.5">
          <RailRow
            icon={<History />}
            title="Saved to your account"
            description="Messages are stored on the server, so this thread survives a reload."
          />
          <RailRow
            icon={<BrainCircuit />}
            title="Context is remembered"
            description="Your coach keeps a rolling summary, so you don't have to repeat yourself."
          />
          <RailRow
            icon={<Clock3 />}
            title="Never stuck waiting"
            description="Replies usually take 5–15 seconds. We stop waiting after 30."
          />
          <RailRow
            icon={<ShieldCheck />}
            title="Nothing sent on its own"
            description="Your coach only reads what you send when you press Send."
          />
        </ul>
      </Card>
    </div>
  );
}
