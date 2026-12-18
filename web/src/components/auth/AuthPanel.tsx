import {
  ArrowPathIcon,
  BellAlertIcon,
  DocumentCheckIcon,
  HeartIcon,
  LockClosedIcon,
  PresentationChartBarIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";

import type { Role } from "@/Hooks/useSession";
import BrandMark from "@/layout/BrandMark";
import type { PublicSiteResp, TestimonialResp } from "@/networking/types";

/**
 * The promise beside the form, which changes with the role.
 *
 * "The panel on the left changes with the role, so the promise matches who is
 * reading it." A teacher and a principal want opposite things from this page, and
 * one shared set of bullets would be wrong for both.
 *
 * No hooks and no state, so it renders anywhere — the forms that hold it are
 * client components because they switch the role in place.
 */
type Icon = typeof DocumentCheckIcon;

/** The heading is split so one word can carry the italic accent. The three
 *  parts read as one sentence in the page text — the end-to-end suites look for
 *  it whole. */
const COPY: Record<Role, { heading: [string, string, string]; lead: string; points: { Icon: Icon; text: string }[] }> = {
  teacher: {
    heading: ["Your next post, ", "without", " the cold calling"],
    lead: "One profile, and you only see vacancies you actually qualify for.",
    points: [
      { Icon: DocumentCheckIcon, text: "Upload your CV and certificates once — verified by our office and reused for every application." },
      { Icon: PresentationChartBarIcon, text: "Demo class topic and grade given in advance, the moment the date is fixed." },
      { Icon: BellAlertIcon, text: "A notification the moment a vacancy in your subject opens." },
    ],
  },
  student: {
    heading: ["A tutor who actually comes, ", "and keeps coming", ""],
    lead: "Say what you need. Teachers near you ask to take it, and you choose.",
    points: [
      { Icon: DocumentCheckIcon, text: "Every teacher's certificates are checked by our office before you ever meet them." },
      { Icon: LockClosedIcon, text: "Your address and phone number are never shown — only the class and your area." },
      { Icon: HeartIcon, text: "You accept who you like. Nobody can message you until you do." },
    ],
  },
  school: {
    heading: ["Screened teachers, ", "not", " a stack of CVs"],
    lead: "Post a vacancy and read applicants whose documents our office has already checked.",
    points: [
      { Icon: ShieldCheckIcon, text: "Degrees, B.Ed, CTET and experience letters verified before you meet anyone." },
      { Icon: PresentationChartBarIcon, text: "Book the demo class from your dashboard — the teacher sees the date immediately." },
      { Icon: ArrowPathIcon, text: "Replacement within the same academic session if a placement does not work out." },
    ],
  },
  staff: {
    heading: ["The ", "office", ""],
    lead: "Vacancies, applications, teachers and the website — all from here.",
    points: [
      { Icon: ShieldCheckIcon, text: "Sign in with the number the office registered." },
    ],
  },
};

/** What the panel needs from the public site settings: the brand, the year it
 *  started, and one real testimonial per side. Fetched by the page on the
 *  server and passed down — a quote is the client's words, never ours. */
export interface AuthSite {
  brand: string;
  since: number | null;
  quotes: { teacher: TestimonialResp | null; school: TestimonialResp | null };
}

export function authSiteFrom(site: PublicSiteResp | null): AuthSite {
  const published = (site?.testimonials ?? []).filter((t) => t.is_published !== false && t.quote);
  return {
    brand: site?.settings.brand_name || "Jeewan Sir",
    since: site?.settings.established_year ?? null,
    quotes: {
      teacher: published.find((t) => t.side === "teacher") ?? null,
      school: published.find((t) => t.side === "institution") ?? null,
    },
  };
}

export default function AuthPanel({ role, site }: { role: Role; site?: AuthSite }) {
  const copy = COPY[role];
  const brand = site?.brand || "Jeewan Sir";
  const quote = role === "teacher" ? site?.quotes.teacher : role === "school" ? site?.quotes.school : null;
  const by = quote
    ? [quote.author, [quote.author_role, quote.institution].filter(Boolean).join(", ")].filter(Boolean).join(" · ")
    : "";

  return (
    <aside className="relative isolate hidden flex-col overflow-hidden bg-deep px-12 py-10 text-white lg:flex">
      {/* The glow and the ruled lines, as in the demo. Decoration only. */}
      <span
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(700px 420px at 100% 0%, color-mix(in oklab, var(--accent) 26%, transparent), transparent 60%), radial-gradient(500px 400px at 0% 100%, rgb(255 255 255 / 6%), transparent 60%)",
        }}
      />
      <span
        aria-hidden
        className="absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0 39px, rgb(255 255 255 / 5%) 39px 40px)",
          maskImage: "linear-gradient(to bottom, #000, transparent 75%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000, transparent 75%)",
        }}
      />

      <Link href="/" className="flex w-fit items-center gap-3">
        <BrandMark brand={brand} light />
        <span className="font-display text-[22px] font-semibold leading-none tracking-[-0.015em]">{brand}</span>
      </Link>

      <h2 className="mt-auto max-w-[460px] pt-12 font-display text-[clamp(2rem,1.4rem+1.6vw,2.8rem)] font-semibold leading-[1.08] tracking-[-0.022em]">
        {copy.heading[0]}
        <em className="hl">{copy.heading[1]}</em>
        {copy.heading[2]}
      </h2>
      <p className="mt-4 max-w-[440px] text-[16.5px] leading-relaxed text-white/75">{copy.lead}</p>

      <ul className="mt-8 grid max-w-[460px] gap-4">
        {copy.points.map(({ Icon, text }) => (
          <li key={text} className="grid grid-cols-[40px_1fr] items-start gap-3.5 text-[15px] leading-normal text-white/85">
            <span
              aria-hidden
              className="grid h-10 w-10 place-items-center rounded-[13px] border border-white/12 bg-white/8 text-[color-mix(in_oklab,var(--accent)_65%,#fff)]"
            >
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="pt-2">{text}</span>
          </li>
        ))}
      </ul>

      {quote ? (
        <figure className="mt-10 max-w-[460px] rounded-[18px] border border-white/10 bg-white/6 px-[18px] py-4">
          <blockquote className="font-display text-base font-medium italic leading-[1.4]">{quote.quote}</blockquote>
          {by ? <figcaption className="mt-1.5 text-[12.5px] text-white/60">{by}</figcaption> : null}
        </figure>
      ) : null}

      <p className="mt-auto pt-8 text-[12.5px] text-white/45">
        Teacher &amp; faculty recruitment{site?.since ? ` · since ${site.since}` : ""}
      </p>
    </aside>
  );
}
