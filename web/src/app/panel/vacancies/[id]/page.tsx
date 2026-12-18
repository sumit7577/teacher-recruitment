"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";

import Field from "@/components/common/Field";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import VacancyForm, { draftFrom, toPayload, type VacancyDraft } from "@/components/workspace/VacancyForm";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";

/** Editing a vacancy. Publishing stays a separate action, so a typo fix cannot
 *  accidentally push a notification to every matching teacher. */
export default function PanelVacancyEdit() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const vacancy = useQuery({
    queryKey: ["panel", "vacancy", id],
    queryFn: () => ApiController.panelVacancy(id),
    enabled: Boolean(id),
  });
  const facets = useQuery({
    queryKey: ["public", "facets"],
    queryFn: ApiController.getVacancyFacets,
    staleTime: 10 * 60 * 1000,
  });

  const [draft, setDraft] = useState<VacancyDraft | null>(null);
  const [note, setNote] = useState("");
  const [loadedId, setLoadedId] = useState<string | null>(null);

  // Seed the form from the server copy once, and re-seed if the id changes.
  if (vacancy.data && loadedId !== vacancy.data.id) {
    setDraft(draftFrom(vacancy.data));
    setNote(vacancy.data.internal_note);
    setLoadedId(vacancy.data.id);
  }

  const live = Boolean(vacancy.data?.published_at) && ["live", "shortlisting"].includes(vacancy.data?.status ?? "");

  const save = useMutation({
    mutationFn: () => ApiController.panelUpdateVacancy(id, toPayload(draft as VacancyDraft)),
    onSuccess: () => {
      toast.success("Saved.");
      queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
    onError: (error: unknown) => {
      if (error instanceof ClientError && error.errors) {
        toast.error(Object.values(error.errors)[0] ?? error.message);
        return;
      }
      toast.error(error instanceof Error ? error.message : "That did not save.");
    },
  });

  const saveNote = useMutation({
    mutationFn: () => ApiController.panelVacancyAction(id, "note", { note }),
    onSuccess: () => {
      toast.success("Note saved.");
      queryClient.invalidateQueries({ queryKey: ["panel", "vacancy", id] });
    },
  });

  return (
    <QueryState isLoading={vacancy.isLoading} error={vacancy.error} loadingLabel="Loading the vacancy">
      {vacancy.data && draft ? (
        <>
          <PageHeader
            back={{ href: "/panel/vacancies", label: "All vacancies" }}
            title={vacancy.data.title}
            sub={`${vacancy.data.institution} · ${vacancy.data.city}`}
            actions={
              <>
                <span className={cn("chip chip-dot", live ? "chip-ok" : vacancy.data.status === "draft" || vacancy.data.status === "pending_review" ? "chip-warn" : undefined)}>
                  {live ? "Live" : vacancy.data.status_label}
                </span>
                <span className="chip tabular-nums">{vacancy.data.view_count} views</span>
                <Link href={`/panel/applications?vacancy=${id}`} className="btn btn-outline btn-sm tabular-nums">
                  {vacancy.data.applications_count} applicants
                </Link>
              </>
            }
          />

          <VacancyForm
            draft={draft}
            onChange={setDraft}
            facets={facets.data ?? null}
            institutionName={vacancy.data.institution}
            institutionInitials={vacancy.data.initials}
            showInstitutionType
            after={
              <>
                <section className="card flex flex-col gap-3 p-5 sm:p-7">
                  <Field label="The office's note" hint="Never shown to the teacher or the institution.">
                    <textarea
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      rows={3}
                      className="field resize-y"
                    />
                  </Field>
                  <div>
                    <button
                      type="button"
                      onClick={() => saveNote.mutate()}
                      disabled={saveNote.isPending || note === vacancy.data.internal_note}
                      className="btn btn-outline btn-sm"
                    >
                      Save the note
                    </button>
                  </div>
                </section>

                <div className="savebar">
                  <span className="text-[13px] text-ink-3">
                    Saving does not notify anyone — publishing is its own button on the list.
                  </span>
                  <button
                    type="button"
                    onClick={() => save.mutate()}
                    disabled={save.isPending}
                    className="btn btn-accent"
                  >
                    {save.isPending ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </>
            }
          />
        </>
      ) : null}
    </QueryState>
  );
}
