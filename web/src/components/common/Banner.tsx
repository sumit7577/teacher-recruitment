import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";

import { cn } from "@/lib/cn";

type Tone = "warn" | "ok" | "bad" | "accent" | "info";

const DEFAULT_ICON: Record<Tone, React.ComponentType<{ className?: string }>> = {
  warn: ExclamationTriangleIcon,
  bad: ExclamationTriangleIcon,
  ok: CheckCircleIcon,
  accent: ShieldCheckIcon,
  info: InformationCircleIcon,
};

/**
 * A soft, tinted notice with an icon, a bold line, a sentence, and an optional
 * action on the right — verification, consent, what the office is waiting on.
 */
export default function Banner({
  tone = "info", title, children, action, icon, className,
}: {
  tone?: Tone;
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
}) {
  const Icon = icon ?? DEFAULT_ICON[tone];
  return (
    <div className={cn("banner", `banner-${tone}`, className)} role={tone === "bad" || tone === "warn" ? "status" : undefined}>
      <span aria-hidden className="banner-icon">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-[15px] font-bold text-ink-1">{title}</p>
        {children ? <div className="mt-1 text-sm text-ink-2">{children}</div> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2 self-center">{action}</div> : null}
    </div>
  );
}
