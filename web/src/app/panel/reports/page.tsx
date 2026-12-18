"use client";

import { FlagIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import Field from "@/components/common/Field";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";

import { dayMonth, dayMonthTime } from "../_components/office";

/**
 * The moderation queue. "Somebody should look at this."
 *
 * A report does not hide anyone by itself — an automatic hide is a button for
 * silencing a rival — so a person reads it here and records what they decided.
 * The endpoint records a status and a note; anything done about the account
 * itself is done where that account lives.
 */
type Status = "open" | "reviewing" | "actioned" | "dismissed";
type Tab = Status | "";

/** `ReportPanelSerializer`, as the API sends it. */
interface ReportRow {
  id: string;
  by_name: string;
  by_phone: string;
  target_name: string;
  target_phone: string;
  reason: string;
  reason_label: string;
  detail: string;
  status: Status;
  handled_by_name: string;
  handled_at: string | null;
  internal_note: string;
  created_at: string;
}

const TABS: { value: Tab; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "reviewing", label: "Being looked at" },
  { value: "actioned", label: "Acted on" },
  { value: "dismissed", label: "Dismissed" },
  { value: "", label: "All" },
];

const STATUS: Record<Status, { label: string; chip: string; tile: string }> = {
  open: { label: "Open", chip: "chip-warn", tile: "bg-warn-soft text-warn" },
  reviewing: { label: "Being looked at", chip: "chip-info", tile: "bg-info-soft text-info" },
  actioned: { label: "Acted on", chip: "chip-ok", tile: "bg-ok-soft text-ok" },
  dismissed: { label: "Dismissed", chip: "", tile: "bg-surface-2 text-ink-3" },
};

export default function PanelReports() {
  const [status, setStatus] = useState<Tab>("open");
  const [page, setPage] = useState(1);

  const reports = useQuery({
    queryKey: ["panel", "reports", { status, page }],
    queryFn: () => ApiController.panelReports({ ...(status ? { status } : {}), page }),
  });

  const rows = (reports.data?.results ?? []) as unknown as ReportRow[];

  return (
    <>
      <PageHeader
        title="Reports"
        sub="When someone reports a person or a listing, it lands here. Act on it the same day."
      />

      <Segmented
        label="Status"
        options={TABS.map((tab) => ({ ...tab, count: tab.value === status ? reports.data?.count : null }))}
        value={status}
        onChange={(value) => { setStatus(value); setPage(1); }}
      />

      <QueryState
        isLoading={reports.isLoading}
        error={reports.error}
        isEmpty={rows.length === 0}
        emptyTitle={status === "open" ? "Nothing open" : "Nothing here"}
        emptyHint="Reports from teachers, families and institutions appear here."
      >
        <div className="flex flex-col gap-3">
          {rows.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </div>
        <Pager page={page} count={reports.data?.count ?? 0} onChange={setPage} />
      </QueryState>
    </>
  );
}

function ReportCard({ report }: { report: ReportRow }) {
  const [note, setNote] = useState(report.internal_note);
  const look = STATUS[report.status] ?? STATUS.open;
  const settled = report.status === "actioned" || report.status === "dismissed";

  const act = useMutation({
    mutationFn: (status: Status) => ApiController.panelActOnReport(report.id, status, note),
    onSuccess: (answer) => {
      toast.success(answer.message || "Saved.");
      queryClient.invalidateQueries({ queryKey: ["panel", "reports"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not save."),
  });

  return (
    <section className="card flex flex-col gap-3.5 p-5">
      <div className="flex items-start gap-3.5">
        <span aria-hidden className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", look.tile)}>
          <FlagIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-sans text-base font-bold tracking-normal text-ink-1">
            {report.reason_label}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-ink-3">
            About <b className="font-semibold text-ink-1">{report.target_name || "an unnamed account"}</b>
            {report.target_phone ? <span className="tabular-nums"> ({report.target_phone})</span> : null}
            {" · "}reported by {report.by_name || "someone"}
            {report.by_phone ? <span className="tabular-nums"> ({report.by_phone})</span> : null}
            {" · "}
            {dayMonth(report.created_at)}
          </p>
        </div>
        <span className={cn("chip chip-dot shrink-0", look.chip)}>{look.label}</span>
      </div>

      {report.detail ? (
        <blockquote className="rounded-xl border-l-[3px] border-line bg-paper px-4 py-3 text-[14.5px] text-ink-2">
          {report.detail}
        </blockquote>
      ) : (
        <p className="text-sm text-ink-3">They did not add any detail.</p>
      )}

      {settled ? (
        <div className="flex flex-col gap-1">
          {report.internal_note ? (
            <p className={cn("text-[13.5px] font-semibold", report.status === "actioned" ? "text-ok" : "text-ink-2")}>
              {report.internal_note}
            </p>
          ) : null}
          <p className="text-[12.5px] text-ink-3">
            {look.label}
            {report.handled_by_name ? ` by ${report.handled_by_name}` : ""}
            {report.handled_at ? ` · ${dayMonthTime(report.handled_at)}` : ""}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Field label="What you did, for the record" hint="Seen only by the office.">
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Called them; account blocked; guardian informed…"
              className="field"
            />
          </Field>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => act.mutate("actioned")}
              disabled={act.isPending}
              className="btn btn-deep btn-sm"
            >
              Acted on it
            </button>
            {report.status === "open" ? (
              <button
                type="button"
                onClick={() => act.mutate("reviewing")}
                disabled={act.isPending}
                className="btn btn-outline btn-sm"
              >
                I am looking into it
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => act.mutate("dismissed")}
              disabled={act.isPending}
              className="btn btn-ghost btn-sm"
            >
              Dismiss
            </button>
            {report.status === "reviewing" && report.handled_by_name ? (
              <span className="text-[12.5px] text-ink-3">
                Picked up by {report.handled_by_name}
                {report.handled_at ? ` · ${dayMonth(report.handled_at)}` : ""}
              </span>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
