import StageTracker from "@/components/workspace/StageTracker";
import type { Stage } from "@/networking/types";

/**
 * The seven-step tracker, given room. Its seven labels need about 440px; in a
 * phone-width card they ran into one another ("AppliedChecked"), so below that
 * the track scrolls sideways instead of overlapping.
 */
export default function Track({ stage, label }: { stage: Stage; label?: string }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pt-1.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="min-w-[440px] sm:min-w-0">
        <StageTracker stage={stage} label={label} />
      </div>
    </div>
  );
}
