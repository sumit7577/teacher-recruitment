import { cn } from "@/lib/cn";

/** "Priya Sharma" → "PS"; "Dr. Mohd Farhan" → "MF". Titles are skipped so a
 *  doctor is not filed under D. */
export function initialsOf(name: string, max = 2): string {
  const words = name
    .replace(/\b(Dr|Mr|Mrs|Ms|Prof)\.?\s+/gi, "")
    .split(/\s+/)
    .filter(Boolean);
  return words.slice(0, max).map((w) => w[0]!.toUpperCase()).join("") || "?";
}

/** A stable tone (0–5) from a string, so the same person or school always gets
 *  the same colour across every screen. */
export function toneOf(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % 6;
}

const SIZE = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
};

/**
 * Initials on a muted tint — for teachers, families, and institutions without a
 * logo. `square` is for institutions; people are round.
 */
export default function Avatar({
  name, initials, size = "md", square = false, className,
}: {
  name: string;
  /** Use these instead of deriving them — vacancies already carry `initials`. */
  initials?: string;
  size?: keyof typeof SIZE;
  square?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("avatar", `tone-${toneOf(name)}`, SIZE[size], square && "avatar-sq", className)}
    >
      {initials || initialsOf(name)}
    </span>
  );
}
