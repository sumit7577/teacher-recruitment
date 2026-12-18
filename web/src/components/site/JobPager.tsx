"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";

import { useBoard } from "@/components/site/BoardContext";

/** URL-driven paging, so page 2 of a filtered board is also a shareable link. */
export default function JobPager({
  page, count, params, pageSize = 10,
}: {
  page: number;
  count: number;
  params: Record<string, string>;
  pageSize?: number;
}) {
  const { go, pending } = useBoard();

  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;

  function to(next: number) {
    const query = new URLSearchParams(params);
    if (next <= 1) query.delete("page");
    else query.set("page", String(next));
    go(query, { scroll: true });
  }

  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
      <button type="button" className="btn btn-outline" disabled={page <= 1 || pending} onClick={() => to(page - 1)}>
        <ArrowLeftIcon aria-hidden className="h-4 w-4" />
        Previous
      </button>
      <span className="text-sm font-semibold text-ink-3 tabular-nums">
        Page <b className="text-ink-1">{page}</b> of {pages}
      </span>
      <button type="button" className="btn btn-outline" disabled={page >= pages || pending} onClick={() => to(page + 1)}>
        Next
        <ArrowRightIcon aria-hidden className="h-4 w-4" />
      </button>
    </nav>
  );
}
