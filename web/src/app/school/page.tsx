"use client";

import {
  BriefcaseIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  PlusIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import Avatar from "@/components/common/Avatar";
import DateTile from "@/components/common/DateTile";
import EmptyState from "@/components/common/EmptyState";
import { shortPost } from "@/components/connect/TeacherResultCard";
import HelloBand from "@/components/workspace/HelloBand";
import QueryState from "@/components/workspace/QueryState";
import StageBadge from "@/components/workspace/StageBadge";
import StatCard from "@/components/workspace/StatCard";
import VerificationBanner from "@/components/workspace/VerificationBanner";
import ApiController from "@/networking";
import type { SchoolDashboardResp } from "@/networking/types";

import { DocsChip, addressAs, greeting, plural } from "./_components/bits";

/**
 * "Live posts, new applicants with one-click shortlist, demo classes this week, and
 * the banner telling them their affiliation certificate is still outstanding."
 *
 * One request, because that is four cards and a list and four requests would be
 * four spinners on the screen a school opens first.
 */
export default function SchoolDashboard() {
  const dashboard = useQuery({
    queryKey: ["school", "dashboard"],
    queryFn: ApiController.getSchoolDashboard,
  });

  return (
    <QueryState isLoading={dashboard.isLoading} error={dashboard.error} loadingLabel="Loading your dashboard">
      {dashboard.data ? <Dashboard data={dashboard.data} /> : null}
    </QueryState>
  );
}

function dayOf(iso: string, weekday: "long" | "short" = "long"): string {
  return new Date(iso).toLocaleDateString("en-IN", { weekday, day: "numeric", month: weekday === "long" ? "long" : "short" });
}

/** One sentence of what is waiting, built from the counts — never more than
 *  the dashboard itself can show. */
function summary(data: SchoolDashboardResp): string {
  const { counts, demo_classes: demos } = data;
  if (counts.total_vacancies === 0) {
    return "Post your first vacancy — matching teachers get a notification the moment it goes live.";
  }
  const lead = counts.new_applications
    ? `${plural(counts.new_applications, "new applicant")} not yet looked at`
    : "No new applicants waiting";
  const next = demos[0];
  const tail = next
    ? `${next.teacher_name || "a teacher"}’s demo class for ${next.vacancy_title} is on ${dayOf(next.scheduled_at)}`
    : counts.in_progress
      ? `${plural(counts.in_progress, "teacher")} in progress`
      : "";
  return tail ? `${lead}, and ${tail}.` : `${lead}.`;
}

function Dashboard({ data }: { data: SchoolDashboardResp }) {
  const { school, counts } = data;
  const firstDemo = data.demo_classes[0];

  return (
    <>
      <VerificationBanner school={school} />

      <HelloBand
        eyebrow={[school.name, school.city, school.board_label].filter(Boolean).join(" · ")}
        title={`${greeting()}, ${addressAs(school.contact_person, school.name)}`}
        sub={summary(data)}
        actions={
          <>
            <Link href="/school/vacancies/new" className="btn btn-accent">
              <PlusIcon aria-hidden className="h-4 w-4" />
              Post a vacancy
            </Link>
            <Link href="/school/applicants" className="btn btn-glass">See applicants</Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Live vacancies"
          value={counts.live_vacancies}
          note={`${counts.total_vacancies} posted in all`}
          href="/school/vacancies"
          tone="accent"
          icon={BriefcaseIcon}
        />
        <StatCard
          label="New applicants"
          value={counts.new_applications}
          note="Not yet looked at"
          href="/school/applicants?stage=applied"
          tone={counts.new_applications > 0 ? "warn" : "plain"}
          icon={UsersIcon}
        />
        <StatCard
          label="In progress"
          value={counts.in_progress}
          note="Shortlisted through to offered"
          href="/school/applicants?stage=open"
          tone="info"
          icon={ClipboardDocumentListIcon}
        />
        <StatCard
          label="Demo classes this week"
          value={counts.demo_classes_this_week}
          note={firstDemo ? `Next: ${dayOf(firstDemo.scheduled_at, "short")}` : undefined}
          tone="ok"
          icon={CalendarDaysIcon}
        />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card overflow-hidden">
          <div className="flex items-start justify-between gap-3 px-5 pt-[18px] pb-3.5">
            <div className="min-w-0">
              <h2 className="font-sans text-[15.5px] font-bold tracking-normal text-ink-1">New applicants</h2>
              <p className="mt-0.5 text-[13.5px] text-ink-3">
                Every document has been checked by our office before you see a tick.
              </p>
            </div>
            <Link href="/school/applicants" className="shrink-0 text-sm font-bold text-accent hover:underline">
              See all
            </Link>
          </div>
          {data.new_applications.length ? (
            <ul className="border-t border-line-2">
              {data.new_applications.map((row) => (
                <li key={row.id} className="border-t border-line-2 first:border-t-0">
                  <Link
                    href={`/school/applicants?open=${row.id}`}
                    className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-paper"
                  >
                    <Avatar name={row.teacher.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14.5px] font-bold text-ink-1">{row.teacher.name}</p>
                      <p className="mt-0.5 truncate text-[13px] text-ink-3">
                        {[shortPost(row.teacher.post_label), row.teacher.subjects.join(", "), row.teacher.experience_label]
                          .filter(Boolean)
                          .join(" · ")}
                        {` — for ${row.vacancy_title}`}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <StageBadge stage={row.stage} label={row.stage_label} />
                        <DocsChip pending={row.documents_pending} />
                      </div>
                    </div>
                    <ChevronRightIcon aria-hidden className="h-4 w-4 shrink-0 text-ink-3" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="border-t border-line-2">
              <EmptyState
                bare
                icon={UsersIcon}
                title="No new applicants"
                hint="Teachers see your live posts the moment they are published, and matching ones get a notification."
              >
                <Link href="/school/vacancies/new" className="btn btn-accent">
                  <PlusIcon aria-hidden className="h-4 w-4" />
                  Post a vacancy
                </Link>
              </EmptyState>
            </div>
          )}
        </section>

        <aside className="grid gap-4">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 pt-[18px] pb-3">
              <h2 className="font-sans text-[15.5px] font-bold tracking-normal text-ink-1">Demo classes this week</h2>
              <CalendarDaysIcon aria-hidden className="h-4 w-4 text-ink-3" />
            </div>
            {data.demo_classes.length ? (
              <ul className="pb-2">
                {data.demo_classes.map((demo, index) => (
                  <li key={demo.id}>
                    <Link
                      href={`/school/applicants?open=${demo.application}`}
                      className="flex items-start gap-3.5 px-5 py-2.5 transition-colors hover:bg-paper"
                    >
                      <DateTile date={demo.scheduled_at} hot={index === 0} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-bold text-ink-1">
                          {demo.teacher_name || "A teacher"} · {demo.vacancy_title}
                        </p>
                        <p className="mt-0.5 text-[13px] text-ink-3">
                          {[
                            new Date(demo.scheduled_at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }),
                            demo.topic,
                            demo.grade,
                            `${demo.duration_minutes} min`,
                          ].filter(Boolean).join(" · ")}
                        </p>
                        {demo.venue || demo.panel || demo.mode === "online" ? (
                          <p className="mt-0.5 truncate text-[13px] text-ink-3">
                            {[demo.mode === "online" ? demo.mode_label : demo.venue, demo.panel].filter(Boolean).join(" · ")}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pb-5 text-sm text-ink-3">
                None booked this week. You book one from an applicant’s panel.
              </p>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 pt-[18px] pb-3">
              <h2 className="font-sans text-[15.5px] font-bold tracking-normal text-ink-1">Live on the board</h2>
              <Link href="/school/vacancies" className="text-sm font-bold text-accent hover:underline">Manage</Link>
            </div>
            {data.live_vacancies.length ? (
              <ul className="border-t border-line-2">
                {data.live_vacancies.map((vacancy) => (
                  <li key={vacancy.id} className="border-t border-line-2 first:border-t-0">
                    <Link
                      href={`/school/applicants?vacancy=${vacancy.id}`}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-paper"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-bold text-ink-1">{vacancy.title}</p>
                        <p className="mt-0.5 truncate text-[13px] text-ink-3">
                          {[vacancy.city, vacancy.salary].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className="text-right">
                        <span className="block font-display text-[22px] font-semibold leading-none text-ink-1 tabular-nums">
                          {vacancy.applications_count}
                        </span>
                        <span className="text-[11px] font-semibold text-ink-3">
                          {vacancy.applications_count === 1 ? "applicant" : "applicants"}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pb-5 text-sm text-ink-3">Nothing is live right now.</p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
