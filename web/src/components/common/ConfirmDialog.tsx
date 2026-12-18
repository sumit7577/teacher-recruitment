"use client";

import { useEffect, useRef } from "react";

/**
 * "Withdraw this application?" — for the actions that cannot be undone from the
 * same screen: withdrawing, removing a document, deleting a requirement.
 *
 * `role="alertdialog"`, Escape and the backdrop cancel, focus starts on Cancel
 * (the safe choice) and returns to whatever opened it. Render it only while
 * open: `{asking ? <ConfirmDialog … /> : null}`.
 */
export default function ConfirmDialog({
  title, body, confirmLabel, onConfirm, onCancel, tone = "danger", busy = false,
}: {
  title: string;
  body?: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  tone?: "danger" | "accent";
  busy?: boolean;
}) {
  const cancel = useRef<HTMLButtonElement | null>(null);
  const returnTo = useRef<Element | null>(null);
  // Read through a ref so the focus effect runs once per opening, even when the
  // parent passes a fresh inline `onCancel` on every render.
  const onCancelRef = useRef(onCancel);
  useEffect(() => { onCancelRef.current = onCancel; }, [onCancel]);

  useEffect(() => {
    returnTo.current = document.activeElement;
    cancel.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onCancelRef.current(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      (returnTo.current as HTMLElement | null)?.focus?.();
    };
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="Cancel"
        tabIndex={-1}
        onClick={onCancel}
        className="fixed inset-0 z-60 bg-[rgb(10_16_24/0.45)] backdrop-blur-[2px]"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={body ? "confirm-body" : undefined}
        className="fixed left-1/2 top-1/2 z-61 w-[min(480px,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-surface p-6 shadow-(--shadow-pop)"
      >
        <h2 id="confirm-title" className="font-display text-[1.4rem] font-semibold leading-tight text-ink-1">{title}</h2>
        {body ? <div id="confirm-body" className="mt-2 text-[14.5px] text-ink-2">{body}</div> : null}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button ref={cancel} type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={tone === "danger" ? "btn btn-danger" : "btn btn-accent"}
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
}
