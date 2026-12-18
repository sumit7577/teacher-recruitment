import Link from "next/link";

import { cn } from "@/lib/cn";

type Tone = "plain" | "accent" | "warn" | "ok" | "info";

const ICON_TONE: Record<Tone, string> = {
  plain: "bg-surface-2 text-ink-2",
  accent: "bg-accent-100 text-accent-text",
  warn: "bg-warn-soft text-warn",
  ok: "bg-ok-soft text-ok",
  info: "bg-info-soft text-info",
};

/**
 * One number with its label and a note. The number is in Fraunces — it is the
 * thing the eye should land on. `feature` puts the card on navy, for the one
 * number a screen is really about.
 *
 * The tone colours the icon chip, not the number: a page of orange and amber
 * digits stops meaning anything.
 */
export default function StatCard({
  label, value, note, href, tone = "plain", icon: Icon, feature = false,
}: {
  label: string;
  value: number | string;
  note?: React.ReactNode;
  href?: string;
  tone?: Tone;
  icon?: React.ComponentType<{ className?: string }>;
  feature?: boolean;
}) {
  const body = (
    <div
      className={cn(
        "card flex h-full flex-col gap-2.5 p-4 sm:p-[18px]",
        feature && "border-transparent bg-deep text-white",
        href && "card-click",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("text-[13px] font-semibold", feature ? "text-white/75" : "text-ink-2")}>{label}</span>
        {Icon ? (
          <span
            aria-hidden
            className={cn(
              "hidden h-[34px] w-[34px] shrink-0 place-items-center rounded-[11px] sm:grid",
              feature ? "bg-white/10 text-white" : ICON_TONE[tone],
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
      </div>
      <span className="font-display text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[34px]">
        {value}
      </span>
      {note ? (
        <span className={cn("text-[12.5px] font-semibold", feature ? "text-white/60" : "text-ink-3")}>{note}</span>
      ) : null}
    </div>
  );
  return href ? <Link href={href} className="block h-full">{body}</Link> : body;
}
