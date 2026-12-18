import Link from "next/link";

import { cn } from "@/lib/cn";

/**
 * The navy band that opens the inner pages (About, Contact, Tuition). A
 * Fraunces heading with its accent word, a lede, optional actions, and an
 * optional right-hand column.
 */
export default function PageHero({
  eyebrow, title, lede, actions, aside, crumb, center = false,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  actions?: React.ReactNode;
  aside?: React.ReactNode;
  /** The page's own name, for the "Home / …" breadcrumb. */
  crumb?: string;
  center?: boolean;
}) {
  return (
    <section className="s-band s-on-deep s-page-hero">
      <div className={cn("s-wrap", aside ? "s-inst-grid items-center" : null)}>
        <div className={cn(center ? "mx-auto max-w-3xl text-center" : "max-w-3xl")}>
          {crumb ? (
            <nav aria-label="Breadcrumb" className={cn("mb-6 flex gap-2 text-[13.5px] font-semibold text-deep-ink/60", center && "justify-center")}>
              <Link href="/" className="hover:text-deep-ink">Home</Link>
              <span aria-hidden>/</span>
              <span aria-current="page">{crumb}</span>
            </nav>
          ) : null}
          {eyebrow ? <span className="eyebrow eyebrow-rule">{eyebrow}</span> : null}
          <h1 className={cn("s-display s-h1-sm", eyebrow && "mt-4")}>{title}</h1>
          {lede ? <div className={cn("s-lede mt-[18px]", center ? "mx-auto max-w-2xl" : "max-w-2xl")}>{lede}</div> : null}
          {actions ? <div className={cn("s-band-cta", center && "justify-center")}>{actions}</div> : null}
        </div>
        {aside ? <div>{aside}</div> : null}
      </div>
    </section>
  );
}
