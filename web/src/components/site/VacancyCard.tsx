import {
  AcademicCapIcon,
  ArrowRightIcon,
  BuildingLibraryIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";

import Avatar from "@/components/common/Avatar";
import { cn } from "@/lib/cn";
import type { VacancyCard as Vacancy } from "@/networking/types";

/**
 * One vacancy, as a card (the Home grid, the teacher workspace, the vacancy-form
 * preview) or as a wide `row` (the board).
 *
 * Qualification sits ABOVE salary, deliberately — "it is the first thing on every
 * vacancy card, because it is the first thing that disqualifies someone". Every
 * reordering of this card has to keep that.
 *
 * A server component: the board is server-rendered for Google, so the card must
 * not need the browser. It is also rendered inside the workspaces (light and
 * dark), so it uses tokens and Tailwind only — never a class from site.css, which
 * only the public site loads.
 */
export default function VacancyCard({
  vacancy, href, variant = "card",
}: {
  vacancy: Vacancy;
  href?: string;
  variant?: "card" | "row";
}) {
  const link = href ?? `/jobs/${vacancy.id}`;
  const posted = postedAgo(vacancy.published_at);
  const disclosed = Boolean(vacancy.salary_min_lpa) && !/^not\b/i.test(vacancy.salary);

  const flags = (
    <>
      {vacancy.is_urgent ? <span className="chip chip-bad chip-dot">Urgent</span> : null}
      {vacancy.is_new ? <span className="chip chip-ok chip-dot">New</span> : null}
    </>
  );

  const salary = (
    <b className={cn("tabular-nums tracking-[-0.01em]", disclosed ? "text-base font-extrabold text-ink-1" : "text-[14.5px] font-semibold text-ink-3")}>
      {vacancy.salary}
    </b>
  );

  const qualification = vacancy.qualification ? (
    <span className="qual">
      <AcademicCapIcon aria-hidden className="h-[17px] w-[17px] shrink-0" />
      <span className="min-w-0">{vacancy.qualification}</span>
    </span>
  ) : null;

  if (variant === "row") {
    const chips = [
      vacancy.post_label ? shortPost(vacancy.post_label) : "",
      vacancy.experience_label,
      vacancy.subject,
      vacancy.grades,
      vacancy.openings > 1 ? `${vacancy.openings} openings` : "",
    ].filter(Boolean);

    return (
      <Link
        href={link}
        className="card group grid grid-cols-[46px_minmax(0,1fr)] gap-x-4 gap-y-3.5 rounded-[22px] p-5 md:grid-cols-[52px_minmax(0,1fr)_auto] md:gap-x-5 md:gap-y-4 md:px-6 md:py-[22px]"
      >
        <Logo vacancy={vacancy} large />

        <div className="grid min-w-0 gap-[9px]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
            <h3 className="font-display text-[clamp(1.15rem,1.08rem+0.3vw,1.32rem)] font-semibold leading-[1.2] tracking-[-0.015em] text-ink-1 group-hover:text-accent-text">
              {vacancy.title}
            </h3>
            {flags}
          </div>
          <p className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm font-medium leading-[1.3] text-ink-2">
            <span className="inline-flex min-w-0 items-center gap-[5px]">
              <BuildingLibraryIcon aria-hidden className="h-[15px] w-[15px] shrink-0 text-ink-3" />
              {vacancy.institution}
            </span>
            <span className="inline-flex items-center gap-[5px]">
              <MapPinIcon aria-hidden className="h-[15px] w-[15px] shrink-0 text-ink-3" />
              {vacancy.city}
            </span>
            {vacancy.board_label ? <span>{vacancy.board_label}</span> : null}
          </p>
          {/* Qualification first. */}
          {qualification}
          {chips.length ? (
            <div className="flex flex-wrap gap-1.5">
              {chips.map((chip) => (
                <span key={chip} className="chip">{chip}</span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="col-span-full flex items-center justify-between gap-3 border-t border-dashed border-line pt-3.5 md:col-span-1 md:min-w-[170px] md:flex-col md:items-end md:border-0 md:pt-0 md:text-right">
          <div className="min-w-0">
            <span className="block">{salary}</span>
            {vacancy.salary_note || posted ? (
              <small className="mt-0.5 block text-[12.5px] font-medium text-ink-3">{vacancy.salary_note || posted}</small>
            ) : null}
          </div>
          <span className="btn btn-deep btn-sm shrink-0">
            View
            <ArrowRightIcon aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-[3px]" />
          </span>
        </div>
      </Link>
    );
  }

  const extra = [vacancy.salary_note, vacancy.experience_label, vacancy.grades, vacancy.openings > 1 ? `${vacancy.openings} openings` : ""]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link href={link} className="card group flex flex-col gap-3.5 rounded-[22px] p-[22px]">
      <div className="flex items-center gap-3">
        <Logo vacancy={vacancy} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-[1.25] text-ink-1">{vacancy.institution}</p>
          <p className="mt-[3px] flex items-center gap-1 text-[13px] font-medium leading-[1.3] text-ink-3">
            <MapPinIcon aria-hidden className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {vacancy.city}
              {vacancy.board_label ? ` · ${vacancy.board_label}` : ""}
            </span>
          </p>
        </div>
      </div>

      <h3 className="font-display text-[clamp(1.2rem,1.1rem+0.3vw,1.34rem)] font-semibold leading-[1.2] tracking-[-0.015em] text-ink-1 group-hover:text-accent-text">
        {vacancy.title}
      </h3>

      {/* Qualification first — above the salary. */}
      {qualification}

      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        {salary}
        {extra ? <small className="text-[13px] font-medium text-ink-3">{extra}</small> : null}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-dashed border-line pt-3.5 text-[13px] font-medium text-ink-3">
        <span className="flex flex-wrap items-center gap-2">
          {flags}
          {posted ? <span>{posted}</span> : <span className="chip">{shortPost(vacancy.post_label || "")}</span>}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-ink-1 group-hover:text-accent-text">
          View
          <ArrowRightIcon aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-[3px]" />
        </span>
      </div>
    </Link>
  );
}

function Logo({ vacancy, large = false }: { vacancy: Vacancy; large?: boolean }) {
  const size = large ? "h-[46px] w-[46px] md:h-[52px] md:w-[52px] md:rounded-[15px] md:text-base" : "h-[46px] w-[46px]";
  if (vacancy.logo) {
    return (
      // An uploaded logo from the API host, which is not known at build time —
      // see next.config.ts on why these few images are a plain <img>.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={vacancy.logo} alt="" className={cn("shrink-0 rounded-[13px] border border-line bg-surface object-contain", size)} />
    );
  }
  return (
    <Avatar
      name={vacancy.institution || vacancy.title}
      initials={vacancy.initials}
      square
      className={cn("rounded-[13px] text-[15px]", size)}
    />
  );
}

/** "PGT — Post Graduate Teacher" → "PGT". */
function shortPost(label: string): string {
  return label.split("—")[0].trim();
}

/** "Posted today", "Posted yesterday", "6 days ago" — or nothing for a draft. */
function postedAgo(iso: string | null): string {
  if (!iso) return "";
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "";
  const now = new Date();
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(now) - day(then)) / 86_400_000);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 60) return `${days} days ago`;
  return `Posted ${then.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
}
