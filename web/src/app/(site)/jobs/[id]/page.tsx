import { ArrowRightIcon, CheckIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Avatar from "@/components/common/Avatar";
import { serverGet } from "@/networking/server";
import type { VacancyDetail } from "@/networking/types";

/**
 * One vacancy, as a page rather than the demo's side panel.
 *
 * A panel cannot be linked to, and a vacancy link is the single most shared thing
 * on this site — it goes into WhatsApp groups. A page also gets its own title,
 * description and JobPosting structured data, which is how it appears in Google's
 * jobs results at all.
 *
 * Laid out from the prototype's drawer: the facts with the qualification first,
 * the post itself, what happens after you apply, and the apply panel — sticky
 * beside the content on a desktop, a sticky bar at the foot on a phone.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const vacancy = await serverGet<VacancyDetail>(`/v1/public/vacancies/${id}/`, { revalidate: 120 });
  if (!vacancy) return { title: "Vacancy not found" };
  return {
    title: `${vacancy.title} — ${vacancy.institution}, ${vacancy.city}`,
    description:
      vacancy.description?.slice(0, 180) ||
      `${vacancy.post_label} vacancy at ${vacancy.institution}, ${vacancy.city}. ${vacancy.qualification}.`,
    alternates: { canonical: `/jobs/${id}` },
  };
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function VacancyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vacancy = await serverGet<VacancyDetail>(`/v1/public/vacancies/${id}/`, { revalidate: 60 });
  if (!vacancy) notFound();

  const applyHref = `/login?as=teacher&next=/teacher/vacancies/${vacancy.id}`;
  const disclosed = Boolean(vacancy.salary_min_lpa) && !/^not\b/i.test(vacancy.salary);
  const posted = formatDate(vacancy.published_at);
  const closes = formatDate(vacancy.closes_on);
  const where = [vacancy.city, vacancy.locality].filter(Boolean).join(", ");

  return (
    <div className="s-wrap pt-9 sm:pt-12">
      <nav className="s-crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden>/</span>
        <Link href="/jobs">Teaching jobs</Link>
        <span aria-hidden>/</span>
        <span aria-current="page" className="min-w-0 truncate">{vacancy.title}</span>
      </nav>

      <div className="s-detail mt-7">
        <article className="min-w-0">
          <div className="flex items-center gap-3">
            {vacancy.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={vacancy.logo} alt="" className="h-[46px] w-[46px] shrink-0 rounded-[13px] border border-line bg-surface object-contain" />
            ) : (
              <Avatar
                name={vacancy.institution || vacancy.title}
                initials={vacancy.initials}
                square
                className="h-[46px] w-[46px] rounded-[13px] text-[15px]"
              />
            )}
            <div className="min-w-0">
              <p className="text-[15px] font-bold leading-[1.3] text-ink-1">{vacancy.institution}</p>
              <p className="text-[13.5px] font-medium text-ink-3">
                {[where, vacancy.board_label, posted ? `Posted ${posted}` : ""].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>

          <h1 className="s-display mt-5">{vacancy.title}</h1>

          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {vacancy.is_urgent ? <span className="chip chip-bad chip-dot">Urgent</span> : null}
            {vacancy.is_new ? <span className="chip chip-ok chip-dot">New</span> : null}
            {vacancy.post_label ? <span className="chip">{vacancy.post_label}</span> : null}
            {vacancy.subject ? <span className="chip">{vacancy.subject}</span> : null}
            {vacancy.institution_label ? <span className="chip">{vacancy.institution_label}</span> : null}
          </div>

          {/* Qualification above salary — the first thing that disqualifies
              someone goes first. */}
          <dl className="kv mt-6">
            {vacancy.qualification ? (
              <div className="kv-full kv-hl s-kv-qual">
                <dt>Qualification required</dt>
                <dd>{vacancy.qualification}</dd>
              </div>
            ) : null}
            <div>
              <dt>Salary</dt>
              <dd className={disclosed ? "tabular-nums" : "text-ink-3"}>{vacancy.salary}</dd>
              {vacancy.salary_note ? <p className="mt-1 text-xs font-medium text-ink-3">{vacancy.salary_note}</p> : null}
            </div>
            <div>
              <dt>Experience</dt>
              <dd>{vacancy.experience_label || "—"}</dd>
            </div>
            <div>
              <dt>Classes</dt>
              <dd>{vacancy.grades || "—"}</dd>
            </div>
            <div>
              <dt>Openings</dt>
              <dd className="tabular-nums">{vacancy.openings}</dd>
            </div>
            {vacancy.board_label ? (
              <div>
                <dt>Board</dt>
                <dd>{vacancy.board_label}</dd>
              </div>
            ) : null}
            <div className={vacancy.board_label ? undefined : "kv-full"}>
              <dt>Location</dt>
              <dd>{[where, vacancy.state].filter(Boolean).join(", ")}</dd>
            </div>
          </dl>

          {vacancy.description ? (
            <section className="s-dsec">
              <h2>About the post</h2>
              <p>{vacancy.description}</p>
            </section>
          ) : null}

          {vacancy.duties?.length ? <Bullets title="What you will teach" items={vacancy.duties} /> : null}
          {vacancy.requirements?.length ? <Bullets title="What they are looking for" items={vacancy.requirements} /> : null}

          {vacancy.demo_class ? (
            <section className="s-dsec">
              <h2>How the selection works</h2>
              <div className="banner banner-accent">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-relaxed text-ink-1">{vacancy.demo_class}</p>
                  <p className="mt-1.5 text-sm text-ink-2">
                    The topic and the grade are fixed in advance. You get both in the app the moment the date
                    is set.
                  </p>
                </div>
              </div>
            </section>
          ) : null}

          <section className="s-dsec">
            <h2>After you apply</h2>
            <ol className="s-mini-pipe">
              <li><i>1</i><div><b>Documents verified</b>Once, by our office — reused for every application.</div></li>
              <li><i>2</i><div><b>Shortlist</b>You hear in the app, not by chasing the school.</div></li>
              <li className="k"><i>3</i><div><b>Demo class</b>Topic and grade sent in advance.</div></li>
              <li><i>4</i><div><b>Interview &amp; offer</b>We coordinate the day and the joining formalities.</div></li>
            </ol>
          </section>

          <div className="s-verified">
            <ShieldCheckIcon aria-hidden />
            <p>This vacancy was confirmed with {vacancy.institution} by our office before it was listed.</p>
          </div>

          {/* The phone's apply bar: sticky to the foot of the screen while the
              vacancy is in view, and gone before the footer. */}
          <div className="s-apply-bar mt-8">
            <Link href={applyHref} className="btn btn-accent btn-lg">
              Apply for this post
              <ArrowRightIcon aria-hidden className="h-4 w-4" />
            </Link>
          </div>
        </article>

        <aside className="s-apply-side" aria-label="Apply">
          <div className="s-apply">
            <div>
              <p className="section-label">Salary</p>
              <p
                className={
                  disclosed
                    ? "mt-1.5 font-display text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-1 tabular-nums"
                    : "mt-1.5 text-base font-semibold text-ink-3"
                }
              >
                {vacancy.salary}
              </p>
              {vacancy.salary_note ? <p className="mt-1 text-[13px] text-ink-3">{vacancy.salary_note}</p> : null}
            </div>
            {vacancy.qualification ? (
              <span className="qual">{vacancy.qualification}</span>
            ) : null}
            <Link href={applyHref} className="btn btn-accent btn-lg w-full">
              Apply for this post
              <ArrowRightIcon aria-hidden className="h-4 w-4" />
            </Link>
            <Link href="/register?as=teacher" className="btn btn-outline w-full">
              Register as a teacher
            </Link>
            <p className="text-[13px] leading-relaxed text-ink-3">
              You apply with your profile — your verified documents go with it.
              {closes ? <> Applications close on <b className="text-ink-2">{closes}</b>.</> : null}
            </p>
          </div>
        </aside>
      </div>

      {/*
        JobPosting structured data. This is what puts a vacancy into Google's jobs
        results rather than only its web results, and it is the single highest-value
        thing on the page for a recruitment site.

        Serialised with JSON.stringify so the backend's own text cannot break out
        of the script tag — a vacancy description containing "</script>" would
        otherwise end it.
      */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "JobPosting",
            title: vacancy.title,
            description: [vacancy.description, ...(vacancy.duties ?? []), ...(vacancy.requirements ?? [])]
              .filter(Boolean)
              .join(" "),
            datePosted: vacancy.published_at,
            validThrough: vacancy.closes_on || undefined,
            employmentType: "FULL_TIME",
            hiringOrganization: { "@type": "Organization", name: vacancy.institution },
            jobLocation: {
              "@type": "Place",
              address: {
                "@type": "PostalAddress",
                addressLocality: vacancy.city,
                addressRegion: vacancy.state || undefined,
                addressCountry: "IN",
              },
            },
            ...(vacancy.salary_min_lpa && !vacancy.salary.startsWith("Not")
              ? {
                  baseSalary: {
                    "@type": "MonetaryAmount",
                    currency: "INR",
                    value: {
                      "@type": "QuantitativeValue",
                      // LPA → the per-year rupee figure Google expects.
                      minValue: Number(vacancy.salary_min_lpa) * 100000,
                      maxValue: Number(vacancy.salary_max_lpa ?? vacancy.salary_min_lpa) * 100000,
                      unitText: "YEAR",
                    },
                  },
                }
              : {}),
          }).replace(/</g, "\\u003c"),
        }}
      />
    </div>
  );
}

function Bullets({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="s-dsec">
      <h2>{title}</h2>
      <ul className="grid gap-2.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <CheckIcon aria-hidden className="mt-1 h-4 w-4 shrink-0 text-accent" />
            <span className="text-[15.5px] leading-relaxed text-ink-2">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
