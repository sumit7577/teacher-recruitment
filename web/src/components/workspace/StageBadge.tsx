import { cn } from "@/lib/cn";
import type { Stage } from "@/networking/types";

const TONE: Partial<Record<Stage, string>> = {
  joined: "chip-ok",
  offered: "chip-ok",
  rejected: "chip-bad",
  withdrawn: "chip-bad",
  demo_scheduled: "chip-warn",
  shortlisted: "chip-accent",
  interview: "chip-info",
};

/** The stage of an application, in the server's own words (`stage_label`). */
export default function StageBadge({ stage, label }: { stage: Stage; label: string }) {
  return <span className={cn("chip chip-dot", TONE[stage])}>{label}</span>;
}
