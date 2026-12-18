"use client";

import { ArrowUpTrayIcon, EyeIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useCallback, useId, useRef, useState } from "react";
import { toast } from "react-toastify";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { TeacherDocumentResp } from "@/networking/types";

/**
 * Upload, review and withdraw a set of documents.
 *
 * The institution's locker (item 13) and the family's (items 16–19) are the
 * same screen over different kinds, so they are one component — the teacher's
 * is not, because it carries "choose later" and the completeness nag that
 * neither of the others has.
 *
 * Everything that differs between the two is a prop, and the kinds come from
 * the server rather than from a list written out here: the two endpoints
 * already know what they accept, and a client that restates it is a client
 * that will one day disagree.
 */
export default function DocumentLocker({
  queryKey,
  title,
  blurb,
  fetch,
  upload,
  remove,
  footnote,
}: {
  queryKey: string[];
  title: string;
  blurb: string;
  fetch: () => Promise<{
    documents: TeacherDocumentResp[];
    kinds: { kind: string; label: string }[];
  }>;
  upload: (form: FormData) => Promise<TeacherDocumentResp>;
  remove: (id: string) => Promise<void>;
  footnote?: string;
}) {
  const locker = useQuery({ queryKey, queryFn: fetch });
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [kind, setKind] = useState("");
  const [removing, setRemoving] = useState<TeacherDocumentResp | null>(null);
  const kindId = useId();
  const stopRemoving = useCallback(() => setRemoving(null), []);

  const send = useMutation({
    mutationFn: (form: FormData) => upload(form),
    onSuccess: () => {
      toast.success("Uploaded. The office will check it.");
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (error: unknown) => {
      if (error instanceof ClientError && error.errors) {
        toast.error(Object.values(error.errors)[0] ?? error.message);
        return;
      }
      toast.error(error instanceof Error ? error.message : "That did not upload.");
    },
  });

  const withdraw = useMutation({
    mutationFn: (id: string) => remove(id),
    onSuccess: () => {
      setRemoving(null);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => toast.error("That did not come off."),
  });

  const kinds = locker.data?.kinds ?? [];
  const held = locker.data?.documents ?? [];
  // The first kind, once they have loaded. Not a hardcoded default, which
  // would silently upload the wrong thing if the list ever changes.
  const chosen = kind || kinds[0]?.kind || "";

  return (
    <section className="card flex flex-col gap-5 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-[1.25rem] font-semibold text-ink-1">{title}</h2>
        <p className="mt-1 text-[13.5px] text-ink-2">{blurb}</p>
      </div>

      <QueryState isLoading={locker.isLoading} error={locker.error} loadingLabel="Loading documents">
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor={kindId} className="label">What are you uploading?</label>
              <select
                id={kindId}
                value={chosen}
                onChange={(event) => setKind(event.target.value)}
                className="field"
              >
                {kinds.map((entry) => (
                  <option key={entry.kind} value={entry.kind}>{entry.label}</option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <span className="label" aria-hidden>The file</span>
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file || !chosen) return;
                  const form = new FormData();
                  form.set("kind", chosen);
                  form.set("file", file);
                  send.mutate(form);
                  // Cleared so re-picking the same file fires change again —
                  // otherwise a failed upload cannot be retried without
                  // choosing a different file.
                  event.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={send.isPending || !chosen}
                className="flex w-full items-center gap-3 rounded-[13px] border border-dashed border-line bg-paper px-3 py-2.5 text-left transition-colors hover:border-accent-200 hover:bg-accent-50 disabled:opacity-60"
              >
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-accent-100 text-accent-text">
                  <ArrowUpTrayIcon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink-1">
                    {send.isPending ? "Uploading…" : "Choose a file"}
                  </span>
                  <span className="block truncate text-xs text-ink-3">PDF or a clear photo</span>
                </span>
              </button>
            </div>
          </div>

          <p className="-mt-2 text-xs text-ink-3">
            {footnote ?? "PDF or a clear photo, up to 10 MB. Uploading the same kind again replaces it."}
          </p>

          {held.length ? (
            <ul className="flex flex-col gap-2">
              {held.map((document) => (
                <LockerRow
                  key={document.id}
                  document={document}
                  onRemove={() => setRemoving(document)}
                  removing={withdraw.isPending}
                />
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-ink-3">
              Nothing uploaded yet.
            </p>
          )}
        </>
      </QueryState>

      {removing ? (
        <ConfirmDialog
          title={`Remove the ${removing.kind_label.toLowerCase()}?`}
          body={
            removing.status === "verified"
              ? "It has already been verified. If you upload it again, the office checks it again from the start."
              : "The office will not see it any more. You can upload it again at any time."
          }
          confirmLabel={withdraw.isPending ? "Removing…" : "Remove it"}
          onConfirm={() => withdraw.mutate(removing.id)}
          onCancel={stopRemoving}
          busy={withdraw.isPending}
        />
      ) : null}
    </section>
  );
}

const CHIP: Record<string, string> = {
  verified: "chip-ok",
  rejected: "chip-bad",
  pending: "chip-warn",
};

/** The file's type as the tile shows it — "PDF", "JPG" — from its address. */
function fileType(url: string): string {
  const match = /\.([a-z0-9]{2,4})(?:[?#]|$)/i.exec(url || "");
  return match ? match[1].toUpperCase().replace("JPEG", "JPG") : "FILE";
}

function LockerRow({
  document, onRemove, removing,
}: {
  document: TeacherDocumentResp;
  onRemove: () => void;
  removing: boolean;
}) {
  const line =
    document.status === "verified"
      ? `Verified${document.verified_by_name ? ` by ${document.verified_by_name}` : ""}`
      : document.status === "rejected"
        ? `Rejected${document.verified_by_name ? ` by ${document.verified_by_name}` : ""}`
        : "Pending — the office will check it";

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 py-3 sm:flex-nowrap">
      <span
        aria-hidden
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[10.5px] font-extrabold tracking-wide",
          document.status === "rejected" ? "bg-bad-soft text-bad" : "bg-surface-2 text-ink-2",
        )}
      >
        {fileType(document.file)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink-1">{document.kind_label}</p>
        <p className="text-xs text-ink-3">{line}</p>
        {document.note ? <p className="mt-1 text-xs font-semibold text-bad">{document.note}</p> : null}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <span className={cn("chip chip-dot mr-1", CHIP[document.status])}>{document.status_label}</span>
        {document.file ? (
          <a
            href={document.file}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${document.kind_label}`}
            title="View"
            className="icon-btn"
          >
            <EyeIcon className="h-[18px] w-[18px]" />
          </a>
        ) : null}
        <button
          type="button"
          onClick={onRemove}
          disabled={removing}
          aria-label={`Remove ${document.kind_label}`}
          title="Remove"
          className="icon-btn hover:text-bad"
        >
          <TrashIcon className="h-[18px] w-[18px]" />
        </button>
      </div>
    </li>
  );
}
