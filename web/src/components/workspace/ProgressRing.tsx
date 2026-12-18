/** A percentage as a ring — profile completeness. Green at 100. */
export default function ProgressRing({ value, size = 76 }: { value: number; size?: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const r = 32;
  const c = 2 * Math.PI * r;
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="38" cy="38" r={r} fill="none" strokeWidth="7" className="stroke-surface-2" />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className={pct === 100 ? "stroke-ok" : "stroke-accent"}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-xl font-semibold tabular-nums">{pct}%</span>
    </div>
  );
}
