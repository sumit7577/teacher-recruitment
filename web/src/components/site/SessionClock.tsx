"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * Days until the next academic session starts on 1 April — "before the session
 * starts" is the whole promise of the site, so the countdown is on every page.
 *
 * Computed in the browser, never on the server. The public pages are cached
 * HTML (they revalidate every few minutes), so a number baked in at render time
 * could be a day out by the time someone reads it, and a server/client mismatch
 * on a text node is a hydration error. The server snapshot is `null`: the static
 * HTML carries a sentence with no number in it, and the number arrives on
 * hydration.
 *
 * The snapshot is today's date as a string, so React re-renders only when the
 * day actually changes, not on every tick.
 */
function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
}

function subscribe(onChange: () => void): () => void {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
}

export interface SessionClock {
  /** Whole days from today to 1 April; 0 on the day itself. */
  days: number;
  /** "2027–28". */
  session: string;
}

export function useSessionClock(): SessionClock | null {
  const key = useSyncExternalStore(subscribe, today, () => null);
  return useMemo(() => {
    if (!key) return null;
    const [y, m, d] = key.split("-").map(Number);
    const now = new Date(y, m, d);
    let year = y;
    let start = new Date(year, 3, 1);
    if (now > start) start = new Date(++year, 3, 1);
    const days = Math.round((start.getTime() - now.getTime()) / 86_400_000);
    return { days, session: `${year}–${String(year + 1).slice(2)}` };
  }, [key]);
}

function daysText(days: number): string {
  if (days === 0) return "today";
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/** The announcement bar's sentence — a long form and a phone form. */
export function AnnounceText() {
  const clock = useSessionClock();
  if (!clock) {
    return (
      <>
        <span className="s-long">Hiring for the new session is open — it starts on <b>1 April</b>.</span>
        <span className="s-short">The new session starts on <b>1 April</b></span>
      </>
    );
  }
  const when = clock.days === 0 ? <b>starts today</b> : <><b className="tabular-nums">{daysText(clock.days)}</b> until it starts on 1 April</>;
  return (
    <>
      <span className="s-long">
        Hiring for session <b>{clock.session}</b> is open — {when}.
      </span>
      <span className="s-short">
        {clock.days === 0 ? (
          <>The <b>{clock.session}</b> session starts today</>
        ) : (
          <><b className="tabular-nums">{daysText(clock.days)}</b> to the <b>{clock.session}</b> session</>
        )}
      </span>
    </>
  );
}

/** "106 days to 1 April" — the chip on the closing call to action. */
export function DaysToSession() {
  const clock = useSessionClock();
  if (!clock) return <span>The session starts on 1 April</span>;
  if (clock.days === 0) return <span>The {clock.session} session starts today</span>;
  return (
    <span>
      <span className="tabular-nums">{daysText(clock.days)}</span> to 1 April
    </span>
  );
}
