import { ArrowRightIcon, CalendarIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

import { DaysToSession } from "@/components/site/SessionClock";

/**
 * The closing call to action: the countdown to 1 April, and the two doors.
 * The count itself is a client island (see SessionClock) — the rest is static.
 */
export default function Closer() {
  return (
    <section className="s-wrap" aria-labelledby="closer-heading">
      <div className="s-closer">
        <div className="s-closer-grid">
          <div>
            <span className="s-closer-count">
              <CalendarIcon aria-hidden />
              <DaysToSession />
            </span>
            <h2 id="closer-heading" className="s-display">
              The session won’t wait.
              <br className="hidden sm:block" /> Neither should your hiring.
            </h2>
            <p>
              Teachers: get your documents verified now, before the rush. Institutions: tell us the post this
              week and have a shortlist by next.
            </p>
          </div>
          <div className="s-closer-acts">
            <Link href="/register?as=teacher" className="btn btn-lg s-btn-ink">
              I’m a teacher
            </Link>
            <Link href="/institutions" className="btn btn-lg s-btn-white">
              I’m hiring
              <ArrowRightIcon aria-hidden className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
