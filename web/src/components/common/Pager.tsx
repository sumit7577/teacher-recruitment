"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

import Row from "./Row";

interface Props {
  page: number;
  count: number;
  pageSize?: number;
  onChange: (page: number) => void;
}

/** Previous / Next under a list. Hidden when everything fits on one page. */
export default function Pager({ page, count, pageSize = 10, onChange }: Props) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, count);

  return (
    <Row className="items-center justify-between gap-3 pt-2">
      <span className="text-sm font-semibold text-ink-3 tabular-nums">
        {from}–{to} of {count}
      </span>
      <Row className="items-center gap-2">
        <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeftIcon aria-hidden className="h-4 w-4" />
          Previous
        </button>
        <span className="text-sm font-semibold text-ink-2 tabular-nums">
          {page} / {pages}
        </span>
        <button type="button" className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
          <ChevronRightIcon aria-hidden className="h-4 w-4" />
        </button>
      </Row>
    </Row>
  );
}
