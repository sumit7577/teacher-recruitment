"use client";

import { CheckIcon } from "@heroicons/react/24/outline";
import { useState } from "react";

import { cn } from "@/lib/cn";
import type { Choice } from "@/networking/types";

/** A fixed list, picked as chips. For qualifications, where the set is closed and
 *  short enough that a multi-select dropdown would be worse than showing them.
 *
 *  Each chip is a toggle — `aria-pressed` — and its name is the label alone: the
 *  tick is drawn, not spoken, so "B.Ed" stays "B.Ed" whichever state it is in. */
export function ChipPicker({
  options, value, onChange, max,
}: {
  options: Choice[];
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = value.includes(option.value);
        const full = Boolean(max && value.length >= max && !on);
        return (
          <button
            key={option.value}
            type="button"
            disabled={full}
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== option.value) : [...value, option.value])}
            className={cn(
              "inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-semibold leading-none transition-colors",
              on
                ? "border-accent bg-accent-50 text-accent-text"
                : "border-line bg-surface text-ink-2 hover:border-ink-3",
              full && "cursor-not-allowed opacity-40",
            )}
          >
            {on ? <CheckIcon aria-hidden className="h-3.5 w-3.5 shrink-0 stroke-[3]" /> : null}
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Free text, collected as tags. For subjects, where the list cannot be closed —
 * a school writes "Physics", "Physical Science" and "Science (Physics)" for the
 * same post, and a fixed list means staff either mangle the vacancy or wait for a
 * new row.
 *
 * The tags sit inside the box with the text input, as one field. Each tag is a
 * button that removes it — named "Physics ×", which is what a test (and a
 * screen reader) finds.
 */
export function TagInput({
  value, onChange, placeholder, max = 6, label,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  max?: number;
  /** The input's accessible name — the surrounding Field is a fieldset, so the
   *  text box needs its own. */
  label?: string;
}) {
  const [draft, setDraft] = useState("");

  function commit() {
    const cleaned = draft.trim();
    if (!cleaned) return;
    // Case-insensitive, so "physics" does not become a second subject beside
    // "Physics" and halve the teacher's matches.
    if (!value.some((item) => item.toLowerCase() === cleaned.toLowerCase()) && value.length < max) {
      onChange([...value, cleaned]);
    }
    setDraft("");
  }

  return (
    <div className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-[13px] border border-line bg-surface px-2 py-1.5 transition-[border-color,box-shadow] focus-within:border-accent focus-within:shadow-[0_0_0_4px_var(--accent-100)]">
      {value.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onChange(value.filter((v) => v !== item))}
          title={`Remove ${item}`}
          className="inline-flex h-[30px] max-w-full items-center gap-1.5 rounded-full bg-deep-100 pr-2.5 pl-3 text-[13px] font-semibold text-ink-1 hover:bg-surface-3"
        >
          <span className="truncate">{item}</span> <span className="text-ink-3">×</span>
        </button>
      ))}
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          // Enter must not submit the form — it is adding a tag here, and a
          // half-filled signup being posted because someone typed one subject and
          // pressed Enter is the bug this prevents.
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            commit();
          }
          if (event.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={commit}
        placeholder={value.length >= max ? `${max} is the maximum` : placeholder}
        disabled={value.length >= max}
        aria-label={label}
        className="h-8 min-w-[120px] flex-1 border-0 bg-transparent px-1.5 text-[15px] font-medium text-ink-1 outline-none placeholder:font-normal placeholder:text-ink-3 focus-visible:outline-none"
      />
    </div>
  );
}
