import { CheckIcon } from "@heroicons/react/24/solid";

import { cn } from "@/lib/cn";
import type { Stage } from "@/networking/types";

const STEPS = ["Applied", "Checked", "Shortlist", "Demo", "Interview", "Offer", "Joined"];

/** Where each stage sits on the seven steps. `demo_done` has finished the demo
 *  step, so the interview is next. Joined fills the whole track. */
const AT: Partial<Record<Stage, number>> = {
  applied: 0,
  screening: 1,
  shortlisted: 2,
  demo_scheduled: 3,
  demo_done: 4,
  interview: 4,
  offered: 5,
  joined: 7,
};

/**
 * The application's progress as seven steps — what the teacher sees on every
 * application, and what the school sees at the top of the applicant panel.
 *
 * Not drawn for `rejected` or `withdrawn`: a track that stops halfway says
 * nothing a sentence cannot say better. Render the outcome note instead.
 */
export default function StageTracker({ stage, label }: { stage: Stage; label?: string }) {
  const at = AT[stage];
  if (at === undefined) return null;
  return (
    <ol className="flex items-start" aria-label={label ? `Progress: ${label}` : "Progress"}>
      {STEPS.map((step, i) => {
        const done = i < at;
        const current = i === at;
        return (
          <li key={step} className="relative grid min-w-0 flex-1 justify-items-center gap-2 text-center" aria-current={current ? "step" : undefined}>
            {i > 0 ? (
              <span
                aria-hidden
                className={cn("absolute top-[10px] right-1/2 h-0.5 w-full", done || current ? "bg-ok" : "bg-line")}
              />
            ) : null}
            <span
              aria-hidden
              className={cn(
                "relative z-[1] grid h-[22px] w-[22px] place-items-center rounded-full border-2",
                done && "border-ok bg-ok text-white",
                current && "border-accent bg-accent shadow-[0_0_0_5px_var(--accent-100)]",
                !done && !current && "border-line bg-surface",
              )}
            >
              {done ? <CheckIcon className="h-3 w-3" /> : null}
            </span>
            {/* Seven labels do not fit across a phone, so below `sm` only the
                current step is named — the dots carry the rest. */}
            <span
              className={cn(
                "max-w-full truncate text-[11.5px] font-semibold",
                current ? "font-bold text-accent" : "hidden text-ink-3 sm:block",
              )}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
