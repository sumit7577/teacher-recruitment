"use client";

import { cn } from "@/lib/cn";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number | null;
}

/**
 * The tab bar on every list — All / New / In progress… — as a pill.
 *
 * Plain buttons with `aria-pressed`, deliberately not `role="tab"`: they filter
 * one list rather than switch between panels, and the end-to-end suites find
 * them by button name ("Every vacancy"). Keep it that way.
 */
export default function Segmented<T extends string>({
  options, value, onChange, label, className,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** What the group filters, for screen readers — "Stage", "Status". */
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("seg", className)} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count ? <span className="count tabular-nums">{option.count}</span> : null}
        </button>
      ))}
    </div>
  );
}
