"use client";

import {
  ArrowPathIcon,
  BriefcaseIcon,
  BuildingOffice2Icon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  InboxIcon,
  PlusIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Avatar from "@/components/common/Avatar";
import Banner from "@/components/common/Banner";
import DateTile from "@/components/common/DateTile";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/workspace/PageHeader";
import PasswordResetCard from "@/components/workspace/PasswordResetCard";
import QueryState from "@/components/workspace/QueryState";
import StageBadge from "@/components/workspace/StageBadge";
import StatCard from "@/components/workspace/StatCard";
import { useSession } from "@/Hooks/useSession";
import ApiController from "@/networking";
import type { DashboardResp, Stage } from "@/networking/types";

import { plural, postShort } from "./_components/office";

/**
 * "Live vacancies, new applications, the hiring pipeline for the session, and every
 * demo class booked this week."
 *
 * The order answers "what should the office do today". The things waiting on staff —
 * posts awaiting review, documents to check, institutions to verify, unanswered
 * enquiries — are above the pipeline, because the pipeline is information and those
 * are work.
 */
export default function PanelDashboard() {
  const session = useSession();
  const dashboard = useQuery({
    queryKey: ["panel", "dashboard"],
    queryFn: ApiController.getDashboard,
    // The screen the office leaves open all day. 30s keeps "I just verified that"
    // honest without hammering the box.
    refetchInterval: 60_000,
  });

  const counts = dashboard.data?.counts;
  const first = (session?.user?.name ?? "").trim().split(/\s+/)[0];

  return (
    <>
      <PageHeader
        eyebrow="The office"
        title={`${greeting()}${first ? `, ${first}` : ""}`}
        sub={today()}
        actions={
          <Link href="/panel/vacancies/new" className="btn btn-accent">
            <PlusIcon aria-hidden className="h-4 w-4" />
            Post a vacancy
          </Link>
        }
      />

      <QueryState isLoading={dashboard.isLoading} error={dashboard.error} loadingLabel="Loading the dashboard">
        {dashboard.data && counts ? <Body data={dashboard.data} /> : null}
      </QueryState>
    </>
  );
}

function Body({ data }: { data: DashboardResp }) {
  const { counts } = data;
  const waiting = counts.awaiting_review + counts.documents_pending + counts.schools_unverified + counts.new_enquiries;
  const next = data.demo_classes[0];

  return (
    <>
      {waiting > 0 ? (
        <Banner tone="warn" icon={InboxIcon} title="Waiting on the office">
          <div className="mt-2 flex flex-wrap gap-2">
            {counts.awaiting_review > 0 ? (
              <QueuePill href="/panel/vacancies?status=pending_review">
                {plural(counts.awaiting_review, "vacancy", "vacancies")} to review
              </QueuePill>
            ) : null}
            {counts.documents_pending > 0 ? (
              <QueuePill href="/panel/teachers?verification=pending">
                {plural(counts.documents_pending, "document")} to check
              </QueuePill>
            ) : null}
            {counts.schools_unverified > 0 ? (
              <QueuePill href="/panel/schools?status=pending">
                {plural(counts.schools_unverified, "institution")} to verify
              </QueuePill>
            ) : null}
            {counts.new_enquiries > 0 ? (
              <QueuePill href="/panel/enquiries?status=new">
                {plural(counts.new_enquiries, "new enquiry", "new enquiries")}
              </QueuePill>
            ) : null}
          </div>
        </Banner>
      ) : (
        <Banner tone="ok" title="Nothing is waiting on the office">
          No vacancies to review, documents to check, institutions to verify or enquiries to answer.
        </Banner>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          feature
          label="Live vacancies"
          value={counts.live_vacancies}
          note="On the board now"
          icon={BriefcaseIcon}
          href="/panel/vacancies?status=open"
        />
        <StatCard
          label="New applications"
          value={counts.new_applications}
          note="Not yet worked"
          icon={ClipboardDocumentListIcon}
          tone="warn"
          href="/panel/applications?stage=applied"
        />
        <StatCard
          label="In the pipeline"
          value={counts.in_pipeline}
          note="Across all posts"
          icon={ArrowPathIcon}
          tone="info"
          href="/panel/applications?stage=open"
        />
        <StatCard
          label="Placed this month"
          value={counts.placed_this_month}
          note="Joined since the 1st"
          icon={CheckIcon}
          tone="ok"
          href="/panel/applications?stage=joined"
        />
        <StatCard
          label="Teachers"
          value={counts.teachers.toLocaleString("en-IN")}
          note={`${counts.teachers_unverified.toLocaleString("en-IN")} unverified`}
          icon={UserCircleIcon}
          href="/panel/teachers"
        />
        <StatCard
          label="Institutions"
          value={counts.schools.toLocaleString("en-IN")}
          note={`${counts.schools_unverified.toLocaleString("en-IN")} unverified`}
          icon={BuildingOffice2Icon}
          href="/panel/schools"
        />
        <StatCard
          label="Demo classes this week"
          value={counts.demo_classes_this_week}
          note={next ? `Next: ${nextLabel(next.scheduled_at)}` : "None booked"}
          icon={CalendarDaysIcon}
          href="/panel/applications?stage=demo_scheduled"
        />
        <StatCard
          label="Enquiries"
          value={counts.new_enquiries}
          note="New"
          icon={InboxIcon}
          href="/panel/enquiries"
        />
      </div>

      <Pipeline steps={data.pipeline} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <NewApplications rows={data.new_applications} />
          {data.needs_attention.length ? <Waiting rows={data.needs_attention} /> : null}
        </div>
        <aside className="grid gap-5 md:grid-cols-2 xl:grid-cols-1">
          <DemoClasses rows={data.demo_classes} />
          <PasswordResetCard />
        </aside>
      </div>
    </>
  );
}

function QueuePill({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-[13.5px] font-bold text-ink-1 shadow-[var(--shadow-1)] transition-colors hover:border-warn tabular-nums"
    >
      <span aria-hidden className="h-[7px] w-[7px] rounded-full bg-warn" />
      {children}
      <ChevronRightIcon aria-hidden className="h-3.5 w-3.5 text-ink-3" />
    </Link>
  );
}

/* ── the pipeline ─────────────────────────────────────────────────────────── */

/** Short names for the bars — the server's labels ("Documents being checked")
 *  are written for a sentence, and eight of them do not fit under eight bars. */
const SHORT: Partial<Record<Stage, string>> = {
  applied: "Applied",
  screening: "Documents",
  shortlisted: "Shortlisted",
  demo_scheduled: "Demo booked",
  demo_done: "Demo done",
  interview: "Interview",
  offered: "Offer",
  joined: "Joined",
};

/**
 * Applied → Joined as eight bars. One series, so no legend: the title names
 * it, and each bar carries its own number. Demo booked is the accent because
 * it is the stage the office books; Joined is green because it is the outcome.
 * The rest are navy tints mixed from `--bar-base`, deepening left to right, so
 * they hold up in dark mode where `--bar-base` is a light slate.
 */
function Pipeline({ steps }: { steps: DashboardResp["pipeline"] }) {
  const max = Math.max(1, ...steps.map((step) => step.count));
  const total = steps.reduce((sum, step) => sum + step.count, 0);

  return (
    <section className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-[1.2rem] font-semibold text-ink-1">The pipeline</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-3">
            Every application by stage, all posts — {plural(total, "application")} in all.
          </p>
        </div>
        <Link href="/panel/applications" className="text-sm font-bold text-accent hover:underline">
          Work them
        </Link>
      </div>

      <ol className="mt-6 grid grid-cols-4 gap-x-2 gap-y-6 sm:grid-cols-8 sm:gap-x-3">
        {steps.map((step, index) => {
          const fill =
            step.stage === "joined" ? "var(--ok)"
              : step.stage === "demo_scheduled" ? "var(--accent)"
                : `color-mix(in oklab, var(--bar-base) ${25 + index * 9}%, var(--surface))`;
          const height = step.count ? Math.max(8, Math.round((step.count / max) * 120)) : 4;
          return (
            <li key={step.stage} className="min-w-0">
              <Link
                href={`/panel/applications?stage=${step.stage}`}
                title={`${step.label}: ${step.count}`}
                aria-label={`${step.label}: ${step.count}`}
                className="group flex h-full flex-col justify-end gap-2 rounded-lg"
              >
                <span className="font-display text-[1.45rem] leading-none font-semibold text-ink-1 tabular-nums sm:text-[1.7rem]">
                  {step.count}
                </span>
                <span
                  aria-hidden
                  className="block w-full rounded-t-[4px] transition-[filter] group-hover:brightness-110"
                  style={{ height, background: fill }}
                />
                <span className="min-h-[2lh] text-[12px] leading-tight font-semibold text-ink-3 group-hover:text-ink-1 sm:min-h-0 sm:truncate sm:text-[12.5px]">
                  {SHORT[step.stage] ?? step.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ── lists ────────────────────────────────────────────────────────────────── */

function NewApplications({ rows }: { rows: DashboardResp["new_applications"] }) {
  const router = useRouter();
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
        <h2 className="font-display text-[1.2rem] font-semibold text-ink-1">New applications</h2>
        <Link href="/panel/applications?stage=applied" className="text-sm font-bold text-accent hover:underline">
          See all
        </Link>
      </div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>For</th>
                <th>Documents</th>
                <th>Stage</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="row-click"
                  onClick={() => router.push(`/panel/applications?open=${row.id}`)}
                >
                  <td>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={row.teacher.name} size="sm" />
                      <div className="min-w-0">
                        <Link
                          href={`/panel/applications?open=${row.id}`}
                          className="block truncate font-bold text-ink-1 hover:underline"
                        >
                          {row.teacher.name}
                        </Link>
                        <span className="block truncate text-[12.5px] text-ink-3">
                          {postShort(row.teacher.post_label)}
                          {row.teacher.subjects.length ? ` · ${row.teacher.subjects.join(", ")}` : ""}
                          {` · ${row.teacher.experience_label}`}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td data-label="For">
                    <span className="min-w-0 text-right md:text-left">
                      <span className="block font-semibold text-ink-1">{row.vacancy_title}</span>
                      <span className="block text-[12.5px] text-ink-3">{row.school_name}</span>
                    </span>
                  </td>
                  <td data-label="Documents">
                    {row.documents_pending.length ? (
                      <span className="chip chip-warn tabular-nums">{row.documents_pending.length} to verify</span>
                    ) : (
                      <span className="chip chip-ok">Done</span>
                    )}
                  </td>
                  <td data-label="Stage">
                    <StageBadge stage={row.stage} label={row.stage_label} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          bare
          icon={ClipboardDocumentListIcon}
          title="Nothing new"
          hint="Every application has been picked up. New ones land here as teachers apply."
        />
      )}
    </section>
  );
}

function Waiting({ rows }: { rows: DashboardResp["needs_attention"] }) {
  return (
    <section className="card overflow-hidden">
      <div className="px-5 pt-5 pb-2">
        <h2 className="font-display text-[1.2rem] font-semibold text-ink-1">Posts with people waiting</h2>
        <p className="mt-0.5 text-[13.5px] text-ink-3">Applications nobody has opened yet, by post.</p>
      </div>
      <ul>
        {rows.map((vacancy) => (
          <li key={vacancy.id} className="border-t border-line-2 first:border-t-0">
            <Link
              href={`/panel/applications?vacancy=${vacancy.id}&stage=applied`}
              className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-paper"
            >
              <Avatar name={vacancy.institution} initials={vacancy.initials} square />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 block font-bold text-ink-1 sm:truncate">{vacancy.title}</span>
                <span className="block truncate text-[13px] text-ink-3">
                  {vacancy.institution} · {vacancy.city} · {vacancy.consultant_name || "unassigned"}
                </span>
              </span>
              <span className="chip chip-warn shrink-0 tabular-nums">
                {vacancy.new_applications} waiting of {vacancy.applications_count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DemoClasses({ rows }: { rows: DashboardResp["demo_classes"] }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-2">
        <h2 className="font-display text-[1.2rem] font-semibold text-ink-1">Demo classes this week</h2>
        <Link href="/panel/applications?stage=demo_scheduled" className="text-sm font-bold text-accent hover:underline">
          All
        </Link>
      </div>
      {rows.length ? (
        <ul>
          {rows.map((demo, index) => (
            <li key={demo.id} className="flex items-center gap-3.5 border-t border-line-2 px-5 py-3.5 first:border-t-0">
              <DateTile date={demo.scheduled_at} hot={index === 0} />
              <div className="min-w-0">
                <p className="truncate font-bold text-ink-1">
                  {demo.teacher_name || "A teacher"} · {demo.vacancy_title}
                </p>
                <p className="text-[13px] text-ink-2 tabular-nums">
                  {new Date(demo.scheduled_at).toLocaleString("en-IN", {
                    weekday: "short", hour: "numeric", minute: "2-digit",
                  })}
                  {demo.venue ? ` · ${demo.venue}` : ` · ${demo.mode_label}`}
                </p>
                <p className="truncate text-[13px] text-ink-3">
                  {demo.topic}
                  {demo.grade ? `, ${demo.grade}` : ""} · {demo.duration_minutes} min
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          bare
          icon={CalendarDaysIcon}
          title="None this week"
          hint="Demo classes booked for the next seven days show here, soonest first."
        />
      )}
    </section>
  );
}

/* ── the greeting ─────────────────────────────────────────────────────────── */

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** "Thursday 17 December · Session 2027–28 · 105 days to 1 April". The
 *  session is the one hiring is for: from January the office is filling posts
 *  that start the coming April. */
function today(): string {
  const now = new Date();
  const date = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  const year = now.getMonth() >= 3 ? now.getFullYear() + 1 : now.getFullYear();
  const april = new Date(year, 3, 1);
  const days = Math.ceil((april.getTime() - now.getTime()) / 86_400_000);
  return `${date} · Session ${year}–${String(year + 1).slice(2)} · ${plural(days, "day")} to 1 April`;
}

function nextLabel(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit" });
}
