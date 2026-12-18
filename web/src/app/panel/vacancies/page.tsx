"use client";

import { BriefcaseIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";
import type { StaffMember, VacancyPanel } from "@/networking/types";

import {
  CheckPill, SearchField, TableCard, Toolbar, postShort, useOfficeCounts, verificationLabel,
} from "../_components/office";

type Tab = "" | "open" | "pending_review" | "draft" | "filled" | "closed";

const TABS: { value: Tab; label: string }[] = [
  { value: "", label: "All" },
  { value: "open", label: "Live" },
  { value: "pending_review", label: "To review" },
  { value: "draft", label: "Drafts" },
  { value: "filled", label: "Filled" },
  { value: "closed", label: "Closed" },
];

export default function PanelVacancies() {
  const search = useSearchParams();
  const params = useMemo(() => new URLSearchParams(search?.toString() ?? ""), [search]);
  const [status, setStatus] = useState<Tab>((params.get("status") ?? "") as Tab);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1);
  const counts = useOfficeCounts();

  const vacancies = useQuery({
    queryKey: ["panel", "vacancies", { status, query, mine, page }],
    queryFn: () =>
      ApiController.panelVacancies({
        ...(status ? { status } : {}),
        ...(query ? { q: query } : {}),
        ...(mine ? { mine: "1" as const } : {}),
        page,
      }),
  });
  const staff = useQuery({
    queryKey: ["panel", "staff"],
    queryFn: ApiController.getStaff,
    staleTime: 5 * 60 * 1000,
  });

  // A number on a tab only where it is known: the list's own total on the tab
  // that is open, and the dashboard's counts for the two queues it keeps.
  const known: Partial<Record<Tab, number | undefined>> = {
    open: counts?.live_vacancies,
    pending_review: counts?.awaiting_review,
  };
  const rows = vacancies.data?.results ?? [];

  return (
    <>
      <PageHeader
        title="Vacancies"
        sub="Everything on the board, and everything waiting to go on it."
        actions={
          <Link href="/panel/vacancies/new" className="btn btn-accent">
            <PlusIcon aria-hidden className="h-4 w-4" />
            Post a vacancy
          </Link>
        }
      />

      <div className="flex flex-col gap-4">
        <Segmented
          label="Status"
          options={TABS.map((tab) => ({
            ...tab,
            count: tab.value === status ? vacancies.data?.count : known[tab.value],
          }))}
          value={status}
          onChange={(value) => { setStatus(value); setPage(1); }}
        />
        <Toolbar>
          <SearchField
            value={query}
            onChange={(value) => { setQuery(value); setPage(1); }}
            placeholder="Search a title, subject, school or city"
            label="Search vacancies"
          />
          <CheckPill checked={mine} onChange={(value) => { setMine(value); setPage(1); }} label="Only mine" />
        </Toolbar>
      </div>

      <QueryState
        isLoading={vacancies.isLoading}
        error={vacancies.error}
        isEmpty={rows.length === 0}
        emptyTitle="Nothing here"
        emptyHint="Post a vacancy, or clear the filters."
      >
        <TableCard>
          <table className="tbl">
            <thead>
              <tr>
                <th>Vacancy</th>
                <th>Status</th>
                <th>Salary</th>
                <th className="text-right">Applicants</th>
                <th>Consultant</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((vacancy) => (
                <VacancyRow key={vacancy.id} vacancy={vacancy} staff={staff.data ?? []} />
              ))}
            </tbody>
          </table>
        </TableCard>
        <Pager page={page} count={vacancies.data?.count ?? 0} onChange={setPage} />
      </QueryState>
    </>
  );
}

