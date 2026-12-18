"use client";

import {
  ArrowUpTrayIcon,
  ClockIcon,
  DocumentTextIcon,
  EyeIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "react-toastify";

import Banner from "@/components/common/Banner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import Field from "@/components/common/Field";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import type { TeacherDocumentResp, TeacherProfileResp } from "@/networking/types";
import { queryClient } from "@/queryClient";

import { documentLabel } from "../labels";
import Panel from "../Panel";

/**
 * The documents tab — the first one, because a CV is what gates applying at
 * all, and the apply flow sends a teacher with none straight here
 * (`/teacher/profile?focus=documents`).
 */
export default function Documents({ profile }: { profile: TeacherProfileResp }) {
  const documents = useQuery({
    queryKey: ["teacher", "documents"],
    queryFn: ApiController.getTeacherDocuments,
  });
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [kind, setKind] = useState("cv");
  const [removing, setRemoving] = useState<TeacherDocumentResp | null>(null);

  const upload = useMutation({
    mutationFn: (form: FormData) => ApiController.uploadTeacherDocument(form),
    onSuccess: () => {
      toast.success("Uploaded. The office will check it.");
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
    },
    onError: (error: unknown) => {
      if (error instanceof ClientError && error.errors) {
        toast.error(Object.values(error.errors)[0] ?? error.message);
        return;
      }
      toast.error(error instanceof Error ? error.message : "That did not upload.");
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => ApiController.deleteTeacherDocument(id),
    onSuccess: () => {
      setRemoving(null);
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
    },
  });

  const defer = useMutation({
    mutationFn: ({ kind: k, on }: { kind: string; on: boolean }) =>
      ApiController.deferTeacherDocument(k, on),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.on
          ? "Noted — we will ask you for it later."
          : "We will remind you about it again.",
      );
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not save."),
  });

  const held = documents.data?.documents ?? [];
  const deferred = documents.data?.deferred ?? [];
  // The kinds, their size limits and which file types each accepts all come
  // from the server. They used to be written out here, which was fine while
  // every document shared one 10 MB limit — a marksheet's 2 MB and a
  // signature's images-only would now be two places to keep in step.
  const kinds = documents.data?.kinds ?? [];
  const selected = kinds.find((entry) => entry.kind === kind);
  const heldKinds = new Set(held.map((d) => d.kind));
  // What we are still waiting for and the teacher has not already said they
  // will send later — the only things worth offering a "choose later" on.
  const outstanding = kinds.filter(
    (entry) => entry.required && !heldKinds.has(entry.kind) && !deferred.includes(entry.kind),
  );
  const missing = profile.missing_documents.map((code) => documentLabel(code, kinds));

  return (
    <div className="grid gap-4">
      {missing.length ? (
        <Banner tone="warn" title={`Still needed: ${missing.join(", ")}`}>
          Uploaded once and reused for every application. A school sees the ticks —
          never the files until you apply.
          {profile.missing_documents.includes("cv") ? " Schools will not see an application without a CV." : ""}
        </Banner>
      ) : null}

      <Panel title="Upload a document">
        <div className="grid gap-[18px] sm:grid-cols-2">
          <Field label="What are you uploading?">
            <select id="kind" value={kind} onChange={(event) => setKind(event.target.value)} className="field">
              {kinds.map((entry) => (
                <option key={entry.kind} value={entry.kind}>{entry.label}</option>
              ))}
            </select>
          </Field>
          <div className="grid min-w-0 content-start">
            <span className="label">The file</span>
            <input
              ref={fileInput}
              type="file"
              accept={selected?.accept ?? ".pdf,.jpg,.jpeg,.png,.webp"}
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const form = new FormData();
                form.set("kind", kind);
                form.set("file", file);
                upload.mutate(form);
                // Cleared so re-picking the same file fires change again — otherwise a
                // failed upload cannot be retried without choosing a different file.
                event.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={upload.isPending}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[18px] border-[1.5px] border-dashed border-line bg-paper p-3 text-left transition-colors hover:border-accent hover:bg-accent-50 disabled:opacity-60"
            >
              <span aria-hidden className="grid h-11 w-11 place-items-center rounded-[14px] bg-surface text-accent-text shadow-[var(--shadow-1)]">
                <ArrowUpTrayIcon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <b className="block text-[14.5px] font-bold text-ink-1">
                  {upload.isPending ? "Uploading…" : "Choose a file"}
                </b>
                <small className="block text-[12.5px] leading-snug text-ink-3">
                  {selected?.accept.includes(".pdf") === false
                    ? `An image — JPG, PNG or WebP — up to ${selected.max_label}.`
                    : `PDF or a clear photo, up to ${selected?.max_label ?? "10 MB"}.`}{" "}
                  Uploading the same kind again replaces it.
                </small>
              </span>
            </button>
          </div>
        </div>
      </Panel>

      <Panel title="Your documents" sub="The office checks each one against the original.">
        {held.length ? (
          <ul className="grid gap-2.5">
            {held.map((document) => (
              <DocumentRow key={document.id} document={document} onRemove={() => setRemoving(document)} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">
            {documents.isLoading ? "Loading your documents…" : "Nothing uploaded yet. Start with your CV."}
          </p>
        )}
      </Panel>

      {outstanding.length ? (
        <section className="card border-dashed bg-paper p-5">
          <p className="font-bold text-ink-1">Have not got one of these to hand?</p>
          <p className="mt-1 text-sm text-ink-2">
            Tell us and we will stop asking. You can add it whenever it turns up —
            your profile stays live either way.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {outstanding.map((entry) => (
              <button
                key={entry.kind}
                type="button"
                disabled={defer.isPending}
                onClick={() => defer.mutate({ kind: entry.kind, on: true })}
                className="btn btn-outline btn-sm"
              >
                <ClockIcon aria-hidden className="h-4 w-4" />
                {entry.label} — choose later
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {deferred.length ? (
        <section className="card p-5">
          <p className="font-bold text-ink-1">You will send these later</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {deferred.map((entry) => (
              <button
                key={entry}
                type="button"
                disabled={defer.isPending}
                onClick={() => defer.mutate({ kind: entry, on: false })}
                className="btn btn-outline btn-sm"
                title="Start reminding me about this again"
              >
                {documentLabel(entry, kinds)}
                <span aria-hidden className="text-ink-3">· undo</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {removing ? (
        <ConfirmDialog
          title={`Remove your ${removing.kind_label}?`}
          body={
            removing.status === "verified"
              ? "The office has already checked this one. Removing it takes the tick off your profile until you upload it again."
              : "The office will stop seeing it. You can upload it again whenever you like."
          }
          confirmLabel={remove.isPending ? "Removing…" : "Remove it"}
          busy={remove.isPending}
          onConfirm={() => remove.mutate(removing.id)}
          onCancel={() => setRemoving(null)}
        />
      ) : null}
    </div>
  );
}

const STATUS_CHIP: Record<string, string> = {
  verified: "chip-ok",
  rejected: "chip-bad",
  pending: "chip-warn",
};

/** "PDF", "JPG" — when the file's name says so. */
function extensionOf(url: string): string | null {
  const match = url.split("?")[0]?.match(/\.([a-z0-9]{2,4})$/i);
  return match ? match[1]!.toUpperCase().replace("JPEG", "JPG") : null;
}

function DocumentRow({
  document, onRemove,
}: {
  document: TeacherDocumentResp;
  onRemove: () => void;
}) {
  const ext = document.file ? extensionOf(document.file) : null;
  const by = document.verified_by_name ? ` by ${document.verified_by_name}` : "";
  const line =
    document.status === "verified"
      ? `Verified${by}`
      : document.status === "rejected"
        ? `Sent back${by}`
        : "The office will check it";

  return (
    <li className="flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-2xl border border-line bg-surface px-4 py-3.5">
      <span
        aria-hidden
        className="grid h-12 w-[42px] shrink-0 place-items-center rounded-[10px] bg-surface-2 text-[10px] font-extrabold tracking-[0.04em] text-ink-2"
      >
        {ext ?? <DocumentTextIcon className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-[14.5px] font-bold leading-snug text-ink-1">{document.kind_label}</p>
        <p className="mt-0.5 text-[12.5px] text-ink-3">{line}</p>
        {document.note ? <p className="mt-1 text-[12.5px] font-semibold text-bad">{document.note}</p> : null}
      </div>
      <div className="flex items-center gap-1">
        <span className={cn("chip chip-dot mr-1", STATUS_CHIP[document.status])}>{document.status_label}</span>
        {document.file ? (
          <a
            href={document.file}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm px-2.5"
          >
            <EyeIcon aria-hidden className="h-4 w-4" />
            View
          </a>
        ) : null}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${document.kind_label}`}
          className="icon-btn hover:text-bad"
        >
          <TrashIcon aria-hidden className="h-[18px] w-[18px]" />
        </button>
      </div>
    </li>
  );
}
