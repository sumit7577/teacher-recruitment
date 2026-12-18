"use client";

import { ClipboardDocumentListIcon, EyeIcon, HeartIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "react-toastify";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import EmptyState from "@/components/common/EmptyState";
import Field from "@/components/common/Field";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { TuitionRequirementResp } from "@/networking/types";

import { CLASSES } from "../_components/bits";

const MODES = [
  ["home", "At our home"],
  ["teacher_place", "At the teacher’s place"],
  ["online", "Online"],
  ["either", "Either"],
] as const;

const STATUS_TONE: Record<TuitionRequirementResp["status"], string> = {
  open: "chip-ok",
  filled: "chip-warn",
  closed: "",
};

/** "We need a maths tutor for class 9, twice a week." */
export default function RequirementsPage() {
  const [adding, setAdding] = useState(false);

  const list = useQuery({
    queryKey: ["student", "requirements"],
    queryFn: ApiController.getMyRequirements,
  });

  const rows = list.data?.results ?? [];

  return (
    <>
      <PageHeader
        title="What we need"
        sub="Post what you need and teachers nearby can send an interest request."
        actions={
          <button
            type="button"
            onClick={() => setAdding((on) => !on)}
            aria-expanded={adding}
            className={cn("btn shrink-0", adding ? "btn-outline" : "btn-accent")}
          >
            {adding ? null : <PlusIcon aria-hidden className="h-4 w-4" />}
            {adding ? "Cancel" : "Post what we need"}
          </button>
        }
      />

      {adding ? <RequirementForm onDone={() => setAdding(false)} /> : null}

      <QueryState isLoading={list.isLoading} error={list.error}>
        {rows.length ? (
          <div className="grid gap-4">
            {rows.map((row) => <RequirementRow key={row.id} row={row} />)}
          </div>
        ) : adding ? null : (
          <EmptyState
            icon={ClipboardDocumentListIcon}
            title="Nothing posted yet"
            hint="Tell us the class and the subjects and we will show it to teachers who take home tuition near you."
          >
            <button type="button" onClick={() => setAdding(true)} className="btn btn-accent">
              <PlusIcon aria-hidden className="h-4 w-4" />
              Post what we need
            </button>
          </EmptyState>
        )}
      </QueryState>
    </>
  );
}

function RequirementForm({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState({
    klass: "", subjects: "", medium: "", mode: "home",
    days_per_week: "", preferred_time: "", budget_min: "", budget_max: "",
    teacher_gender: "", description: "",
  });
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const create = useMutation({
    mutationFn: () =>
      ApiController.createRequirement({
        ...form,
        // The API takes a list; the form takes a comma-separated line because
        // a parent types "Maths, Science" faster than they operate a tag input.
        subjects: form.subjects.split(",").map((s) => s.trim()).filter(Boolean),
        days_per_week: form.days_per_week ? Number(form.days_per_week) : null,
        budget_min: form.budget_min ? Number(form.budget_min) : null,
        budget_max: form.budget_max ? Number(form.budget_max) : null,
      }),
    onSuccess: async () => {
      toast.success("Posted.");
      await queryClient.invalidateQueries({ queryKey: ["student", "requirements"] });
      onDone();
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message : "That didn't post.",
      ),
  });

  return (
    <section className="card overflow-hidden">
      <div className="px-5 pt-[18px] sm:px-7 sm:pt-6">
        <h2 className="font-display text-[19px] font-semibold text-ink-1">A new requirement</h2>
      </div>
      <form
        className="grid gap-4 p-5 sm:px-7 sm:pb-7"
        onSubmit={(event) => {
          event.preventDefault();
          create.mutate();
        }}
      >
        <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Field label="Class">
            <select value={form.klass} onChange={(e) => set("klass", e.target.value)} required className="field">
              <option value="">Select</option>
              {CLASSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Subjects" hint="Separate with commas.">
            <input
              value={form.subjects}
              onChange={(e) => set("subjects", e.target.value)}
              placeholder="Maths, Science"
              required
              className="field"
            />
          </Field>
        </div>

        <Field label="Where" group>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MODES.map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-[14px] border px-3.5 py-3 text-sm font-bold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                  form.mode === value
                    ? "border-accent bg-accent-50 text-ink-1"
                    : "border-line bg-surface text-ink-2 hover:border-ink-3",
                )}
              >
                <input
                  type="radio"
                  name="mode"
                  value={value}
                  checked={form.mode === value}
                  onChange={() => set("mode", value)}
                  className="h-4 w-4 shrink-0 accent-[var(--accent)]"
                />
                {label}
              </label>
            ))}
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Medium">
            <select value={form.medium} onChange={(e) => set("medium", e.target.value)} className="field">
              <option value="">Any</option>
              <option value="english">English</option>
              <option value="hindi">Hindi</option>
              <option value="both">Both</option>
            </select>
          </Field>
          <Field label="Days a week">
            <input
              value={form.days_per_week}
              onChange={(e) => set("days_per_week", e.target.value.replace(/\D/g, "").slice(0, 1))}
              inputMode="numeric"
              className="field tabular-nums"
            />
          </Field>
          <Field label="Teacher preference">
            <select
              value={form.teacher_gender}
              onChange={(e) => set("teacher_gender", e.target.value)}
              className="field"
            >
              <option value="">No preference</option>
              <option value="female">Female teacher</option>
              <option value="male">Male teacher</option>
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Budget from" hint="Rupees a month.">
            <input
              value={form.budget_min}
              onChange={(e) => set("budget_min", e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              placeholder="2000"
              className="field tabular-nums"
            />
          </Field>
          <Field label="Budget to" hint="Rupees a month.">
            <input
              value={form.budget_max}
              onChange={(e) => set("budget_max", e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              placeholder="4000"
              className="field tabular-nums"
            />
          </Field>
        </div>

        <Field label="When suits you" hint="e.g. after 5 pm, or weekend mornings.">
          <input
            value={form.preferred_time}
            onChange={(e) => set("preferred_time", e.target.value)}
            className="field"
          />
        </Field>

        <Field label="Anything else">
          <textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={3}
            className="field"
          />
        </Field>

        <div>
          <button type="submit" disabled={create.isPending} className="btn btn-accent">
            {create.isPending ? "Posting…" : "Post this"}
          </button>
        </div>
      </form>
    </section>
  );
}

function RequirementRow({ row }: { row: TuitionRequirementResp }) {
  const [asking, setAsking] = useState(false);
  const cancel = useCallback(() => setAsking(false), []);

  const update = useMutation({
    mutationFn: (status: string) => ApiController.updateRequirement(row.id, { status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["student", "requirements"] });
    },
  });
  const remove = useMutation({
    mutationFn: () => ApiController.deleteRequirement(row.id),
    onSuccess: async () => {
      toast.success("Removed.");
      setAsking(false);
      await queryClient.invalidateQueries({ queryKey: ["student", "requirements"] });
    },
  });

  const title = [row.klass_label, row.subjects.join(", ")].filter(Boolean).join(" · ");

  return (
    <section className="card grid gap-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="font-display text-[21px] font-semibold leading-tight text-ink-1">{title}</h2>
          <p className="mt-1 text-sm text-ink-3">
            {row.mode_label}
            {row.days_per_week ? ` · ${row.days_per_week} days a week` : ""}
            {row.preferred_time ? ` · ${row.preferred_time}` : ""}
          </p>
        </div>
        <span className={cn("chip chip-dot shrink-0", STATUS_TONE[row.status])}>{row.status_label}</span>
      </div>

      <p className="font-bold text-ink-1 tabular-nums">{row.budget_label}</p>
      {row.description ? <p className="text-sm text-ink-2">{row.description}</p> : null}

      <div className="flex flex-wrap gap-1.5">
        <span className="chip tabular-nums">
          <EyeIcon aria-hidden className="h-3.5 w-3.5" />
          Seen by {row.view_count} {row.view_count === 1 ? "teacher" : "teachers"}
        </span>
        <span className="chip chip-accent tabular-nums">
          <HeartIcon aria-hidden className="h-3.5 w-3.5" />
          {row.interests_count} interested
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-3">
        {row.status === "open" ? (
          <button
            type="button"
            onClick={() => update.mutate("filled")}
            disabled={update.isPending}
            className="btn btn-outline btn-sm"
          >
            We found someone
          </button>
        ) : (
          <button
            type="button"
            onClick={() => update.mutate("open")}
            disabled={update.isPending}
            className="btn btn-outline btn-sm"
          >
            Looking again
          </button>
        )}
        <Link href="/student/interests" className="btn btn-ghost btn-sm">See who is interested</Link>
        <button type="button" onClick={() => setAsking(true)} className="btn btn-danger btn-sm ml-auto">
          Remove
        </button>
      </div>

      {asking ? (
        <ConfirmDialog
          title="Remove this requirement?"
          body={`${title} will no longer be shown to teachers. You can post it again at any time.`}
          confirmLabel="Remove"
          busy={remove.isPending}
          onCancel={cancel}
          onConfirm={() => remove.mutate()}
        />
      ) : null}
    </section>
  );
}
