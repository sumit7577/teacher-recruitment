import {
  AcademicCapIcon,
  ArrowRightIcon,
  BuildingLibraryIcon,
  ChatBubbleOvalLeftEllipsisIcon,
  HomeIcon,
  PhoneIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";

import Accent from "@/components/site/Accent";
import Closer from "@/components/site/Closer";
import FaqSection from "@/components/site/FaqSection";
import HeroVisual from "@/components/site/HeroVisual";
import HomeSearch from "@/components/site/HomeSearch";
import InstitutionBand from "@/components/site/InstitutionBand";
import { shortPost } from "@/components/site/levels";
import PostLadder from "@/components/site/PostLadder";
import StatsBand from "@/components/site/StatsBand";
import StoriesSection from "@/components/site/StoriesSection";
import TeacherJourney from "@/components/site/TeacherJourney";
import VacancyCard from "@/components/site/VacancyCard";
import { cn } from "@/lib/cn";
import { serverGet, serverGetData } from "@/networking/server";
import type { Paginated, PublicSiteResp, SiteSettings, VacancyCard as Vacancy, VacancyFacets } from "@/networking/types";

/**
 * Home.
 *
 * Server-rendered in one pass: the three fetches below run in parallel and the
 * page ships as HTML, which is the whole point of putting the marketing site on
 * Next rather than in the client bundle.
 *
 * Every number on this page is live. "47 vacancies" printed over an empty board
 * is the worst possible first impression, and a hard-coded figure becomes that
 * the first week nobody updates it. Every section with nothing to show is left
 * out rather than shown empty.
 */
export default async function HomePage() {
  const [site, facets, featured] = await Promise.all([
    serverGetData<PublicSiteResp>("/v1/public/site/", { revalidate: 300 }),
    serverGetData<VacancyFacets>("/v1/public/vacancies/filters/", { revalidate: 120 }),
    serverGet<Paginated<Vacancy>>("/v1/public/vacancies/?only=featured", { revalidate: 120 }),
  ]);

  const settings = site?.settings ?? null;
  const live = site?.live_vacancies ?? 0;
  const cities = facets?.city ?? [];
  const cards = (featured?.results ?? []).slice(0, 6);
  const headline = settings?.about_heading?.trim() || "The right teacher, before the session starts.";

  // "Popular" searches are what the board actually has most of — the three
  // biggest subjects and the two biggest posts — so a chip never leads nowhere.
  const popularSubjects = [...(facets?.subject ?? [])].sort((a, b) => b.count - a.count).slice(0, 3);
  const popularPosts = [...(facets?.post ?? [])]
    .filter((post) => post.value !== "non_teaching" && post.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 2);

  return (
    <>
      {/* ── hero ─────────────────────────────────────────────────────────── */}
      <section className="s-hero">
        <div className="s-wrap s-hero-grid">
          <div>
            {live > 0 ? (
              <span className="s-pill-live">
                <span aria-hidden className="s-live-dot" />
                <span>
                  <b className="tabular-nums">{live}</b> verified {live === 1 ? "vacancy" : "vacancies"} open
                </span>
              </span>
            ) : null}
            <h1 className="s-display s-h1">
              <Accent text={headline} underline />
            </h1>
            <p className="s-lede">
              {settings?.tagline ||
                "Pre-primary to principal. Qualifications verified, demo classes arranged, and the post filled before the session starts."}
            </p>

            <HomeSearch cities={cities} />

            {popularSubjects.length || popularPosts.length ? (
              <nav className="s-popular" aria-label="Popular searches">
                <span>Popular:</span>
                {popularSubjects.map((subject) => (
                  <Link key={`s-${subject.value}`} href={`/jobs?subject=${encodeURIComponent(subject.value)}`}>
                    {subject.value}
                  </Link>
                ))}
                {popularPosts.map((post) => (
                  <Link key={`p-${post.value}`} href={`/jobs?post=${post.value}`}>
                    {shortPost(post.label ?? post.value)}
                  </Link>
                ))}
              </nav>
            ) : null}
          </div>

          <HeroVisual since={settings?.established_year ?? null} />
        </div>
      </section>

      {/* ── numbers + who we hire for ────────────────────────────────────── */}
      <StatsBand
        stats={settings?.stats ?? []}
        institutions={(featured?.results ?? []).map((vacancy) => vacancy.institution)}
      />

      {/* ── three ways in ────────────────────────────────────────────────── */}
      <section className="s-section" aria-labelledby="ways-heading">
        <div className="s-wrap">
          <div className="s-sec-head">
            <div>
              <span className="eyebrow eyebrow-rule">Start here</span>
              <h2 id="ways-heading" className="s-display s-h2 text-ink-1">
                One office. <em className="hl">Three</em> ways in.
              </h2>
            </div>
            <p className="s-lede max-w-[420px]">
              Whether you teach, hire, or need a tutor at home — every teacher you meet through us has had
              their certificates checked first.
            </p>
          </div>
          <div className="s-aud">
            <Link href="/jobs" className="s-tile s-tile-teacher">
              <span aria-hidden className="s-tile-n">01</span>
              <span aria-hidden className="s-tile-ico"><AcademicCapIcon /></span>
              <h3 className="s-display">I’m a teacher</h3>
              <p>
                One profile, matched on what you hold — B.Ed, CTET, NET, PhD. Apply in a tap; the demo-class
                topic arrives in the app.
              </p>
              <ul>
                <li className="chip">PRT → Principal</li>
                <li className="chip">Matched on qualification</li>
              </ul>
              <span className="s-tile-go">Find teaching jobs <ArrowRightIcon aria-hidden /></span>
            </Link>
            <Link href="/institutions" className="s-tile s-tile-inst">
              <span aria-hidden className="s-tile-n">02</span>
              <span aria-hidden className="s-tile-ico"><BuildingLibraryIcon /></span>
              <h3 className="s-display">I’m hiring</h3>
              <p>
                Tell us the post. Get a shortlist with documents already verified and the demo class
                arranged.
              </p>
              <ul>
                <li className="chip">Schools</li>
                <li className="chip">Colleges</li>
                <li className="chip">Coaching</li>
              </ul>
              <span className="s-tile-go">How it works for institutions <ArrowRightIcon aria-hidden /></span>
            </Link>
            <Link href="/tuition" className="s-tile s-tile-parent">
              <span aria-hidden className="s-tile-n">03</span>
              <span aria-hidden className="s-tile-ico"><HomeIcon /></span>
              <h3 className="s-display">I need a tutor</h3>
              <p>
                Post what your child needs. Verified teachers nearby ask to take it — and you choose who to
                speak to. Nothing is public.
              </p>
              <ul>
                <li className="chip">Class 1–12</li>
                <li className="chip">Your consent first</li>
              </ul>
              <span className="s-tile-go">Find a home tutor <ArrowRightIcon aria-hidden /></span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── featured vacancies ───────────────────────────────────────────── */}
      {cards.length ? (
        <section className="s-section pt-0" aria-labelledby="open-heading">
          <div className="s-wrap">
            <div className="s-sec-head mb-6">
              <div>
                <span className="eyebrow eyebrow-rule">Open now</span>
                <h2 id="open-heading" className="s-display s-h2 text-ink-1">
                  Vacancies, <em className="hl">verified</em> before they’re listed.
                </h2>
              </div>
              <Link href="/jobs" className="btn btn-outline">
                See all{live ? <span className="tabular-nums"> {live}</span> : null}
                <ArrowRightIcon aria-hidden className="h-4 w-4" />
              </Link>
            </div>
            <div
              className={cn(
                "grid grid-cols-1 gap-4 md:grid-cols-2",
                cards.length === 4 ? "xl:grid-cols-4" : "lg:grid-cols-3",
              )}
            >
              {cards.map((vacancy) => (
                <VacancyCard key={vacancy.id} vacancy={vacancy} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ── the post ladder ──────────────────────────────────────────────── */}
      <PostLadder facets={facets} />

      {/* ── for teachers ─────────────────────────────────────────────────── */}
      <TeacherJourney steps={site?.process ?? []} />

      {/* ── for institutions ─────────────────────────────────────────────── */}
      <InstitutionBand steps={site?.process ?? []} id="institutions" />

      {/* ── placements, the quotes, then the questions they raise ────────── */}
      <StoriesSection stories={site?.stories ?? []} testimonials={site?.testimonials ?? []} />

      <FaqSection faqs={site?.faqs ?? []} aside={<AskTheOffice settings={settings} />} />

      <Closer />
    </>
  );
}

/** The card under the FAQ heading. Only the ways in that the panel has filled. */
function AskTheOffice({ settings }: { settings: SiteSettings | null }) {
  return (
    <div className="s-help">
      <b>Not here? Ask the office.</b>
      <p>
        {settings?.office_hours ? `${settings.office_hours}. ` : ""}
        Someone who places teachers for a living picks up.
      </p>
      <div className="flex flex-wrap gap-2">
        {settings?.phone ? (
          <a href={`tel:${settings.phone}`} className="btn btn-deep btn-sm">
            <PhoneIcon aria-hidden className="h-4 w-4" />
            Call the office
          </a>
        ) : (
          <Link href="/contact" className="btn btn-deep btn-sm">
            <PhoneIcon aria-hidden className="h-4 w-4" />
            Contact the office
          </Link>
        )}
        {settings?.whatsapp ? (
          <a
            href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
            className="btn btn-outline btn-sm"
            rel="noopener noreferrer"
            target="_blank"
          >
            <ChatBubbleOvalLeftEllipsisIcon aria-hidden className="h-4 w-4" />
            WhatsApp
          </a>
        ) : null}
      </div>
    </div>
  );
}
