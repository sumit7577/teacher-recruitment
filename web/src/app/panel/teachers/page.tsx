"use client";

import { AcademicCapIcon, CheckIcon, ClockIcon, XCircleIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import Drawer from "@/components/common/Drawer";
import Field from "@/components/common/Field";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";
import type { TeacherDocumentResp, TeacherPanelResp } from "@/networking/types";

import {
  SearchField, Switch, TableCard, Toolbar, VerificationChip, dayMonth, postShort, useOfficeCounts,
} from "../_components/office";

/**
 * "A teacher's documents ticked off one by one, with who verified them."
 *
 * Verifying is one click per document and it records who did it — the signature is
 * what makes the firm's promise to schools answerable. A rejection requires a
 * reason, because the teacher is shown it and a rejection they cannot act on is a
 * phone call.
 */
type Tab = "" | "pending" | "verified" | "rejected";

const TABS: { value: Tab; label: string }[] = [
  { value: "", label: "All" },
  { value: "pending", label: "To verify" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

export default function PanelTeachers() {
  const search = useSearchParams();
  const params = useMemo(() => new URLSearchParams(search?.toString() ?? ""), [search]);
  const [verification, setVerification] = useState<Tab>((params.get("verification") ?? "") as Tab);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const counts = useOfficeCounts();
  const close = useCallback(() => setOpenId(null), []);

  const teachers = useQuery({
    queryKey: ["panel", "teachers", { verification, query, page }],
    queryFn: () =>
      ApiController.panelTeachers({
        ...(verification ? { verification } : {}),
        ...(query ? { q: query } : {}),
        page,
      }),
  });

  const detail = useQuery({
    queryKey: ["panel", "teacher", openId],
    queryFn: () => ApiController.panelTeacher(openId as string),
    enabled: Boolean(openId),
  });

  const known: Partial<Record<Tab, number | undefined>> = { pending: counts?.teachers_unverified };
  const rows = teachers.data?.results ?? [];

  return (
    <>
      <PageHeader title="Teachers" sub="Everyone who has registered on the website or the app." />

      <div className="flex flex-col gap-4">
        <Segmented
          label="Verification"
          options={TABS.map((tab) => ({
            ...tab,
            count: tab.value === verification ? teachers.data?.count : known[tab.value],
          }))}
          value={verification}
          onChange={(value) => { setVerification(value); setPage(1); }}
        />
        <Toolbar>
          <SearchField
            value={query}
            onChange={(value) => { setQuery(value); setPage(1); }}
            placeholder="Search a name, a number or a subject"
            label="Search teachers"
          />
        </Toolbar>
      </div>

      <QueryState
        isLoading={teachers.isLoading}
        error={teachers.error}
        isEmpty={rows.length === 0}
        emptyTitle="No teachers here"
        emptyHint="Teachers appear as they register on the website or in the app."
      >
        <TableCard>
          <table className="tbl">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>Teaches</th>
                <th>Activity</th>
                <th>Documents</th>
                <th>Verification</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const pending = row.documents.filter((document) => document.status === "pending").length;
                return (
                  <tr key={row.id} className="row-click" onClick={() => setOpenId(row.id)}>
                    <td>
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={row.name || "Unnamed"} />
                        <div className="min-w-0">
                          <button type="button" className="block text-left font-bold text-ink-1 hover:underline">
                            {row.name || "Unnamed"}
                          </button>
                          <span className="block text-[12.5px] text-ink-3 tabular-nums">+91 {row.phone}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Teaches">
                      <span className="min-w-0 text-right min-[760px]:text-left">
                        <span className="block text-ink-1">
                          {postShort(row.post_label)}
                          {row.subjects.length ? ` · ${row.subjects.join(", ")}` : ""}
                        </span>
                        <span className="block text-[12.5px] text-ink-3">
                          {[row.city, row.experience_label].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </td>
                    <td data-label="Activity">
                      <span className="flex flex-col items-end gap-1.5 min-[760px]:items-start">
                        <span className="text-[13px] text-ink-2 tabular-nums">
                          {row.applications_count} applied · {row.placed_count} placed
                        </span>
                        <span
                          className="block h-[5px] w-[110px] overflow-hidden rounded-full bg-surface-3"
                          role="img"
                          aria-label={`Profile ${row.completeness}% complete`}
                        >
                          <span
                            className={cn("block h-full rounded-full", row.completeness >= 100 ? "bg-ok" : "bg-accent")}
                            style={{ width: `${Math.min(100, row.completeness)}%` }}
                          />
                        </span>
                      </span>
                    </td>
                    <td data-label="Documents">
                      {!row.documents.length ? (
                        <span className="chip">None uploaded</span>
                      ) : pending ? (
                        <span className="chip chip-warn tabular-nums">{pending} to check</span>
                      ) : (
                        <span className="chip chip-ok">All checked</span>
                      )}
                    </td>
                    <td data-label="Verification">
                      <VerificationChip status={row.verification} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableCard>
        <Pager page={page} count={teachers.data?.count ?? 0} onChange={setPage} />
      </QueryState>

      {openId && detail.data ? <TeacherDrawer teacher={detail.data} onClose={close} /> : null}
    </>
  );
}

function TeacherDrawer({ teacher, onClose }: { teacher: TeacherPanelResp; onClose: () => void }) {
  const [note, setNote] = useState(teacher.internal_note);
  const facets = useQuery({
    queryKey: ["public", "facets"],
    queryFn: ApiController.getVacancyFacets,
    staleTime: 10 * 60 * 1000,
  });

  const verifyDocument = useMutation({
    mutationFn: (args: { id: string; status: string; note: string }) =>
      ApiController.panelVerifyDocument(teacher.id, args.id, args.status, args.note),
    onSuccess: () => {
      toast.success("Saved. The teacher has been told.");
      queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const update = useMutation({
    mutationFn: (body: { verification?: string; police_verified?: boolean; internal_note?: string }) =>
      ApiController.panelUpdateTeacher(teacher.id, body),
    onSuccess: () => {
      toast.success("Saved.");
      queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const name = teacher.name || "Unnamed";
  const qualificationLabel = (code: string) =>
    facets.data?.taxonomy.qualifications.find((entry) => entry.value === code)?.label ?? code;

  return (
    <Drawer
      title={name}
      crumb={`Teachers / ${name}`}
      onClose={onClose}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onClose} className="btn btn-outline">Close</button>
          <button
            type="button"
            onClick={() => update.mutate({ internal_note: note })}
            disabled={update.isPending || note === teacher.internal_note}
            className="btn btn-accent"
          >
            Save the note
          </button>
        </div>
      }
    >
      <div className="flex items-start gap-4">
        <Avatar name={name} size="lg" />
        <div className="min-w-0 pt-0.5">
          <p className="text-sm text-ink-3 tabular-nums">
            +91 {teacher.phone}
            {teacher.email ? ` · ${teacher.email}` : ""}
          </p>
          <p className="text-[15px] text-ink-2">
            {[postShort(teacher.post_label), teacher.city, teacher.experience_label].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <VerificationChip status={teacher.verification} />
            {teacher.police_verified ? <span className="chip chip-ok">Police verified</span> : null}
          </div>
        </div>
      </div>

      {teacher.headline ? (
        <p className="font-display text-[1.08rem] leading-snug font-medium text-ink-1 italic">“{teacher.headline}”</p>
      ) : null}
      {teacher.about ? <p className="-mt-2 text-sm leading-relaxed text-ink-2">{teacher.about}</p> : null}

      {teacher.qualifications.length ? (
        <div className="flex flex-wrap gap-2">
          {teacher.qualifications.map((code) => (
            <span key={code} className="qual">
              <AcademicCapIcon aria-hidden className="h-4 w-4" />
              {qualificationLabel(code)}
            </span>
          ))}
        </div>
      ) : null}

      <section className="flex flex-col gap-2.5">
        <h3 className="font-sans section-label">Documents — tick them off</h3>
        {teacher.documents.length ? (
          teacher.documents.map((document) => (
            <DocumentCard
              key={document.id}
              document={document}
              busy={verifyDocument.isPending}
              onDecide={(status, reason) => verifyDocument.mutate({ id: document.id, status, note: reason })}
            />
          ))
        ) : (
          <p className="rounded-xl border border-dashed border-line p-4 text-sm text-ink-3">Nothing uploaded yet.</p>
        )}
      </section>

      {teacher.experience.length ? (
        <section className="flex flex-col gap-2">
          <h3 className="font-sans section-label">Where they have taught</h3>
          <ul className="flex flex-col gap-1.5">
            {teacher.experience.map((entry) => (
              <li key={entry.id} className="text-sm text-ink-2">
                <b className="font-semibold text-ink-1">{entry.institution}</b>
                {entry.subject ? ` — ${entry.subject}` : ""}
                {entry.city ? `, ${entry.city}` : ""}
                {entry.is_current ? " (current)" : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="card flex flex-col gap-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
          <Field label="Overall verification">
            <select
              value={teacher.verification}
              onChange={(event) => update.mutate({ verification: event.target.value })}
              className="field"
            >
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </Field>
          <Switch
            checked={teacher.police_verified}
            onChange={(checked) => update.mutate({ police_verified: checked })}
            disabled={update.isPending}
            label="Police verification done"
            className="justify-between py-3 text-[13.5px] font-bold text-ink-1"
          />
        </div>
        <Field label="The office's note" hint="Never shown to the teacher or to a school.">
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            className="field resize-y"
          />
        </Field>
      </section>
    </Drawer>
  );
}

/**
 * One document, as a card. Pending or rejected: Verified, or a reason and
 * Reject. Already verified: who signed it, and a way to take it back — with a
 * reason, like any rejection.
 */
function DocumentCard({
  document, busy, onDecide,
}: {
  document: TeacherDocumentResp;
  busy: boolean;
  onDecide: (status: "verified" | "rejected", reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [reopen, setReopen] = useState(false);
  const verified = document.status === "verified";
  const deciding = !verified || reopen;

  return (
    <div className="card flex flex-col gap-2.5 rounded-2xl px-4 py-3.5">
      <div className="flex items-center gap-2.5">
        {verified ? (
          <CheckIcon aria-hidden className="h-4 w-4 shrink-0 text-ok" />
        ) : document.status === "rejected" ? (
          <XCircleIcon aria-hidden className="h-4 w-4 shrink-0 text-bad" />
        ) : (
          <ClockIcon aria-hidden className="h-4 w-4 shrink-0 text-warn" />
        )}
        <b className="min-w-0 flex-1 text-[14.5px] font-bold text-ink-1">{document.kind_label}</b>
        {document.file ? (
          <a
            href={document.file}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-bold text-accent hover:underline"
          >
            Open it
          </a>
        ) : null}
      </div>

      {document.verified_by_name ? (
        <p className="text-[12.5px] text-ink-3">
          {document.status_label} by {document.verified_by_name}
          {document.verified_at ? `, ${dayMonth(document.verified_at)}` : ""}
          {verified && !reopen ? (
            <>
              {" · "}
              <button type="button" onClick={() => setReopen(true)} className="font-semibold text-ink-2 underline hover:text-ink-1">
                Change
              </button>
            </>
          ) : null}
        </p>
      ) : null}
      {document.note ? <p className="text-[12.5px] font-semibold text-bad">{document.note}</p> : null}

      {deciding ? (
        <div className="flex flex-wrap items-center gap-2">
          {!verified ? (
            <button
              type="button"
              onClick={() => onDecide("verified", "")}
              disabled={busy}
              className="btn btn-ok btn-sm"
            >
              <CheckIcon aria-hidden className="h-4 w-4" />
              Verified
            </button>
          ) : null}
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Why not? (the teacher is shown this)"
            aria-label={`Reason for rejecting ${document.kind_label}`}
            className="field min-w-[10rem] flex-1 py-1.5 text-[13.5px]"
          />
          <button
            type="button"
            onClick={() => onDecide("rejected", reason)}
            disabled={busy || !reason.trim()}
            title="A reason is required — the teacher is shown it"
            className="btn btn-danger btn-sm"
          >
            Reject
          </button>
        </div>
      ) : null}
    </div>
  );
}
