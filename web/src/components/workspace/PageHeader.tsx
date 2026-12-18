import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

/**
 * The top of every workspace screen: a large Fraunces title, one line of what
 * the screen is for, and its primary actions on the right.
 *
 * `back` is for detail screens — "← Back to vacancies" above the title.
 */
export default function PageHeader({
  title, sub, actions, eyebrow, back,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: string;
  back?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-2">
      <div className="min-w-0 max-w-2xl">
        {back ? (
          <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-accent hover:underline">
            <ArrowLeftIcon aria-hidden className="h-4 w-4" />
            {back.label}
          </Link>
        ) : null}
        {eyebrow ? <p className="eyebrow mb-2.5">{eyebrow}</p> : null}
        <h1 className="font-display text-[clamp(1.75rem,1.4rem+1.2vw,2.35rem)] font-semibold leading-[1.08] text-ink-1">
          {title}
        </h1>
        {sub ? <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
