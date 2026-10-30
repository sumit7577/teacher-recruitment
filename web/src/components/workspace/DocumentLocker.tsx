"use client";

import {
  ArrowUpTrayIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "react-toastify";

import Column from "@/components/common/Column";
import Row from "@/components/common/Row";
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: () => toast.error("That did not come off."),
  });

  const kinds = locker.data?.kinds ?? [];
  const held = locker.data?.documents ?? [];
  // The first kind, once they have loaded. Not a hardcoded default, which
  // would silently upload the wrong thing if the list ever changes.
  const chosen = kind || kinds[0]?.kind || "";

  return (
    <Column className="card gap-4 p-4 sm:p-5">
      <Column className="gap-1">
        <h2 className="font-display text-base font-bold text-ink-1">{title}</h2>
        <p className="text-sm text-ink-2">{blurb}</p>
      </Column>

      <QueryState isLoading={locker.isLoading} error={locker.error} loadingLabel="Loading documents">
        <>
          <Row className="flex-col gap-2.5 sm:flex-row sm:items-end">
            <Column className="flex-1">
              <label htmlFor={`${queryKey.join("-")}-kind`} className="label">
                What are you uploading?
              </label>
              <select
                id={`${queryKey.join("-")}-kind`}
                value={chosen}
                onChange={(event) => setKind(event.target.value)}
                className="field"
              >
                {kinds.map((entry) => (
                  <option key={entry.kind} value={entry.kind}>{entry.label}</option>
                ))}
              </select>
            </Column>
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
              className="btn btn-accent"
            >
              <ArrowUpTrayIcon aria-hidden className="h-4 w-4" />
              {send.isPending ? "Uploading…" : "Choose a file"}
            </button>
          </Row>

          <p className="-mt-2 text-xs text-ink-3">
            {footnote ?? "PDF or a clear photo, up to 10 MB. Uploading the same kind again replaces it."}
          </p>

          {held.length ? (
            <Column className="gap-2">
              {held.map((document) => (
                <LockerRow
                  key={document.id}
                  document={document}
                  onRemove={() => withdraw.mutate(document.id)}
                  removing={withdraw.isPending}
                />
              ))}
            </Column>
          ) : (
            <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-ink-3">
              Nothing uploaded yet.
            </p>
          )}
        </>
      </QueryState>
    </Column>
  );
}

function LockerRow({
  document, onRemove, removing,
}: {
  document: TeacherDocumentResp;
  onRemove: () => void;
  removing: boolean;
}) {
  const Icon =
    document.status === "verified" ? CheckCircleIcon
      : document.status === "rejected" ? ExclamationCircleIcon
        : ClockIcon;
  const tone =
    document.status === "verified" ? "text-ok"
      : document.status === "rejected" ? "text-bad"
        : "text-ink-3";

  return (
    <Row className="flex-wrap items-center gap-3 rounded-xl border border-line p-3">
      <Icon aria-hidden className={cn("h-5 w-5 shrink-0", tone)} />
      <Column className="min-w-0 flex-1 gap-0.5">
        <span className="truncate text-sm font-semibold text-ink-1">{document.kind_label}</span>
        <span className="text-xs text-ink-3">
          {document.status_label}
          {document.verified_by_name ? ` by ${document.verified_by_name}` : ""}
        </span>
        {document.note ? <span className="text-xs text-bad">{document.note}</span> : null}
      </Column>
      {document.file ? (
        <a
          href={document.file}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-accent hover:underline"
        >
          View
        </a>
      ) : null}
      <button
        type="button"
        onClick={onRemove}
        disabled={removing}
        aria-label={`Remove ${document.kind_label}`}
        className="btn btn-ghost p-2"
      >
        <TrashIcon className="h-4 w-4" />
      </button>
    </Row>
  );
}
