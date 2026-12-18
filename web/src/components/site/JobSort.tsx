"use client";

import { useBoard } from "@/components/site/BoardContext";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "salary", label: "Highest salary" },
  { value: "salary_asc", label: "Lowest salary" },
];

/** The board's sort, as a pill. The current query comes from the page (the
 *  server has it), not from `useSearchParams()`. */
export default function JobSort({ params }: { params: Record<string, string> }) {
  const { go } = useBoard();

  return (
    <label className="s-sortsel">
      Sort
      <select
        value={params.sort || "newest"}
        aria-label="Sort vacancies"
        onChange={(event) => {
          const next = new URLSearchParams(params);
          next.set("sort", event.target.value);
          next.delete("page");
          go(next);
        }}
      >
        {SORTS.map((sort) => (
          <option key={sort.value} value={sort.value}>
            {sort.label}
          </option>
        ))}
      </select>
    </label>
  );
}
