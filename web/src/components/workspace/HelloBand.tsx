/**
 * The deep band at the top of every dashboard: who it is for, one sentence on
 * what needs doing today, the one or two actions that do it, and a line of
 * status underneath.
 *
 * Buttons on it should be `btn-accent` for the main action and `btn-glass` for
 * the second — outline buttons disappear on navy.
 */
export default function HelloBand({
  eyebrow, title, sub, actions, meta,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  sub?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <section className="hello">
      <div>
        {eyebrow ? (
          <p className="text-[11.5px] font-bold uppercase tracking-[0.13em] text-[color-mix(in_oklab,var(--accent)_65%,#fff)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-2.5 font-display text-[clamp(1.8rem,1.4rem+1.4vw,2.5rem)] font-semibold leading-[1.06] text-white">
          {title}
        </h1>
        {sub ? <p className="mt-2 max-w-xl text-[15.5px] leading-relaxed text-white/75">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      {meta ? <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] text-white/70">{meta}</div> : null}
    </section>
  );
}
