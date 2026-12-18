import { BellIcon, MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { Metadata } from "next";
import Link from "next/link";

import BoardSearch from "@/components/site/BoardSearch";
import { BoardProvider, BoardResults, FiltersButton } from "@/components/site/BoardContext";
import JobFilters from "@/components/site/JobFilters";
import JobPager from "@/components/site/JobPager";
import JobSort from "@/components/site/JobSort";
import { LEVEL, shortPost, TYPE_TAB, TYPE_TITLE } from "@/components/site/levels";
import VacancyCard from "@/components/site/VacancyCard";
import { serverGet, serverGetData } from "@/networking/server";
import type { Paginated, VacancyCard as Vacancy, VacancyFacets } from "@/networking/types";

type Search = Record<string, string | string[] | undefined>;

const KEYS = [
  "city", "post", "institution_type", "board", "subject",
  "experience", "qualification", "salary_min", "q", "sort", "only", "page",
];

/**
 * The vacancy board.
 *
 * Server-rendered from the URL's query string, which is what makes a filtered
 * board indexable AND shareable — most teachers arrive from a WhatsApp link, and
 * that link has to carry the filter.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Search>;
}): Promise<Metadata> {
  const params = await searchParams;
  // Labels, not the raw slug. `?post=pgt` was producing the title "Teaching jobs
  // — pgt", which is what Google shows and what a teacher reads in a WhatsApp
  // preview. The facets fetch is the same one the page itself makes, so Next
  // dedupes it within the request rather than calling twice.
  const facets = await serverGetData<VacancyFacets>("/v1/public/vacancies/filters/", {
    revalidate: 300,
  });
  const post = one(params.post);
  // The taxonomy label is written for a form ("PGT — Post Graduate Teacher");
  // in a title the part before the dash is the whole point, and the full label
  // produces "Teaching jobs — PGT — Post Graduate Teacher, Lucknow".
  const postLabel = (
    facets?.taxonomy.posts.find((entry) => entry.value === post)?.label ?? post.toUpperCase()
  ).split("—")[0].trim();
  const parts = [post ? postLabel : "", one(params.subject), one(params.city)].filter(Boolean);
  const title = parts.length ? `Teaching jobs — ${parts.join(", ")}` : "Teaching jobs";
  return {
    title,
    description:
      "Verified teaching vacancies in schools, colleges and universities. Filter by city, post and institution.",
    // A filtered board is a near-duplicate of the unfiltered one as far as Google
    // is concerned, so every variant points at the canonical board. Without this
    // the same twelve vacancies compete with themselves across dozens of URLs.
    alternates: { canonical: "/jobs" },
  };
}

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

/** `/jobs` with `params`, one key changed (or removed), and the page reset. */
function hrefWith(params: Record<string, string>, key: string, value: string | null): string {
  const next = new URLSearchParams(params);
  if (value) next.set(key, value);
  else next.delete(key);
  next.delete("page");
  const qs = next.toString();
  return `/jobs${qs ? `?${qs}` : ""}`;
}

export default async function JobsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = await searchParams;
  // The current query as plain strings — handed to every control on the board,
  // so none of them has to read `useSearchParams()`.
  const params: Record<string, string> = {};
  for (const key of KEYS) {
    const value = one(raw[key]);
    if (value) params[key] = value;
  }
  const query = new URLSearchParams(params);

  const [facets, board] = await Promise.all([
    serverGetData<VacancyFacets>("/v1/public/vacancies/filters/", { revalidate: 120 }),
    serverGet<Paginated<Vacancy>>(
      `/v1/public/vacancies/${query.toString() ? `?${query}` : ""}`,
      { revalidate: 60 },
    ),
  ]);

  const results = board?.results ?? [];
  const count = board?.count ?? 0;
  const page = Number(params.page || 1) || 1;
  const type = params.institution_type ?? "";
  const heading = TYPE_TITLE[type] ?? "Teaching jobs";

  // The institution-type tabs: every type the board has, plus the chosen one
  // even when it is empty (the nav's "Coaching Jobs" lands here).
  const typeCount = (value: string) => facets?.institution_type.find((entry) => entry.value === value)?.count ?? 0;
  const types = (facets?.taxonomy.institutions ?? []).filter((entry) => typeCount(entry.value) > 0 || entry.value === type);

  // The active filters, as chips that remove themselves. Links, so they work
  // before the page has hydrated and are plain soft navigations after.
  const label = (list: { value: string; label: string }[] | undefined, value: string) =>
    list?.find((entry) => entry.value === value)?.label ?? value;
  const chips: { key: string; text: string }[] = [];
  if (params.q) chips.push({ key: "q", text: `“${params.q}”` });
  if (params.post) chips.push({ key: "post", text: LEVEL[params.post]?.name ?? shortPost(label(facets?.taxonomy.posts, params.post)) });
  if (params.subject) chips.push({ key: "subject", text: params.subject });
  if (params.city) chips.push({ key: "city", text: params.city });
  if (params.board) chips.push({ key: "board", text: label(facets?.taxonomy.boards, params.board) });
  if (params.experience) chips.push({ key: "experience", text: label(facets?.taxonomy.experience, params.experience) });
  if (params.qualification) chips.push({ key: "qualification", text: label(facets?.taxonomy.qualifications, params.qualification) });
  if (params.salary_min) chips.push({ key: "salary_min", text: `From ₹${params.salary_min} LPA` });
  const clearHref = type ? `/jobs?institution_type=${encodeURIComponent(type)}` : "/jobs";

  return (
    <BoardProvider>
      <section className="s-board-head">
        <div className="s-wrap">
          <nav className="s-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden>/</span>
            {type ? (
              <>
                <Link href="/jobs">Teaching jobs</Link>
                <span aria-hidden>/</span>
                <span aria-current="page">{heading}</span>
              </>
            ) : (
              <span aria-current="page">Teaching jobs</span>
            )}
          </nav>
          <div className="s-board-title">
            <h1 className="s-display">{heading}</h1>
            <p>
              <span aria-hidden className="s-live-dot" />
              <span>
                {count === 0 ? (
                  "No vacancies match what you have chosen."
                ) : (
                  <>
                    <b className="tabular-nums text-ink-1">{count}</b> {count === 1 ? "vacancy" : "vacancies"}, verified
                    before listing.
                  </>
                )}
              </span>
            </p>
          </div>

          <BoardSearch key={`${params.q ?? ""}|${params.city ?? ""}`} params={params} cities={facets?.city ?? []} />

          {facets ? (
            <nav className="s-vtabs overflow-x-auto" aria-label="Institution type">
              <Link href={hrefWith(params, "institution_type", null)} className="s-vtab" aria-current={!type ? "page" : undefined} scroll={false} replace>
                All <span className="s-vtab-n">{facets.total}</span>
              </Link>
              {types.map((entry) => (
                <Link
                  key={entry.value}
                  href={hrefWith(params, "institution_type", entry.value)}
                  className="s-vtab"
                  aria-current={type === entry.value ? "page" : undefined}
                  scroll={false}
                  replace
                >
                  {TYPE_TAB[entry.value] ?? entry.label}
                  <span className="s-vtab-n">{typeCount(entry.value)}</span>
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      </section>

      <section className="s-wrap s-board">
        <JobFilters facets={facets} params={params} count={count} />

        <div>
          <div className="s-results-h">
            <div className="flex flex-wrap items-center gap-2.5">
              <FiltersButton active={chips.length} />
              <span className="s-count" aria-live="polite">
                <b className="tabular-nums">{count}</b> {count === 1 ? "vacancy" : "vacancies"}
                {results.length && count > results.length ? (
                  <span className="text-ink-3"> · showing {results.length}</span>
                ) : null}
              </span>
            </div>
            <JobSort params={params} />
          </div>

          {chips.length ? (
            <div className="s-achips">
              {chips.map((chip) => (
                <Link
                  key={chip.key}
                  href={hrefWith(params, chip.key, null)}
                  className="s-achip"
                  aria-label={`Remove ${chip.text}`}
                  scroll={false}
                  replace
                >
                  <span>{chip.text}</span>
                  <XMarkIcon aria-hidden />
                </Link>
              ))}
              <Link href={clearHref} className="s-linkbtn ml-1" scroll={false} replace>
                Clear all
              </Link>
            </div>
          ) : null}

          <BoardResults>
            {results.length ? (
              <>
                <div className="s-vlist">
                  {results.map((vacancy, index) => (
                    <BoardRow key={vacancy.id} vacancy={vacancy} alertAfter={index === 3 && results.length > 4} />
                  ))}
                </div>
                <JobPager page={page} count={count} params={params} />
              </>
            ) : (
              <div className="s-empty">
                <span aria-hidden className="s-f-ico"><MagnifyingGlassIcon /></span>
                <h2 className="s-display">Nothing matches — yet</h2>
                <p>
                  Try clearing the city or the post. New vacancies are added through the week, and the app
                  notifies you the moment one in your subject opens.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <Link href="/jobs" className="btn btn-deep">Clear filters</Link>
                  <Link href="/register?as=teacher" className="btn btn-outline">Turn on alerts</Link>
                </div>
              </div>
            )}
          </BoardResults>
        </div>
      </section>
    </BoardProvider>
  );
}

/** One result, and — after the fourth — the "get alerts" card. */
function BoardRow({ vacancy, alertAfter }: { vacancy: Vacancy; alertAfter: boolean }) {
  return (
    <>
      <VacancyCard vacancy={vacancy} variant="row" />
      {alertAfter ? (
        <div className="s-inline-alert">
          <span aria-hidden className="s-f-ico"><BellIcon /></span>
          <div>
            <b>Not seeing your subject?</b>
            <small>Register once and the app tells you the day a matching post goes up.</small>
          </div>
          <Link href="/register?as=teacher" className="btn btn-accent btn-sm">Get alerts</Link>
        </div>
      ) : null}
    </>
  );
}
