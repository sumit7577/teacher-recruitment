"use client";

import { BuildingLibraryIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import Field from "@/components/common/Field";
import ApiController from "@/networking";
import type { TeacherExperienceResp, TeacherProfileResp, VacancyFacets } from "@/networking/types";
import { queryClient } from "@/queryClient";

import Panel from "../Panel";

const EMPTY = {
  institution: "", post: "", subject: "", city: "", is_current: false,
  started_on: "", ended_on: "",
};

function years(entry: TeacherExperienceResp): string | null {
  const from = entry.started_on ? new Date(entry.started_on).getFullYear() : null;
  const to = entry.is_current ? "now" : entry.ended_on ? new Date(entry.ended_on).getFullYear() : null;
  if (!from && !to) return null;
  return `${from ?? "…"} – ${to ?? "…"}`;
}

/** Where they have taught. */
export default function Experience({
  profile, facets,
}: {
  profile: TeacherProfileResp;
  facets: VacancyFacets | null;
}) {
  const [adding, setAdding] = useState(false);
  const [row, setRow] = useState(EMPTY);
  const [removing, setRemoving] = useState<TeacherExperienceResp | null>(null);

  const add = useMutation({
    mutationFn: () =>
      ApiController.addTeacherExperience({
        ...row,
        // Django's DateField rejects "", and these are genuinely optional.
        started_on: row.started_on || null,
        ended_on: row.ended_on || null,
      }),
    onSuccess: () => {
      setAdding(false);
      setRow(EMPTY);
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not save."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => ApiController.deleteTeacherExperience(id),
    onSuccess: () => {
      setRemoving(null);
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
    },
  });

  return (
    <Panel
      title="Where you have taught"
      sub="A school reads this on your applicant card, and the office checks it against your experience letters."
    >
      <div className="grid gap-3">
        {profile.experience.length ? (
          <ul className="grid gap-2.5">
            {profile.experience.map((entry) => {
              const span = years(entry);
              return (
                <li key={entry.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-2xl border border-line bg-surface px-4 py-3.5">
                  <span aria-hidden className="grid h-12 w-[42px] shrink-0 place-items-center rounded-[10px] bg-surface-2 text-ink-2">
                    <BuildingLibraryIcon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate text-[14.5px] font-bold text-ink-1">{entry.institution}</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-3">
                      {[entry.post_label, entry.subject, entry.city].filter(Boolean).join(" · ")}
                      {entry.is_current ? " · current" : ""}
                    </p>
                  </div>
                  {span ? <span className="text-[13px] font-semibold tabular-nums text-ink-3">{span}</span> : null}
                  <button
                    type="button"
                    onClick={() => setRemoving(entry)}
                    aria-label={`Remove ${entry.institution}`}
                    className="icon-btn hover:text-bad"
                  >
                    <TrashIcon aria-hidden className="h-[18px] w-[18px]" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">Nothing added yet.</p>
        )}

        {!adding ? (
          <button type="button" onClick={() => setAdding(true)} className="btn btn-outline btn-sm w-fit">
            <PlusIcon aria-hidden className="h-4 w-4" />
            Add a school
          </button>
        ) : (
          <div className="grid gap-4 rounded-2xl bg-paper p-4 sm:p-[18px]">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Institution">
                <input
                  value={row.institution}
                  onChange={(event) => setRow({ ...row, institution: event.target.value })}
                  className="field"
                />
              </Field>
              <Field label="City">
                <input
                  value={row.city}
                  onChange={(event) => setRow({ ...row, city: event.target.value })}
                  className="field"
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Post">
                <select
                  value={row.post}
                  onChange={(event) => setRow({ ...row, post: event.target.value })}
                  className="field"
                >
                  <option value="">Choose</option>
                  {(facets?.taxonomy.posts ?? []).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Subject">
                <input
                  value={row.subject}
                  onChange={(event) => setRow({ ...row, subject: event.target.value })}
                  className="field"
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="From">
                <input
                  type="date"
                  value={row.started_on}
                  onChange={(event) => setRow({ ...row, started_on: event.target.value })}
                  className="field"
                />
              </Field>
              <Field label="To">
                <input
                  type="date"
                  value={row.ended_on}
                  onChange={(event) => setRow({ ...row, ended_on: event.target.value })}
                  disabled={row.is_current}
                  className="field disabled:opacity-50"
                />
              </Field>
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-[14.5px] text-ink-2">
              <input
                type="checkbox"
                checked={row.is_current}
                onChange={(event) => setRow({ ...row, is_current: event.target.checked, ended_on: "" })}
                className="h-5 w-5 shrink-0 accent-[var(--accent)]"
              />
              I am still here
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => add.mutate()}
                disabled={add.isPending || !row.institution}
                className="btn btn-accent btn-sm"
              >
                {add.isPending ? "Saving…" : "Add"}
              </button>
              <button type="button" onClick={() => setAdding(false)} className="btn btn-ghost btn-sm">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {removing ? (
        <ConfirmDialog
          title={`Remove ${removing.institution}?`}
          body="It comes off your profile and the applicant card a school reads. You can add it again later."
          confirmLabel={remove.isPending ? "Removing…" : "Remove it"}
          busy={remove.isPending}
          onConfirm={() => remove.mutate(removing.id)}
          onCancel={() => setRemoving(null)}
        />
      ) : null}
    </Panel>
  );
}
