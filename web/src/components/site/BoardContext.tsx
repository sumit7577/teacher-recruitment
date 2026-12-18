"use client";

import { AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, useTransition } from "react";

import { cn } from "@/lib/cn";

/**
 * The board's shared client state: one transition for every filter, sort,
 * search and page change, and whether the phone's filter sheet is open.
 *
 * Filter state itself lives in the URL, never here. `router.replace` inside a
 * transition gives a soft navigation — the filter panel stays mounted, only the
 * server part re-renders — and because every control shares this one
 * transition, `pending` dims the RESULTS (wherever they are on the page) rather
 * than only the control that was touched. `replace` rather than `push` so ten
 * filter clicks do not leave ten history entries between the teacher and the
 * page they came from.
 *
 * The server components between the provider and the controls stay server
 * components: they are passed through as `children`.
 */
interface Board {
  pending: boolean;
  /** Navigate the board to `query` (a fresh copy is safe to mutate). */
  go: (query: URLSearchParams, options?: { scroll?: boolean }) => void;
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
}

const BoardContext = createContext<Board | null>(null);

export function BoardProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

  const go = useCallback(
    (query: URLSearchParams, options?: { scroll?: boolean }) => {
      const qs = query.toString();
      startTransition(() => router.replace(`/jobs${qs ? `?${qs}` : ""}`, { scroll: options?.scroll ?? false }));
    },
    [router],
  );

  const value = useMemo(() => ({ pending, go, sheetOpen, setSheetOpen }), [pending, go, sheetOpen]);
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}

export function useBoard(): Board {
  const board = useContext(BoardContext);
  if (!board) throw new Error("useBoard() must be used inside <BoardProvider>");
  return board;
}

/** Wraps the result list so a filter change dims it instead of blanking it. */
export function BoardResults({ children }: { children: React.ReactNode }) {
  const { pending } = useBoard();
  return (
    <div aria-busy={pending} className={cn("transition-opacity duration-200", pending && "opacity-55")}>
      {children}
    </div>
  );
}

/** The phone's "Filters" button, which opens the bottom sheet. Hidden on
 *  desktop, where the filters are a sticky card beside the results. */
export function FiltersButton({ active }: { active: number }) {
  const { setSheetOpen, sheetOpen } = useBoard();
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm s-fbtn"
      aria-expanded={sheetOpen}
      aria-controls="board-filters"
      onClick={() => setSheetOpen(true)}
    >
      <AdjustmentsHorizontalIcon aria-hidden className="h-4 w-4" />
      Filters{active ? <span className="tabular-nums"> ({active})</span> : null}
    </button>
  );
}
