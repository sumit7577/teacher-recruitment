"use client";

import { ChevronDownIcon, DocumentTextIcon, EnvelopeIcon, PhoneIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import Field from "@/components/common/Field";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";
import type { EnquiryResp } from "@/networking/types";

import { Toolbar, dayMonth, dayMonthTime, useOfficeCounts } from "../_components/office";

/** The contact form's inbox. "Saved in the panel and emailed to you" — this is the
 *  saved half, and the one that survives a dead SMTP password. */
type Tab = "new" | "contacted" | "converted" | "" | "spam";

const TABS: { value: Tab; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "converted", label: "Converted" },
  { value: "", label: "All" },
  { value: "spam", label: "Spam" },
];

const STATUS_TONE: Partial<Record<EnquiryResp["status"], string>> = {
  contacted: "chip-info",
  converted: "chip-ok",
  spam: "chip-bad",
};

export default function PanelEnquiries() {
  const search = useSearchParams();
  const params = useMemo(() => new URLSearchParams(search?.toString() ?? ""), [search]);
  const [status, setStatus] = useState<Tab>((params.get("status") ?? "new") as Tab);
  const [side, setSide] = useState("");
  const [page, setPage] = useState(1);
  const counts = useOfficeCounts();

  const enquiries = useQuery({
    queryKey: ["panel", "enquiries", { status, side, page }],
    queryFn: () =>
      ApiController.panelEnquiries({ ...(status ? { status } : {}), ...(side ? { side } : {}), page }),
  });

  const known: Partial<Record<Tab, number | undefined>> = { new: side ? undefined : counts?.new_enquiries };
  const rows = enquiries.data?.results ?? [];

  return (
    <>
      <PageHeader
        title="Enquiries"
        sub="From the website's contact forms. Each one is emailed to the office at the same time."
      />

      <Toolbar className="justify-between">
        <Segmented
          label="Status"
          options={TABS.map((tab) => ({
            ...tab,
            count: tab.value === status ? enquiries.data?.count : known[tab.value],
          }))}
          value={status}
          onChange={(value) => { setStatus(value); setPage(1); }}
        />
        <select
          value={side}
          onChange={(event) => { setSide(event.target.value); setPage(1); }}
          aria-label="Which side"
          className="field w-auto py-2 pl-3.5 text-sm"
        >
          <option value="">Both sides</option>
          <option value="teacher">Teachers</option>
          <option value="institution">Institutions</option>
        </select>
      </Toolbar>

      <QueryState
        isLoading={enquiries.isLoading}
        error={enquiries.error}
        isEmpty={rows.length === 0}
        emptyTitle="Nothing here"
        emptyHint="Enquiries from the website's contact form land here, and are emailed to the office at the same time."
      >
        <div className="flex flex-col gap-3">
          {rows.map((row, index) => (
            <EnquiryCard key={row.id} enquiry={row} defaultOpen={index === 0 && row.status === "new"} />
          ))}
        </div>
        <Pager page={page} count={enquiries.data?.count ?? 0} onChange={setPage} />
      </QueryState>
    </>
  );
}

function EnquiryCard({ enquiry, defaultOpen }: { enquiry: EnquiryResp; defaultOpen: boolean }) {
  const [note, setNote] = useState(enquiry.internal_note);
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();

  const update = useMutation({
    mutationFn: (body: { status?: string; internal_note?: string }) =>
      ApiController.panelUpdateEnquiry(enquiry.id, body),
    onSuccess: () => {
      toast.success("Saved.");
      queryClient.invalidateQueries({ queryKey: ["panel", "enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["panel", "dashboard"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const line = enquiry.side === "teacher"
    ? [enquiry.post_label, enquiry.subject, enquiry.qualification].filter(Boolean).join(" · ")
    : [enquiry.institution_name, enquiry.vacancies_count ? `${enquiry.vacancies_count} vacancies` : ""]
        .filter(Boolean)
        .join(" · ");
  const meta = [
    dayMonthTime(enquiry.created_at),
    enquiry.source_path ? `from ${enquiry.source_path}` : "",
    enquiry.city,
  ].filter(Boolean).join(" · ");

  return (
    <section className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={bodyId}
        className="flex w-full items-start gap-3.5 p-4 text-left transition-colors hover:bg-paper sm:p-5"
      >
        <Avatar name={enquiry.name || "?"} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <b className="mr-1 text-base font-bold text-ink-1">{enquiry.name}</b>
            <span className={cn("chip", enquiry.side === "teacher" ? "chip-info" : "chip-accent")}>{enquiry.side_label}</span>
            {enquiry.status !== "new" ? (
              <span className={cn("chip chip-dot", STATUS_TONE[enquiry.status])}>{enquiry.status_label}</span>
            ) : null}
            {enquiry.cv ? <span className="chip">CV attached</span> : null}
          </span>
          {line ? <span className="mt-1 block text-sm text-ink-2">{line}</span> : null}
          <span className="mt-0.5 block text-[12.5px] text-ink-3 tabular-nums">{meta}</span>
        </span>
        <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-bold text-ink-1 sm:inline-flex">
          {open ? "Close" : "Work it"}
          <ChevronDownIcon aria-hidden className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </span>
        <ChevronDownIcon aria-hidden className={cn("h-5 w-5 shrink-0 text-ink-3 transition-transform sm:hidden", open && "rotate-180")} />
      </button>

      {open ? (
        <div id={bodyId} className="flex flex-col gap-4 px-4 pb-4 sm:px-5 sm:pb-5">
          {enquiry.message ? (
            <p className="rounded-xl bg-paper px-3.5 py-3 text-[14.5px] text-ink-1">{enquiry.message}</p>
          ) : (
            <p className="text-sm text-ink-3">No message — just the details above.</p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <a href={`tel:${enquiry.phone.replace(/\s/g, "")}`} className="btn btn-deep btn-sm tabular-nums">
              <PhoneIcon aria-hidden className="h-4 w-4" />
              {enquiry.phone}
            </a>
            {enquiry.email ? (
              <a href={`mailto:${enquiry.email}`} className="btn btn-outline btn-sm">
                <EnvelopeIcon aria-hidden className="h-4 w-4" />
                Email
              </a>
            ) : null}
            {enquiry.cv ? (
              <a href={enquiry.cv} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                <DocumentTextIcon aria-hidden className="h-4 w-4" />
                CV
              </a>
            ) : null}
            <span className="hidden flex-1 md:block" />
            <div className="flex flex-wrap gap-1">
              {(["contacted", "converted", "closed", "spam"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => update.mutate({ status: value })}
                  disabled={update.isPending || enquiry.status === value}
                  className={cn("btn btn-sm", value === "spam" ? "btn-ghost text-bad" : "btn-ghost")}
                >
                  Mark {value}
                </button>
              ))}
            </div>
          </div>

          <Field label="Note">
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              placeholder="What was said on the call"
              className="field resize-y"
            />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12.5px] text-ink-3">
              {enquiry.handled_by_name
                ? `Last touched by ${enquiry.handled_by_name}${enquiry.handled_at ? ` on ${dayMonth(enquiry.handled_at)}` : ""}`
                : "Not touched yet"}
            </span>
            <button
              type="button"
              onClick={() => update.mutate({ internal_note: note })}
              disabled={update.isPending || note === enquiry.internal_note}
              className="btn btn-outline btn-sm"
            >
              Save the note
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
