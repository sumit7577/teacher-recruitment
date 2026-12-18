"use client";

import {
  ArrowRightIcon, CalendarDaysIcon, CheckIcon, DocumentTextIcon, PaperAirplaneIcon, XMarkIcon,
} from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import Avatar from "@/components/common/Avatar";
import Banner from "@/components/common/Banner";
import Field from "@/components/common/Field";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import ApplicantPanel, { type StageAction } from "@/components/workspace/ApplicantPanel";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import StageBadge from "@/components/workspace/StageBadge";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";
import type { ApplicantPanel as Application, ApplicationEventResp, StaffMember } from "@/networking/types";

import {
  CheckPill, SearchField, TableCard, Toolbar, dayMonth, dayMonthTime, postShort, useOfficeCounts,
} from "../_components/office";

/**
 * Every application, and the office may set any stage — including `joined`, which a
 * school cannot. That is the placement the firm invoices for.
 */
const STAGES: StageAction[] = [
  { stage: "screening", label: "Checking documents" },
  { stage: "shortlisted", label: "Shortlist", variant: "accent" },
  { stage: "interview", label: "Interview" },
  { stage: "joined", label: "Joined", variant: "deep" },
  { stage: "rejected", label: "Not selected", variant: "danger" },
];

type Tab = "" | "applied" | "open" | "shortlisted" | "demo_scheduled" | "joined";

const TABS: { value: Tab; label: string }[] = [
  { value: "", label: "All" },
  { value: "applied", label: "New" },
  { value: "open", label: "In progress" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "demo_scheduled", label: "Demo booked" },
  { value: "joined", label: "Placed" },
];

export default function PanelApplications() {
  const search = useSearchParams();
  const params = useMemo(() => new URLSearchParams(search?.toString() ?? ""), [search]);
  const initialStage = params.get("stage") ?? "";
  const [stage, setStage] = useState<string>(initialStage);
  const [query, setQuery] = useState("");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(params.get("open"));
  const [vacancy, setVacancy] = useState(params.get("vacancy") ?? "");
  const counts = useOfficeCounts();
  const close = useCallback(() => setOpenId(null), []);

  const applications = useQuery({
    queryKey: ["panel", "applications", { stage, query, mine, page, vacancy }],
    queryFn: () =>
      ApiController.panelApplications({
        ...(stage ? { stage } : {}),
        ...(query ? { q: query } : {}),
        ...(mine ? { mine: "1" } : {}),
        ...(vacancy ? { vacancy } : {}),
        page,
      }),
  });

  const detail = useQuery({
    queryKey: ["panel", "application", openId],
    queryFn: () => ApiController.panelApplication(openId as string),
    enabled: Boolean(openId),
  });

  const staff = useQuery({
    queryKey: ["panel", "staff"],
    queryFn: ApiController.getStaff,
    staleTime: 5 * 60 * 1000,
  });

  const demos = useQuery({
    queryKey: ["panel", "demos"],
    queryFn: () => ApiController.panelDemoCalendar(),
  });

  // The dashboard links here with stages the tabs do not name (`screening`,
  // `interview`…) — those still filter, they just do not light a tab.
  const known: Partial<Record<Tab, number | undefined>> = {
    applied: counts?.new_applications,
    open: counts?.in_pipeline,
  };
  const rows = applications.data?.results ?? [];

  return (
    <>
      <PageHeader title="Applications" sub="Every application, every post. Click one to work it." />

      <div className="flex flex-col gap-4">
        <Segmented
          label="Stage"
          options={TABS.map((tab) => ({
            ...tab,
            count: tab.value === stage ? applications.data?.count : known[tab.value],
          }))}
          value={stage as Tab}
          onChange={(value) => { setStage(value); setPage(1); }}
        />
        <Toolbar>
          <SearchField
            value={query}
            onChange={(value) => { setQuery(value); setPage(1); }}
            placeholder="Search a teacher, a post or a subject"
            label="Search applications"
          />
          <CheckPill checked={mine} onChange={(value) => { setMine(value); setPage(1); }} label="Only mine" />
          {vacancy ? (
            <span className="chip chip-accent gap-1.5 py-1 pr-1">
              One vacancy
              <button
                type="button"
                onClick={() => { setVacancy(""); setPage(1); }}
                aria-label="Show every vacancy"
                className="grid h-5 w-5 place-items-center rounded-full hover:bg-accent-200"
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            </span>
          ) : null}
        </Toolbar>
      </div>

      {demos.data?.length ? (
        <Banner tone="accent" icon={CalendarDaysIcon} title="Demo classes, next seven days">
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {demos.data.map((demo) => (
              <button
                key={demo.id}
                type="button"
                onClick={() => setOpenId(demo.application)}
                className="chip chip-accent tabular-nums hover:border-accent-200"
              >
                {dayMonthTime(demo.scheduled_at)} · {demo.teacher_name || "teacher"}
              </button>
            ))}
          </div>
        </Banner>
      ) : null}

      <QueryState
        isLoading={applications.isLoading}
        error={applications.error}
        isEmpty={rows.length === 0}
        emptyTitle="Nothing here"
        emptyHint="Applications appear as teachers apply to live vacancies."
      >
        <TableCard>
          <table className="tbl">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>For</th>
                <th>Documents</th>
                <th>Stage</th>
                <th>Consultant</th>
                <th>Applied</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <ApplicationRow key={row.id} row={row} onOpen={() => setOpenId(row.id)} />
              ))}
            </tbody>
          </table>
        </TableCard>
        <Pager page={page} count={applications.data?.count ?? 0} onChange={setPage} />
      </QueryState>

      {openId && detail.data ? (
        <ApplicantPanel
          applicant={detail.data}
          stages={STAGES}
          onClose={close}
          onStage={(stageValue, note) => ApiController.panelSetStage(openId, stageValue, note)}
          onDemo={(body) => ApiController.panelBookDemo(openId, body)}
          onOffer={(body) => ApiController.panelMakeOffer(openId, body)}
          extra={<OfficeExtra application={detail.data} staff={staff.data ?? []} />}
        />
      ) : null}
    </>
  );
}