function VacancyRow({ vacancy, staff }: { vacancy: VacancyPanel; staff: StaffMember[] }) {
  const router = useRouter();

  const act = useMutation({
    mutationFn: (args: { action: "publish" | "close" | "fill" | "unpublish"; }) =>
      ApiController.panelVacancyAction(vacancy.id, args.action),
    onSuccess: (answer) => {
      // The publish answer carries how many teachers were notified — the number the
      // person who clicked it actually wants to see.
      toast.success(answer.message || "Done.");
      queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const assign = useMutation({
    mutationFn: (consultant: string) =>
      ApiController.panelVacancyAction(vacancy.id, "assign", { consultant }),
    onSuccess: () => {
      toast.success("Assigned.");
      queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const live = Boolean(vacancy.published_at) && ["live", "shortlisting"].includes(vacancy.status);
  const edit = `/panel/vacancies/${vacancy.id}`;
  const stop = (event: React.SyntheticEvent) => event.stopPropagation();

  return (
    <tr className="row-click" onClick={() => router.push(edit)}>
      <td>
        <div className="flex min-w-0 items-center gap-3">
          {vacancy.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={vacancy.logo} alt="" className="h-10 w-10 shrink-0 rounded-xl border border-line object-contain" />
          ) : (
            <Avatar name={vacancy.institution} initials={vacancy.initials} square />
          )}
          <div className="min-w-0">
            <Link href={edit} onClick={stop} className="block font-bold text-ink-1 hover:underline">
              {vacancy.title}
            </Link>
            <span className="block text-[12.5px] text-ink-3">
              {vacancy.institution} · {postShort(vacancy.post_label)} · {vacancy.city}
            </span>
          </div>
        </div>
      </td>
      <td data-label="Status">
        <div className="flex flex-wrap justify-end gap-1.5 min-[760px]:justify-start">
          <span
            className={cn(
              "chip chip-dot",
              live ? "chip-ok"
                : vacancy.status === "draft" || vacancy.status === "pending_review" ? "chip-warn"
                  : vacancy.status === "filled" ? "chip-info" : undefined,
            )}
          >
            {live ? "Live" : vacancy.status_label}
          </span>
          {vacancy.source === "school" ? <span className="chip chip-info">Posted by the institution</span> : null}
          {vacancy.school_status && vacancy.school_status !== "verified" ? (
            <span className="chip chip-warn">Institution {verificationLabel(vacancy.school_status).toLowerCase()}</span>
          ) : null}
        </div>
      </td>
      <td data-label="Salary">
        <span className={cn("text-[13.5px] font-semibold tabular-nums", vacancy.salary === "Not disclosed" ? "text-ink-3" : "text-ink-1")}>
          {vacancy.salary}
        </span>
      </td>
      <td data-label="Applicants" className="min-[760px]:text-right">
        <Link
          href={`/panel/applications?vacancy=${vacancy.id}`}
          onClick={stop}
          className="inline-flex items-center gap-2 rounded-lg hover:underline"
          aria-label={`${vacancy.applications_count} applicants${vacancy.new_applications ? `, ${vacancy.new_applications} new` : ""}`}
        >
          <b className="font-display text-[1.1rem] font-semibold text-ink-1 tabular-nums">{vacancy.applications_count}</b>
          {vacancy.new_applications > 0 ? (
            <span className="chip chip-accent tabular-nums">{vacancy.new_applications} new</span>
          ) : null}
        </Link>
      </td>
      <td data-label="Consultant" onClick={stop}>
        <select
          value={vacancy.consultant ?? ""}
          onChange={(event) => assign.mutate(event.target.value)}
          aria-label={`Consultant for ${vacancy.title}`}
          className="field w-auto max-w-[11rem] py-1.5 pl-3 text-[13px]"
        >
          <option value="">Unassigned</option>
          {staff.map((member) => (
            <option key={member.id} value={member.id}>{member.name}</option>
          ))}
        </select>
      </td>
      <td onClick={stop}>
        <div className="flex flex-wrap justify-end gap-1.5">
          {live ? (
            <>
              <button type="button" onClick={() => act.mutate({ action: "fill" })} disabled={act.isPending} className="btn btn-outline btn-sm">
                Filled
              </button>
              <button type="button" onClick={() => act.mutate({ action: "unpublish" })} disabled={act.isPending} className="btn btn-ghost btn-sm">
                Take off the board
              </button>
            </>
          ) : vacancy.status !== "closed" && vacancy.status !== "filled" ? (
            <button
              type="button"
              onClick={() => act.mutate({ action: "publish" })}
              disabled={act.isPending}
              className="btn btn-accent btn-sm"
              title="Publishing also notifies every matching teacher"
            >
              {act.isPending ? "Publishing…" : "Publish and notify"}
            </button>
          ) : (
            <Link href={edit} className="btn btn-ghost btn-sm">
              <BriefcaseIcon aria-hidden className="h-4 w-4" />
              Open
            </Link>
          )}
        </div>
      </td>
    </tr>
  );
}
