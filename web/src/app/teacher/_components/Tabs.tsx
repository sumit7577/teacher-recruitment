"use client";

import { useRef } from "react";

import { cn } from "@/lib/cn";

/**
 * An underlined tab bar that switches between panels — the profile's sections.
 *
 * Real tabs (`role="tab"`, one tab stop, arrow keys move between them), unlike
 * the Segmented pill, which filters one list. Each panel is rendered by the
 * caller with `role="tabpanel"` and the id `${idBase}-panel-${value}`.
 */
export default function Tabs<T extends string>({
  tabs, value, onChange, idBase, label,
}: {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  idBase: string;
  label: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (to: number) => {
    const index = (to + tabs.length) % tabs.length;
    onChange(tabs[index]!.value);
    refs.current[index]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab, i) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="tab"
            id={`${idBase}-tab-${tab.value}`}
            aria-selected={selected}
            aria-controls={`${idBase}-panel-${tab.value}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") { event.preventDefault(); move(i + 1); }
              if (event.key === "ArrowLeft") { event.preventDefault(); move(i - 1); }
              if (event.key === "Home") { event.preventDefault(); move(0); }
              if (event.key === "End") { event.preventDefault(); move(tabs.length - 1); }
            }}
            className={cn(
              "relative shrink-0 px-3 pt-3 pb-[13px] text-sm font-bold whitespace-nowrap transition-colors focus-visible:outline-offset-[-2px]",
              selected ? "text-ink-1" : "text-ink-3 hover:text-ink-1",
            )}
          >
            {tab.label}
            {selected ? (
              <span aria-hidden className="absolute right-2.5 -bottom-px left-2.5 h-[2.5px] rounded-full bg-accent" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
