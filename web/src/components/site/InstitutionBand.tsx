import {
  ArrowPathIcon,
  ArrowRightIcon,
  DocumentCheckIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";

import Accent from "@/components/site/Accent";
import { cn } from "@/lib/cn";
import type { ProcessStepResp } from "@/networking/types";

/**
 * The institution's side, on navy: the pitch, the process as a Day-chip
 * timeline (from the panel's process steps for institutions — "Day 1",
 * "Days 2–5"…), and the three guarantees.
 *
 * Used twice: as a band on Home (`as="h2"`) and as the hero of /institutions
 * (`as="h1"`), where the guarantees move below on paper.
 */
export default function InstitutionBand({
  steps, as: Heading = "h2", guarantees = true, id,
}: {
  steps: ProcessStepResp[];
  as?: "h1" | "h2";
  guarantees?: boolean;
  id?: string;
}) {
  const shown = institutionSteps(steps);

  return (
    <section className={cn("s-band s-on-deep", Heading === "h1" ? "s-page-hero" : "s-section")} id={id}>
      <div className="s-wrap">
        <div className="s-inst-grid">
          <div>
            <span className="eyebrow eyebrow-rule">For schools, colleges &amp; universities</span>
            <Heading className={cn("s-display mt-4", Heading === "h1" ? "s-h1-sm" : "s-h2")}>
              Tell us the post.
              <br />
              We bring teachers whose documents are <Accent text="already checked." />
            </Heading>
            <p className="s-lede mt-[18px] max-w-[500px]">
              Pre-primary to principal, across CBSE, ICSE, state boards and the colleges. February to April
              is when the phone rings — the whole process is built around having someone in the classroom
              before the session starts.
            </p>
            <div className="s-band-cta">
              <Link href="/contact?as=institution" className="btn btn-accent btn-lg">
                Tell us about a vacancy
                <ArrowRightIcon aria-hidden className="h-4 w-4" />
              </Link>
              <Link href="/register?as=school" className="btn btn-glass btn-lg">
                Register your institution
              </Link>
            </div>
          </div>

          {shown.length ? <ProcessTimeline steps={shown} /> : null}
        </div>

        {guarantees ? <Guarantees className="mt-16" /> : null}
      </div>
    </section>
  );
}

export function institutionSteps(steps: ProcessStepResp[]): ProcessStepResp[] {
  return steps
    .filter((step) => step.audience === "institution" && step.is_published !== false)
    .sort((a, b) => a.order - b.order);
}

/** The Day-chip timeline. The first chip is in the accent — it is the step that
 *  starts the clock, and the only one that needs the reader to do anything. */
export function ProcessTimeline({ steps }: { steps: ProcessStepResp[] }) {
  return (
    <ol className="s-timeline" aria-label="From the brief to the joining">
      {steps.map((step, index) => (
        <li key={step.id} className={cn("s-tl", index === 0 && "s-tl-hot")}>
          <span className="s-tl-day">{step.timing || `Step ${index + 1}`}</span>
          <div>
            <h3>{step.title}</h3>
            {step.description ? <p>{step.description}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

const GUARANTEES = [
  {
    Icon: DocumentCheckIcon,
    title: "Verified before you meet anyone",
    body: "Degrees, B.Ed, CTET and experience letters checked against the originals by our office.",
  },
  {
    Icon: ShieldCheckIcon,
    title: "Police verification on request",
    body: "They will be around children. We arrange it where you ask for it, and the result is on the record.",
  },
  {
    Icon: ArrowPathIcon,
    title: "Replacement within the session",
    body: "If a placement does not work out, we replace them in the same academic session at no extra fee.",
  },
];

export function Guarantees({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <div className={cn("s-guar", light && "s-guar-light", className)}>
      {GUARANTEES.map(({ Icon, title, body }) => (
        <div key={title} className="s-gcard">
          <span aria-hidden className="s-f-ico"><Icon /></span>
          <h3>{title}</h3>
          <p>{body}</p>
        </div>
      ))}
    </div>
  );
}
