"use client";

import {
  ArrowRightIcon,
  BriefcaseIcon,
  ClipboardDocumentListIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import { format, formatDistanceToNowStrict, isToday } from "date-fns";
import Link from "next/link";

import Avatar from "@/components/common/Avatar";
import DateTile from "@/components/common/DateTile";
import VacancyCard from "@/components/site/VacancyCard";
import HelloBand from "@/components/workspace/HelloBand";
import ProgressRing from "@/components/workspace/ProgressRing";
import QueryState from "@/components/workspace/QueryState";
import StageBadge from "@/components/workspace/StageBadge";
import StatCard from "@/components/workspace/StatCard";
import ApiController from "@/networking";
import type { MyApplication, TeacherProfileResp } from "@/networking/types";

import { CLOSED_STAGES, documentLabel, firstName } from "./_components/labels";
import { notificationLook } from "./_components/notificationKinds";
import Panel from "./_components/Panel";

/**
 * The teacher's dashboard.
 *
 * "Matching vacancies with an Apply button, the demo class with its date and topic,
 * and how much of the profile is still missing."
 *
 * Separate queries rather than one combined endpoint, because each has a
 * different lifetime: the profile changes when they edit it, the matches change
 * when the office publishes, and the applications change when a school moves
 * one. A single payload would refetch all of them every time any one moved.
 */
export default function TeacherDashboard() {
  const profile = useQuery({
    queryKey: ["teacher", "profile"],
    queryFn: ApiController.getTeacherProfile,
  });
  const matching = useQuery({
    queryKey: ["teacher", "vacancies", "matching"],
    queryFn: () => ApiController.getMatchingVacancies(),
  });
  const applications = useQuery({
    queryKey: ["teacher", "applications"],
    queryFn: () => ApiController.getMyApplications(),
  });
  // The same key as the first page of the notifications screen, so the two
  // share one copy.
  const notifications = useQuery({
    queryKey: ["teacher", "notifications", { page: 1 }],
    queryFn: () => ApiController.getNotifications({ page: 1 }),
  });

  const rows = applications.data?.results ?? [];
  const open = rows.filter((row) => !CLOSED_STAGES.includes(row.stage));
  // The nearest demo class across every application — the thing a teacher opens
  // this page to check.
  const demo = rows
    .map((row) => (row.demo_class ? { row, demo: row.demo_class } : null))
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .filter((entry) => entry.demo.status === "scheduled")
    .sort((a, b) => a.demo.scheduled_at.localeCompare(b.demo.scheduled_at))[0];

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const name = profile.data ? firstName(profile.data.name) : "";

  // One sentence, from what is actually true today.
  const count = matching.data?.count;
  let summary: string | undefined;
  if (count !== undefined) {
    const matches =
      count === 0
        ? "No vacancy matches your subject just now"
        : `${count} ${count === 1 ? "vacancy matches" : "vacancies match"} your subject`;
    summary = demo
      ? `${matches}, and your demo class at ${demo.row.vacancy.institution} is on ${format(new Date(demo.demo.scheduled_at), "EEEE d MMMM")}.`
      : `${matches}.`;
  }

  const latest = (notifications.data?.results ?? []).slice(0, 3);

  return (
    <>
      <HelloBand
        eyebrow={format(now, "EEEE, d MMMM")}
        title={name ? `${greeting}, ${name}` : greeting}
        sub={summary}
        actions={
          <>
            <Link href="/teacher/vacancies" className="btn btn-accent">
              See matching vacancies <ArrowRightIcon aria-hidden className="h-4 w-4" />
            </Link>
            <Link href="/teacher/applications" className="btn btn-glass">My applications</Link>
          </>
        }
        meta={profile.data ? <ProfileMeta profile={profile.data} /> : undefined}
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 gap-4">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <StatCard
              label="Matching vacancies"
              value={matching.data?.count ?? "—"}
              note="You qualify for these"
              href="/teacher/vacancies"
              tone="accent"
              icon={BriefcaseIcon}
            />
            <StatCard
              label="Applications in progress"
              value={applications.data ? open.length : "—"}
              note={`${applications.data?.count ?? 0} in total`}
              href="/teacher/applications"
              tone="info"
              icon={ClipboardDocumentListIcon}
            />
            <StatCard
              label="Profile"
              value={profile.data ? `${profile.data.completeness}%` : "—"}
              note={profile.data?.verification === "verified" ? "Verified by the office" : "Awaiting verification"}
              href="/teacher/profile"
              tone="ok"
              icon={UserCircleIcon}
            />
          </div>

          {open.length ? (
            <Panel
              title="Where your applications are"
              action={
                <Link href="/teacher/applications" className="text-accent hover:underline">
                  All <span className="tabular-nums">{applications.data?.count ?? rows.length}</span>
                </Link>
              }
              flush
            >
              <ul>
                {open.slice(0, 4).map((row) => (
                  <ApplicationLine key={row.id} row={row} />
                ))}
              </ul>
            </Panel>
          ) : null}

          <section className="grid min-w-0 gap-3.5">
            <div className="flex items-end justify-between gap-3 px-0.5 pt-1.5">
              <h2 className="font-display text-[22px] font-semibold leading-tight text-ink-1">Vacancies you qualify for</h2>
              <Link href="/teacher/vacancies" className="shrink-0 text-sm font-bold text-accent hover:underline">
                See all
              </Link>
            </div>
            <QueryState
              isLoading={matching.isLoading}
              error={matching.error}
              isEmpty={(matching.data?.results ?? []).length === 0}
              emptyTitle="No matches just now"
              emptyHint="We match on your post, your subjects and your city. Widen your cities or tick “I would move” on your profile to see more."
              action={<Link href="/teacher/profile" className="btn btn-outline">Edit my profile</Link>}
            >
              <div className="grid gap-4 md:grid-cols-2">
                {(matching.data?.results ?? []).slice(0, 4).map((vacancy) => (
                  <VacancyCard key={vacancy.id} vacancy={vacancy} href={`/teacher/vacancies/${vacancy.id}`} />
                ))}
              </div>
            </QueryState>
          </section>
        </div>

        <aside className="grid min-w-0 gap-4">
          {demo ? (
            <section className="card border-accent-100 bg-accent-50 p-5">
              <p className="section-label text-accent-text">Your demo class</p>
              <div className="mt-3.5 flex items-start gap-3.5">
                <DateTile date={demo.demo.scheduled_at} hot />
                <div className="min-w-0">
                  <p className="font-display text-[19px] font-semibold leading-tight text-ink-1">
                    {format(new Date(demo.demo.scheduled_at), "EEE, d MMM · h:mm aaa")}
                  </p>
                  <p className="mt-1 text-sm text-ink-2">
                    {[demo.demo.topic, demo.demo.grade, `${demo.demo.duration_minutes} minutes`].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-0.5 text-[13.5px] text-ink-3">
                    {[`${demo.row.vacancy.institution}, ${demo.row.vacancy.city}`, demo.demo.mode === "online" ? "online" : demo.demo.venue]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              {demo.demo.panel ? (
                <p className="mt-3.5 rounded-xl bg-surface px-3 py-2.5 text-[13.5px] text-ink-2">
                  Watched by {demo.demo.panel}.
                </p>
              ) : null}
              <Link href="/teacher/applications" className="mt-3 inline-block text-sm font-bold text-accent hover:underline">
                See the application →
              </Link>
            </section>
          ) : null}

          {/* The profile prompt — "ninety percent done, one reference to go". */}
          {profile.data && profile.data.completeness < 100 ? <FinishProfile profile={profile.data} /> : null}

          {latest.length ? (
            <Panel
              title="Latest"
              action={<Link href="/teacher/notifications" className="text-accent hover:underline">All</Link>}
              flush
            >
              <ul>
                {latest.map((row) => {
                  const { Icon, tone } = notificationLook(row.kind);
                  const when = new Date(row.created_at);
                  return (
                    <li key={row.id} className="flex items-center gap-3.5 border-t border-line-2 px-5 py-3.5 first:border-t-0">
                      <span aria-hidden className={`grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[11px] ${tone}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-bold text-ink-1">{row.title}</p>
                        <p className="text-[13px] text-ink-3">
                          {isToday(when) ? format(when, "h:mm aaa") : `${formatDistanceToNowStrict(when)} ago`}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ) : null}
        </aside>
      </div>
    </>
  );
}

/** The line of status under the greeting — what the office has confirmed. */
function ProfileMeta({ profile }: { profile: TeacherProfileResp }) {
  return (
    <>
      <span className="inline-flex items-center gap-1.5">
        <ShieldCheckIcon aria-hidden className="h-3.5 w-3.5" />
        {profile.verification === "verified" ? (
          <span><b className="font-bold text-white">Verified</b> by the office</span>
        ) : profile.verification === "rejected" ? (
          <span>Your profile <b className="font-bold text-white">needs attention</b></span>
        ) : (
          <span><b className="font-bold text-white">Awaiting verification</b> by the office</span>
        )}
      </span>
      {profile.police_verified ? (
        <span><b className="font-bold text-white">Police</b> verified</span>
      ) : null}
      <span>
        Profile <b className="font-bold tabular-nums text-white">{profile.completeness}%</b> complete
      </span>
    </>
  );
}

/** One open application on the dashboard: the post, where, how far along. */
function ApplicationLine({ row }: { row: MyApplication }) {
  return (
    <li className="border-t border-line-2 first:border-t-0">
      <Link href="/teacher/applications" className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-paper">
        <Avatar name={row.vacancy.institution} initials={row.vacancy.initials} square />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-bold text-ink-1">{row.vacancy.title}</p>
          <p className="truncate text-[13px] text-ink-3">
            {row.vacancy.institution} · {row.vacancy.city}
          </p>
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuenow={row.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-[5px] max-w-[260px] overflow-hidden rounded-full bg-surface-2"
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(4, Math.min(100, row.progress))}%` }} />
          </div>
        </div>
        <StageBadge stage={row.stage} label={row.stage_label} />
      </Link>
    </li>
  );
}

/** What is left to do, in words: missing documents by name, and anything the
 *  office has sent back. */
function FinishProfile({ profile }: { profile: TeacherProfileResp }) {
  const missing = profile.missing_documents.map((kind) => documentLabel(kind));
  const sentBack = profile.documents.filter((document) => document.status === "rejected");

  return (
    <Panel title="Finish your profile">
      <div className="flex items-center gap-4">
        <ProgressRing value={profile.completeness} />
        <div className="min-w-0">
          <p className="text-sm leading-relaxed text-ink-2">
            {missing.length ? (
              <>
                Still to upload:{" "}
                {missing.map((label, i) => (
                  <span key={label}>
                    {i > 0 ? (i === missing.length - 1 ? " and " : ", ") : null}
                    <b className="font-bold text-ink-1">{label}</b>
                  </span>
                ))}
                .
              </>
            ) : (
              "A fuller profile is the first thing a school reads."
            )}
            {sentBack.map((document) => (
              <span key={document.id}>
                {" "}Your <b className="font-bold text-ink-1">{document.kind_label}</b> needs another look.
              </span>
            ))}
          </p>
          <Link href="/teacher/profile" className="btn btn-outline btn-sm mt-2.5">
            Finish it <ArrowRightIcon aria-hidden className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Panel>
  );
}
