import { format } from "date-fns";

import { cn } from "@/lib/cn";

/** A month-over-day tile for a demo class. `hot` (accent) for the next one. */
export default function DateTile({ date, hot = false }: { date: string | Date; hot?: boolean }) {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return null;
  return (
    <span className={cn("date-tile", hot && "date-tile-hot")} aria-hidden>
      <span>
        <small>{format(d, "MMM")}</small>
        <b>{format(d, "d")}</b>
      </span>
    </span>
  );
}
