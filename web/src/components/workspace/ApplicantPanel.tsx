"use client";

import { CalendarDaysIcon, CheckIcon, ClockIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import Banner from "@/components/common/Banner";
import DateTile from "@/components/common/DateTile";
import Drawer from "@/components/common/Drawer";
import Field from "@/components/common/Field";
import StageBadge from "@/components/workspace/StageBadge";
import StageTracker from "@/components/workspace/StageTracker";
import { cn } from "@/lib/cn";
import { queryClient } from "@/queryClient";
import type { ApplicantDetail, ApplicantPanel as Applicant } from "@/networking/types";

/**
 * One applicant, opened as a side panel.
 *
 * "An applicant with documents verified, the progress so far, and Make an offer at
 * the end of it."
 *
 * The actions are passed in rather than chosen here, because the school and the
 * office can do different things to the same application — a school may shortlist
 * and reject, but only the office may mark a placement, which is what the firm
 * invoices for. The backend refuses either way; this just does not offer it.
 *
 * Booking the demo class and making the offer open as a sheet that takes over
 * the panel's body, with its own Cancel — rather than a dialog on top of a
 * dialog, which would put two Escape handlers and two focus traps on one key.
 */
export type StageAction = {
  stage: string;
  label: string;
  variant?: "accent" | "deep" | "outline" | "ghost" | "danger" | "ok";
};

/** The names of the document kinds, as `app/taxonomy.py` writes them. The
 *  card carries only the kinds (`cv`, `id_proof`), not their labels. */
const DOCUMENT_LABEL: Record<string, string> = {
  cv: "CV / Resume",
  photo: "Photograph",
  signature: "Signature",
  id_proof: "ID proof",
  marksheet: "Marksheet",
  graduation: "Graduation certificate",
  post_graduation: "Post-graduation certificate",
  bed: "B.Ed certificate",
  deled: "D.El.Ed / NTT certificate",
  ctet: "CTET / TET scorecard",
  net: "NET / SET certificate",
  phd: "PhD certificate",
  rci: "RCI registration",
  experience: "Experience letter",
  salary_slip: "Salary slip",
  police: "Police verification",
  other: "Other",
};

const documentLabel = (kind: string) => {
  const label = DOCUMENT_LABEL[kind] ?? kind.replace(/_/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
};

export default function ApplicantPanel({
  applicant, stages, onClose, onStage, onDemo, onOffer, extra, crumb,
}: {
  applicant: ApplicantDetail | Applicant;
  stages: StageAction[];
  onClose: () => void;
  onStage: (stage: string, note: string) => Promise<unknown>;
  onDemo?: (body: Record<string, unknown>) => Promise<unknown>;
  onOffer?: (body: Record<string, unknown>) => Promise<unknown>;
  extra?: React.ReactNode;
  /** The small line above the name. Defaults to "Applicants / Name" for a
   *  school and "Applications / Name" for the office. */
  crumb?: string;
}) {
  const [note, setNote] = useState("");
  const [sheet, setSheet] = useState<"none" | "demo" | "offer">("none");
  const top = useRef<HTMLDivElement | null>(null);

  // Opening or closing a sheet swaps the whole body — start it at the top.
  useEffect(() => {
    top.current?.closest('[role="dialog"]')?.scrollTo({ top: 0 });
  }, [sheet]);

  const move = useMutation({
    mutationFn: (stage: string) => onStage(stage, note),
    onSuccess: () => {
      toast.success("Saved. The teacher has been told.");
      setNote("");
      queryClient.invalidateQueries();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const teacher = applicant.teacher;
  const office = "school_name" in applicant;
  const docs = Object.entries(teacher.documents_verified ?? {});
  const tracked = !["rejected", "withdrawn"].includes(applicant.stage);
  const demos = "demo_classes" in applicant ? applicant.demo_classes : [];
  const offer = "offer" in applicant ? applicant.offer : null;
  const outcome = "outcome_note" in applicant ? applicant.outcome_note : "";

  const facts = [
    teacher.post_label?.split(" — ")[0],
    teacher.subjects.length ? teacher.subjects.join(", ") : "",
    teacher.city,
    teacher.experience_label,
    teacher.highest_qualification,
  ].filter(Boolean);

  const footer =
    sheet === "none" && (onDemo || onOffer) ? (
      <div className="grid gap-2.5 sm:auto-cols-fr sm:grid-flow-col">
        {onDemo ? (
          <button type="button" onClick={() => setSheet("demo")} className="btn btn-accent">
            <CalendarDaysIcon aria-hidden className="h-4 w-4" />
            Book the demo class
          </button>
        ) : null}
        {onOffer ? (
          <button type="button" onClick={() => setSheet("offer")} className="btn btn-deep">
            Make an offer
          </button>
        ) : null}
      </div>
    ) : undefined;

  return (
    <Drawer
      title={teacher.name}
      crumb={crumb ?? `${office ? "Applications" : "Applicants"} / ${teacher.name}`}
      onClose={onClose}
      footer={footer}
    >
      <div ref={top} className="contents" />

      {sheet === "demo" && onDemo ? (
        <DemoSheet onCancel={() => setSheet("none")} onSubmit={onDemo} />
      ) : sheet === "offer" && onOffer ? (
        <OfferSheet onCancel={() => setSheet("none")} onSubmit={onOffer} />
      ) : (
        <>
          <div className="flex items-start gap-4">
            <Avatar name={teacher.name} size="lg" />
            <div className="min-w-0 pt-0.5">
              <p className="text-[15px] leading-snug text-ink-2">{facts.join(" · ")}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <StageBadge stage={applicant.stage} label={applicant.stage_label} />
                {teacher.verification === "verified" ? (
                  <span className="chip chip-ok">Teacher verified</span>
                ) : (
                  <span className="chip chip-warn">Not verified yet</span>
                )}
                {teacher.police_verified ? <span className="chip chip-ok">Police verified</span> : null}
              </div>
            </div>
          </div>

          <div className="card px-3 pt-4 pb-3.5 sm:px-4">
            {tracked ? (
              <StageTracker stage={applicant.stage} label={applicant.stage_label} />
            ) : (
              <p className="px-1 text-sm font-semibold text-ink-3">
                {applicant.stage_label}
                {outcome ? ` — ${outcome}` : ""}
              </p>
            )}
          </div>

          <section className="card flex flex-col gap-2.5 p-5">
            <p className="section-label">
              For {applicant.vacancy_title}
              {office ? ` · ${(applicant as Applicant).school_name}` : ""}
            </p>
            {teacher.headline ? (
              <p className="font-display text-[1.08rem] leading-snug font-medium text-ink-1 italic">
                “{teacher.headline}”
              </p>
            ) : null}
            {teacher.about ? <p className="text-sm leading-relaxed text-ink-2">{teacher.about}</p> : null}
            {applicant.cover_note ? (
              <div className="mt-1 rounded-2xl border border-[color-mix(in_oklab,var(--info)_22%,transparent)] bg-info-soft px-4 py-3">
                <p className="text-[13px] font-bold text-ink-1">From the teacher</p>
                <p className="mt-0.5 text-sm text-ink-2">{applicant.cover_note}</p>
              </div>
            ) : null}
          </section>

          {/* The ticks. "Each document marked verified" — this is what the school is
              paying for, so it is above the actions rather than buried under them. */}
          <section className="flex flex-col gap-2">
            <h3 className="font-sans section-label">Documents</h3>
            {docs.length ? (
              <ul className="flex flex-col gap-2">
                {docs.map(([kind, verified]) => (
                  <li
                    key={kind}
                    className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5"
                  >
                    {verified ? (
                      <CheckIcon aria-hidden className="h-4 w-4 shrink-0 text-ok" />
                    ) : (
                      <ClockIcon aria-hidden className="h-4 w-4 shrink-0 text-warn" />
                    )}
                    <span className={cn("min-w-0 flex-1 text-sm font-semibold", verified ? "text-ink-1" : "text-ink-2")}>
                      {documentLabel(kind)}
                      {verified ? "" : " — being checked"}
                    </span>
                    {verified ? <span className="text-xs text-ink-3">Verified</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-line p-3.5 text-sm text-ink-3">Nothing uploaded yet.</p>
            )}
            {applicant.documents_pending.length ? (
              <p className="text-[13px] font-semibold text-warn">
                Still to verify: {applicant.documents_pending.map(documentLabel).join(", ")}. Our office is on it.
              </p>
            ) : null}
          </section>

          {demos.length ? (
            <section className="flex flex-col gap-2">
              <h3 className="font-sans section-label">{demos.length === 1 ? "Demo class" : "Demo classes"}</h3>
              {demos.map((demo) => {
                const ahead = demo.status === "scheduled";
                return (
                  <div key={demo.id} className="card flex items-start gap-3.5 p-3.5">
                    <DateTile date={demo.scheduled_at} hot={ahead} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-ink-1 tabular-nums">
                        {new Date(demo.scheduled_at).toLocaleString("en-IN", {
                          weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
                        })}
                      </p>
                      <p className="text-[13px] text-ink-2">
                        {demo.topic}
                        {demo.grade ? ` · ${demo.grade}` : ""} · {demo.duration_minutes} min · {demo.mode_label}
                      </p>
                      {demo.venue ? <p className="text-[13px] text-ink-3">{demo.venue}</p> : null}
                      {demo.panel ? <p className="text-[13px] text-ink-3">Watched by {demo.panel}</p> : null}
                      {demo.feedback ? <p className="mt-1.5 text-sm text-ink-2">{demo.feedback}</p> : null}
                    </div>
                    <span className={cn("chip chip-dot shrink-0", demo.status === "scheduled" ? "chip-warn" : "chip-ok")}>
                      {demo.status_label}
                    </span>
                  </div>
                );
              })}
            </section>
          ) : null}

          {offer ? (
            <Banner tone="ok" icon={CheckIcon} title={`Offer ${offer.status_label.toLowerCase()}`}>
              {offer.salary_lpa ? `₹${offer.salary_lpa} LPA` : "Salary not recorded"}
              {offer.joining_date ? ` · joining ${offer.joining_date}` : ""}
              {offer.terms ? `. ${offer.terms}` : ""}
            </Banner>
          ) : null}

          {extra}

          <section className="card flex flex-col gap-4 p-5">
            <Field label="A note" hint="Shown to the teacher when you are not selecting them.">
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={2}
                className="field resize-y"
              />
            </Field>
            <div>
              <h3 className="font-sans section-label mb-2.5">Move to</h3>
              <div className="flex flex-wrap gap-2">
                {stages.map((action) => (
                  <button
                    key={action.stage}
                    type="button"
                    onClick={() => move.mutate(action.stage)}
                    disabled={move.isPending || applicant.stage === action.stage}
                    className={cn("btn btn-sm", `btn-${action.stage === "rejected" ? "danger" : action.variant ?? "outline"}`)}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </Drawer>
  );
}

/** Topic and grade are required here because the backend requires them — the whole
 *  promise is that a teacher knows both in advance. */
function DemoSheet({
  onCancel, onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [form, setForm] = useState({
    scheduled_at: "", duration_minutes: 30, topic: "", grade: "",
    mode: "in_person", venue: "", meeting_link: "", panel: "",
  });
  const first = useRef<HTMLInputElement | null>(null);
  useEffect(() => { first.current?.focus(); }, []);

  const book = useMutation({
    mutationFn: () =>
      onSubmit({
        ...form,
        // datetime-local gives "2026-11-20T10:30" with no zone; the server reads it
        // as its own timezone (Asia/Kolkata), which is what the school meant.
        scheduled_at: form.scheduled_at,
      }),
    onSuccess: () => {
      toast.success("Booked. The teacher sees the date immediately.");
      queryClient.invalidateQueries();
      onCancel();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not book."),
  });

  const ready = Boolean(form.scheduled_at && form.topic && form.grade);

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready && !book.isPending) book.mutate();
      }}
    >
      <SheetHead
        title="Book the demo class"
        sub="The topic and the class are required — the teacher is told both as soon as you save."
      />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
        <Field label="Date and time">
          <input
            ref={first}
            type="datetime-local"
            value={form.scheduled_at}
            onChange={(event) => setForm({ ...form, scheduled_at: event.target.value })}
            className="field"
          />
        </Field>
        <Field label="Minutes">
          <input
            type="number"
            min={10}
            value={form.duration_minutes}
            onChange={(event) => setForm({ ...form, duration_minutes: Number(event.target.value) || 30 })}
            className="field tabular-nums"
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Topic">
          <input
            value={form.topic}
            onChange={(event) => setForm({ ...form, topic: event.target.value })}
            placeholder="Electrostatics"
            className="field"
          />
        </Field>
        <Field label="Class">
          <input
            value={form.grade}
            onChange={(event) => setForm({ ...form, grade: event.target.value })}
            placeholder="Class XII"
            className="field"
          />
        </Field>
      </div>
      <Field label="Where" group>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {([
            ["in_person", "At the institution", "Venue below"],
            ["online", "Online", "Send a meeting link"],
          ] as const).map(([value, title, hint]) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-2xl border bg-surface p-3.5 transition-colors",
                form.mode === value ? "border-accent bg-accent-50" : "border-line hover:border-ink-3",
              )}
            >
              <input
                type="radio"
                name="demo-mode"
                value={value}
                checked={form.mode === value}
                onChange={() => setForm({ ...form, mode: value })}
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
              />
              <span>
                <span className="block text-sm font-bold text-ink-1">{title}</span>
                <span className="block text-xs text-ink-3">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </Field>
      {form.mode === "online" ? (
        <Field label="Meeting link">
          <input
            value={form.meeting_link}
            onChange={(event) => setForm({ ...form, meeting_link: event.target.value })}
            placeholder="https://…"
            className="field"
          />
        </Field>
      ) : (
        <Field label="Venue (optional)">
          <input
            value={form.venue}
            onChange={(event) => setForm({ ...form, venue: event.target.value })}
            placeholder="Senior wing, Room 14"
            className="field"
          />
        </Field>
      )}
      <Field label="Who will watch it (optional)">
        <input
          value={form.panel}
          onChange={(event) => setForm({ ...form, panel: event.target.value })}
          placeholder="HOD and Vice Principal"
          className="field"
        />
      </Field>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <button type="button" onClick={onCancel} className="btn btn-ghost">Cancel</button>
        <button type="submit" disabled={book.isPending || !ready} className="btn btn-accent">
          {book.isPending ? "Booking…" : "Book it"}
        </button>
      </div>
    </form>
  );
}

function OfferSheet({
  onCancel, onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [form, setForm] = useState({ salary_lpa: "", joining_date: "", terms: "" });
  const first = useRef<HTMLInputElement | null>(null);
  useEffect(() => { first.current?.focus(); }, []);

  const send = useMutation({
    mutationFn: () =>
      onSubmit({
        salary_lpa: form.salary_lpa || null,
        joining_date: form.joining_date || null,
        terms: form.terms,
      }),
    onSuccess: () => {
      toast.success("Offer sent. The teacher has been notified.");
      queryClient.invalidateQueries();
      onCancel();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not send."),
  });

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!send.isPending) send.mutate();
      }}
    >
      <SheetHead title="Make an offer" sub="The teacher is notified straight away and sees it on their application." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Salary (LPA)">
          <input
            ref={first}
            value={form.salary_lpa}
            onChange={(event) => setForm({ ...form, salary_lpa: event.target.value.replace(/[^\d.]/g, "") })}
            inputMode="decimal"
            className="field tabular-nums"
          />
        </Field>
        <Field label="Joining date">
          <input
            type="date"
            value={form.joining_date}
            onChange={(event) => setForm({ ...form, joining_date: event.target.value })}
            className="field"
          />
        </Field>
      </div>
      <Field label="Terms (optional)">
        <textarea
          value={form.terms}
          onChange={(event) => setForm({ ...form, terms: event.target.value })}
          rows={3}
          placeholder="Probation, accommodation, notice period…"
          className="field resize-y"
        />
      </Field>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <button type="button" onClick={onCancel} className="btn btn-ghost">Cancel</button>
        <button type="submit" disabled={send.isPending} className="btn btn-deep">
          {send.isPending ? "Sending…" : "Send the offer"}
        </button>
      </div>
    </form>
  );
}

function SheetHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h3 className="font-display text-[1.4rem] font-semibold text-ink-1">{title}</h3>
      <p className="mt-1 text-sm text-ink-2">{sub}</p>
    </div>
  );
}
