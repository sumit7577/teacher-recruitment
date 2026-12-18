import { splitStat } from "@/components/site/levels";
import type { SiteSettings } from "@/networking/types";

const BOARDS = ["CBSE", "ICSE", "State board", "UGC", "AICTE"];

/**
 * The numbers band (from `settings.stats`, which the panel edits) and, under
 * it, a slow marquee of the institutions on the board today with the boards we
 * hire for between them.
 *
 * The institution names are the REAL ones from the featured vacancies, not a
 * list of logos someone typed once — so the strip never names a school that is
 * not hiring through us. With no stats the band is just the marquee; with no
 * institutions the marquee is just the boards.
 */
export default function StatsBand({
  stats, institutions = [], marquee = true,
}: {
  stats: SiteSettings["stats"];
  institutions?: string[];
  marquee?: boolean;
}) {
  const shown = stats.slice(0, 4);
  if (!shown.length && !marquee) return null;

  // Institutions and boards, interleaved, then repeated until one half of the
  // track is comfortably wider than a desktop screen — the loop slides by half.
  const unique = [...new Set(institutions.filter(Boolean))];
  const mixed: { text: string; board: boolean }[] = [];
  for (let i = 0; i < Math.max(unique.length, BOARDS.length); i++) {
    if (unique[i]) mixed.push({ text: unique[i], board: false });
    if (BOARDS[i]) mixed.push({ text: BOARDS[i], board: true });
  }
  const half: typeof mixed = [];
  while (half.length < 14) half.push(...mixed);

  return (
    <section className="s-stats" aria-label="In numbers">
      {shown.length ? (
        <div className="s-wrap">
          <div className="s-stats-grid" style={{ "--n": shown.length } as React.CSSProperties}>
            {shown.map((stat) => {
              const [main, sup] = splitStat(stat.value);
              return (
                <div key={stat.label} className="s-stat">
                  <b>
                    {main}
                    {sup ? <sup>{sup}</sup> : null}
                  </b>
                  <span>{stat.label}</span>
                  {stat.note ? <small>{stat.note}</small> : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {marquee ? (
        <div className={shown.length ? "s-marquee s-marquee-top" : "s-marquee"}>
          <p className="sr-only">
            Hiring for {unique.length ? `${unique.join(", ")}, and ` : ""}institutions under {BOARDS.join(", ")}.
          </p>
          <div aria-hidden className="s-marquee-track">
            {[...half, ...half].map((item, index) => (
              <span key={index} className={item.board ? "s-mq-board" : undefined}>
                {item.text}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
