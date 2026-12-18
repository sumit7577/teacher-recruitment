import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

import AuthPanel, { type AuthSite } from "@/components/auth/AuthPanel";
import type { Role } from "@/Hooks/useSession";
import BrandMark from "@/layout/BrandMark";
import { cn } from "@/lib/cn";

/**
 * The frame every auth screen shares: the navy promise on the left (desktop
 * only), the form centred on paper on the right. `wide` is for the profile
 * steps, which hold more fields than a phone and a password.
 */
export default function AuthShell({
  role, site, wide = false, children,
}: {
  role: Role;
  site?: AuthSite;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[minmax(420px,44%)_1fr]">
      <AuthPanel role={role} site={site} />
      <main className="flex min-w-0 flex-col items-center justify-center px-5 pt-7 pb-10 sm:px-8">
        <div className={cn("grid w-full grid-cols-[minmax(0,1fr)] gap-[22px]", wide ? "max-w-[560px]" : "max-w-[440px]")}>
          {children}
        </div>
      </main>
    </div>
  );
}

/** "← Back to the website", quiet, above everything else. */
export function BackLink({ href = "/", children = "Back to the website" }: { href?: string; children?: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-1.5 text-[13.5px] font-semibold text-ink-3 hover:text-ink-1"
    >
      <ArrowLeftIcon aria-hidden className="h-4 w-4" />
      {children}
    </Link>
  );
}

/**
 * The mark, the big title and the line under it.
 *
 * The mark carries most of its weight on a phone, where the panel is hidden and
 * the page would otherwise open on a bare form with nothing saying whose it is.
 * `mark="phone"` keeps it to phones, where the panel beside it already says so.
 */
export function AuthHead({
  title, sub, brand = "Jeewan Sir", mark = "always",
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  brand?: string;
  mark?: "always" | "phone" | "none";
}) {
  return (
    <div className="grid gap-2">
      {mark !== "none" ? (
        <BrandMark
          brand={brand}
          // Navy on near-black disappears; in dark mode the tile turns light.
          className={cn("mb-2.5 dark:bg-ink-1 dark:text-paper", mark === "phone" && "lg:hidden")}
        />
      ) : null}
      <h1 className="font-display text-[clamp(1.9rem,1.6rem+1vw,2.4rem)] font-semibold leading-[1.08] tracking-[-0.022em] text-ink-1">
        {title}
      </h1>
      {sub ? <p className="text-[15px] leading-relaxed text-ink-2">{sub}</p> : null}
    </div>
  );
}

/** The raised white box the fields sit in. */
export function AuthBox({
  className, children, ...props
}: React.FormHTMLAttributes<HTMLFormElement> & { className?: string }) {
  return (
    <form
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-4 rounded-3xl border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6",
        className,
      )}
      {...props}
    >
      {children}
    </form>
  );
}

/** The progress line above a multi-step signup — "1. Account  2. About your
 *  teaching  3. Documents". Steps past the current one are greyed, not hidden,
 *  so nobody is surprised by the next screen. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex gap-1.5" aria-label="Steps">
      {steps.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? "step" : undefined}
          className={cn(
            "grid flex-1 gap-[7px] text-[11.5px] font-bold leading-tight",
            i === current ? "text-ink-1" : "text-ink-3",
          )}
        >
          <span aria-hidden className={cn("h-1 rounded-full", i <= current ? "bg-accent" : "bg-line")} />
          <span>
            {i + 1}. {label}
          </span>
        </li>
      ))}
    </ol>
  );
}