function ApplicationRow({ row, onOpen }: { row: Application; onOpen: () => void }) {
  return (
    <tr className="row-click" onClick={onOpen}>
      <td>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={row.teacher.name} size="sm" />
          <div className="min-w-0">
            <button type="button" className="block text-left font-bold text-ink-1 hover:underline">
              {row.teacher.name}
            </button>
            <span className="block text-[12.5px] text-ink-3 tabular-nums">
              {postShort(row.teacher.post_label)}
              {row.teacher.subjects.length ? ` · ${row.teacher.subjects.join(", ")}` : ""}
              {row.teacher_phone ? ` · ${row.teacher_phone}` : ""}
            </span>
          </div>
        </div>
      </td>
      <td data-label="For">
        <span className="min-w-0 text-right min-[760px]:text-left">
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
      <td data-label="Consultant">
        <span className={cn("text-[13.5px]", row.consultant_name ? "font-semibold text-ink-1" : "text-ink-3")}>
          {row.consultant_name || "Unassigned"}
        </span>
      </td>
      <td data-label="Applied">
        <span className="text-[13.5px] text-ink-3 tabular-nums">{dayMonth(row.applied_at)}</span>
      </td>
    </tr>
  );
}

/** What only the office sees: who is working it, the private note, and every
 *  move so far with who made it. */
function OfficeExtra({ application, staff }: { application: Application; staff: StaffMember[] }) {
  const events = [...application.events].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <section className="card flex flex-col gap-4 p-5">
      <Field label="Assigned consultant">
        <select
          value={application.consultant ?? ""}
          onChange={async (event) => {
            await ApiController.panelUpdateApplication(application.id, {
              consultant: event.target.value || null,
            });
            queryClient.invalidateQueries({ queryKey: ["panel"] });
          }}
          className="field"
        >
          <option value="">Unassigned</option>
          {staff.map((member) => (
            <option key={member.id} value={member.id}>{member.name}</option>
          ))}
        </select>
      </Field>
      {application.internal_note ? (
        <p className="rounded-xl bg-surface-2 px-3.5 py-2.5 text-sm text-ink-2">{application.internal_note}</p>
      ) : null}
      {events.length ? (
        <div>
          <h3 className="font-sans section-label mb-3">History</h3>
          <ol className="flex flex-col">
            {events.map((event, index) => (
              <TimelineItem key={event.id} event={event} latest={index === 0} last={index === events.length - 1} />
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}

function TimelineItem({ event, latest, last }: { event: ApplicationEventResp; latest: boolean; last: boolean }) {
  const Icon = event.to_stage === "applied" ? PaperAirplaneIcon
    : event.to_stage === "screening" ? DocumentTextIcon
      : latest ? CheckIcon : ArrowRightIcon;
  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      {!last ? <span aria-hidden className="absolute top-8 bottom-0 left-[15px] w-px bg-line" /> : null}
      <span
        aria-hidden
        className={cn(
          "relative z-[1] grid h-8 w-8 shrink-0 place-items-center rounded-full border",
          latest ? "border-transparent bg-ok-soft text-ok" : "border-line bg-surface text-ink-3",
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 pt-1">
        <p className="text-sm font-bold text-ink-1">{event.to_label}</p>
        <p className="text-[12.5px] text-ink-3">
          {dayMonth(event.at)}
          {event.by_name ? ` · by ${event.by_name}` : ""}
          {event.note ? ` — ${event.note}` : ""}
        </p>
      </div>
    </li>
  );
}
