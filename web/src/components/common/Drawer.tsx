"use client";

import { XMarkIcon } from "@heroicons/react/24/outline";
import { useEffect, useRef } from "react";

import Column from "@/components/common/Column";

/**
 * The one side panel every screen uses.
 *
 * Three screens once hand-rolled this as a `<div>` plus an overlay, which looks
 * right and behaves wrong: no dialog role, so Tab walked out of it into the
 * list behind the overlay; no Escape; nothing for a test to scope to. This
 * carries `role="dialog"`, `aria-modal`, Escape, body-scroll lock, and returns
 * focus to whatever opened it.
 *
 * `crumb` is the small line above the title ("Applicants / Priya Sharma").
 */
export default function Drawer({
  title, subtitle, onClose, children, footer, crumb, wide = false,
}: {
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  crumb?: string;
  wide?: boolean;
}) {
  const panel = useRef<HTMLDivElement | null>(null);
  const returnTo = useRef<Element | null>(null);
  // The latest onClose, read through a ref so the effect below runs once per
  // opening. With `[onClose]` as a dependency, a parent passing an inline arrow
  // re-ran it on every parent render — which re-focused the panel and yanked the
  // caret out of whatever field was being typed in.
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);

  useEffect(() => {
    returnTo.current = document.activeElement;
    panel.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close.current();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      (returnTo.current as HTMLElement | null)?.focus?.();
    };
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 z-40 bg-[rgb(10_16_24/0.45)] backdrop-blur-[2px]"
      />
      <Column
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`fixed inset-y-0 right-0 z-50 w-full ${wide ? "max-w-2xl" : "max-w-150"} overflow-y-auto bg-paper shadow-[-30px_0_80px_-30px_rgb(0_0_0/0.4)] outline-none`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {crumb ? <p className="mb-1 truncate text-[13px] font-semibold text-ink-3">{crumb}</p> : null}
            <h2 className="font-display text-[1.6rem] font-semibold leading-tight text-ink-1">{title}</h2>
            {subtitle ? <div className="mt-1 text-sm text-ink-2">{subtitle}</div> : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="icon-btn border border-line bg-surface">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        <Column className="flex-1 gap-5 p-5 sm:p-6">{children}</Column>
        {footer ? (
          <Column className="sticky bottom-0 gap-3 border-t border-line bg-surface px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </Column>
        ) : null}
      </Column>
    </>
  );
}
