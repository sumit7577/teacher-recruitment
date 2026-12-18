"use client";

import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";

import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import type { Verification } from "@/networking/types";

/**
 * Small pieces every office list shares — the verification chip, the search
 * box, the on/off switch, the table frame — so the eight list screens read as
 * one tool.
 */

/** The words for a verification state. The API sends the raw value
 *  (`pending`), which is a database word, not something to put in front of a
 *  person. */
export const VERIFICATION_LABEL: Record<Verification, string> = {
  verified: "Verified",
  pending: "Awaiting verification",
  rejected: "Needs attention",
};

const VERIFICATION_TONE: Record<Verification, string> = {
  verified: "chip-ok",
  pending: "chip-warn",
  rejected: "chip-bad",
};

export function verificationLabel(status: string): string {
  return VERIFICATION_LABEL[status as Verification] ?? status;
}

export function VerificationChip({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn("chip chip-dot", VERIFICATION_TONE[status as Verification], className)}>
      {verificationLabel(status)}
    </span>
  );
}

/** "PGT — Post Graduate Teacher" → "PGT". The long form is for the board; a
 *  table cell has room for the short one. */
export function postShort(label: string): string {
  return (label || "").split(" — ")[0];
}

export function dayMonth(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function dayMonthTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * The dashboard's counts, for the numbers on the tab bars. Same key as the
 * dashboard itself, so it is one request shared by every screen rather than a
 * new endpoint — and only the tabs it can actually count get a number.
 */
export function useOfficeCounts() {
  const dashboard = useQuery({
    queryKey: ["panel", "dashboard"],
    queryFn: ApiController.getDashboard,
    staleTime: 60_000,
  });
  return dashboard.data?.counts;
}

/** A search box with the magnifier inside it. Labelled for screen readers by
 *  `label`, because the placeholder disappears the moment someone types. */
export function SearchField({
  value, onChange, placeholder, label, className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full sm:max-w-sm", className)}>
      <MagnifyingGlassIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-3" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="field py-2.5 pl-10"
      />
    </div>
  );
}

/** "Only mine" — a checkbox that looks like part of the toolbar. */
export function CheckPill({
  checked, onChange, label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink-2 select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[var(--accent)]"
      />
      {label}
    </label>
  );
}

/** An on/off switch. A real `role="switch"` button, so a screen reader says
 *  "on" or "off" rather than "checked". */
export function Switch({
  checked, onChange, label, disabled, className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-full text-[13px] font-semibold text-ink-2 disabled:opacity-50",
        className,
      )}
    >
      <span>{label}</span>
      <span
        aria-hidden
        className={cn(
          "relative inline-block h-[22px] w-[38px] shrink-0 rounded-full transition-colors",
          checked ? "bg-ok" : "bg-surface-3",
        )}
      >
        <span
          className={cn(
            "absolute top-[3px] left-[3px] h-4 w-4 rounded-full bg-surface shadow-[var(--shadow-1)] transition-transform",
            checked && "translate-x-4",
          )}
        />
      </span>
    </button>
  );
}

/** The frame for a `.tbl`: a card, scrolling sideways on the in-between widths
 *  where eight columns do not quite fit. Under 760px the table is cards. */
export function TableCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("card overflow-hidden", className)}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

/** A row of filters above a list. */
export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-3", className)}>{children}</div>;
}
