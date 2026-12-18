"use client";

import { BellIcon, CheckIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";

import { useBoard } from "@/components/site/BoardContext";
import { LEVEL, shortPost } from "@/components/site/levels";
import type { VacancyFacets } from "@/networking/types";

/**
 * The board's filters. "Filtering happens instantly, with no page reload."
 *
 * State lives in the URL rather than in this component, which buys three things a
 * `useState` version cannot: a filtered board is a shareable link (and most
 * teachers arrive from a WhatsApp link), the Back button works, and the results
 * are server-rendered so Google indexes them. The page passes the current query
 * down as `params` — this never reads `useSearchParams()`, so the panel is in
 * the served HTML.
 *
 * Each group holds one value (the API filters on one city, one post…), so a
 * row is a toggle: choosing another replaces it, choosing it again clears it.
 *
 * On a desktop it is a sticky card beside the results. Under 961px the same
 * element is a bottom sheet — a modal dialog while it is open, with Escape,
 * a scrim, scroll lock and focus moved into it.
 */
const FILTER_KEYS = ["city", "post", "board", "experience", "qualification", "q", "subject", "salary_min"];

export default function JobFilters({
  facets, params, count,
}: {
  facets: VacancyFacets | null;
  params: Record<string, string>;
  count: number;
}) {
  const { go, sheetOpen, setSheetOpen } = useBoard();
  const panel = useRef<HTMLElement | null>(null);

  const set = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params);
      if (value) next.set(key, value);
      else next.delete(key);
      // Any filter change invalidates the page number — staying on page 3 of a
      // narrower result set shows an empty board, which reads as "no vacancies".
      next.delete("page");
      go(next);
    },
    [params, go],
  );

  const clearAll = useCallback(() => {
    const next = new URLSearchParams(params);
    for (const key of FILTER_KEYS) next.delete(key);
    next.delete("page");
    go(next);
  }, [params, go]);

  // The sheet behaves as a dialog only while it is open on a phone.
  useEffect(() => {
    if (!sheetOpen) return;
    const returnTo = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const wide = window.matchMedia("(min-width: 961px)");
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSheetOpen(false);
    }
    function onWide() {
      if (wide.matches) setSheetOpen(false);
    }
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      document.body.style.overflow = previous;
      returnTo?.focus?.();
    };
  }, [sheetOpen, setSheetOpen]);

  if (!facets) return null;

  const active = FILTER_KEYS.filter((key) => params[key]).length;
  const tally = (value: string) => facets.post.find((entry) => entry.value === value)?.count ?? 0;
  const cities = facets.city.some((entry) => entry.value === params.city) || !params.city
    ? facets.city
    : [...facets.city, { value: params.city, count: 0 }];
  const boards = facets.taxonomy.boards.filter(
    (board) => params.board === board.value || (facets.board.find((entry) => entry.value === board.value)?.count ?? 0) > 0,
  );

  return (
    <>
      {sheetOpen ? (
        <button type="button" aria-label="Close filters" tabIndex={-1} className="s-scrim" onClick={() => setSheetOpen(false)} />
      ) : null}
      <aside
        id="board-filters"
        ref={panel}
        className="s-filters"
        data-open={sheetOpen ? "true" : "false"}
        aria-label="Filters"
        tabIndex={-1}
        {...(sheetOpen ? { role: "dialog", "aria-modal": true } : {})}
      >
        <div className="s-filters-h">
          <h2 className="s-display">Filters</h2>
          <button type="button" className="s-linkbtn" disabled={!active} onClick={clearAll}>
            Clear all
          </button>
        </div>

        <Group label="Post">
          {facets.taxonomy.posts.map((post) => {
            const n = tally(post.value);
            const selected = params.post === post.value;
            return (
              <Check
                key={post.value}
                label={LEVEL[post.value]?.name ?? shortPost(post.label)}
                sub={LEVEL[post.value]?.grades}
                count={n}
                selected={selected}
                onClick={() => set("post", selected ? "" : post.value)}
              />
            );
          })}
        </Group>

        {cities.length ? (
          <Group label="City">
            {cities.map((city) => {
              const selected = params.city === city.value;
              return (
                <Check
                  key={city.value}
                  label={city.value}
                  count={city.count}
                  selected={selected}
                  onClick={() => set("city", selected ? "" : city.value)}
                />
              );
            })}
          </Group>
        ) : null}

        {boards.length ? (
          <Group label="Board">
            <div className="s-pills">
              {boards.map((board) => {
                const selected = params.board === board.value;
                return (
                  <button
                    key={board.value}
                    type="button"
                    className="s-ptog"
                    aria-pressed={selected}
                    onClick={() => set("board", selected ? "" : board.value)}
                  >
                    {board.label}
                  </button>
                );
              })}
            </div>
          </Group>
        ) : null}

        <Group label="Experience">
          <div className="s-pills">
            <button type="button" className="s-ptog" aria-pressed={!params.experience} onClick={() => set("experience", "")}>
              Any
            </button>
            {facets.taxonomy.experience.map((band) => {
              const selected = params.experience === band.value;
              return (
                <button
                  key={band.value}
                  type="button"
                  className="s-ptog"
                  aria-pressed={selected}
                  onClick={() => set("experience", selected ? "" : band.value)}
                >
                  {band.label}
                </button>
              );
            })}
          </div>
        </Group>

        <Group label="Qualification">
          <select
            value={params.qualification ?? ""}
            onChange={(event) => set("qualification", event.target.value)}
            aria-label="Any qualification"
            className="field mb-3"
          >
            <option value="">Any qualification</option>
            {facets.taxonomy.qualifications.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.label}
              </option>
            ))}
          </select>
        </Group>

        <div className="s-alert-card">
          <b>
            <BellIcon aria-hidden className="h-4 w-4" />
            Get these in the app
          </b>
          <p>We notify you the moment a vacancy matching your qualification is posted.</p>
          <Link href="/register?as=teacher" className="btn btn-deep btn-sm mt-3 w-full">
            Turn on alerts
          </Link>
        </div>

        <div className="s-sheet-foot">
          <button type="button" className="btn btn-accent" onClick={() => setSheetOpen(false)}>
            <span>
              Show <span className="tabular-nums">{count}</span> {count === 1 ? "vacancy" : "vacancies"}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="s-fgroup" role="group" aria-label={label}>
      <h3 aria-hidden>{label}</h3>
      {children}
    </div>
  );
}

function Check({
  label, sub, count, selected, onClick,
}: {
  label: string;
  sub?: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="s-check"
      aria-pressed={selected}
      data-empty={!count && !selected ? "true" : undefined}
      onClick={onClick}
    >
      <span aria-hidden className="s-check-box"><CheckIcon /></span>
      <span className="s-check-lbl">
        {label}
        {sub ? <small>{sub}</small> : null}
      </span>
      <span className="s-check-c">{count || "—"}</span>
    </button>
  );
}
