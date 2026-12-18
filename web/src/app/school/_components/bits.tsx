import { cn } from "@/lib/cn";

/** "Good morning" / "Good afternoon" / "Good evening", by the clock on the
 *  device — the person reading it is the one whose evening it is. */
export function greeting(now = new Date()): string {
  const hour = now.getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/** How a dashboard addresses the person: "Mrs. Anjali Verma" → "Mrs. Verma",
 *  "Anjali Verma" → "Anjali". Falls back to whatever name is given. */
export function addressAs(person: string, fallback: string): string {
  const words = person.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return fallback;
  if (/^(dr|mr|mrs|ms|prof)\.?$/i.test(words[0]) && words.length > 1) {
    return `${words[0]} ${words[words.length - 1]}`;
  }
  return words[0];
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * Where an applicant's documents stand. `pending` is the list of kinds the
 * office has not verified yet — a tick only ever means our office checked it.
 */
export function DocsChip({ pending, short = false }: { pending: string[]; short?: boolean }) {
  const done = pending.length === 0;
  return (
    <span
      className={cn("chip", done ? "chip-ok" : "chip-warn")}
      title={done ? undefined : `Still to verify: ${pending.join(", ").replace(/_/g, " ")}`}
    >
      {done
        ? short ? "Done" : "Documents verified"
        : short ? `${pending.length} to verify` : `${plural(pending.length, "document")} pending`}
    </span>
  );
}
