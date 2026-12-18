import { ArrowRightIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

import Accent from "@/components/site/Accent";
import { LEVEL, shortPost } from "@/components/site/levels";
import { cn } from "@/lib/cn";
import type { VacancyFacets } from "@/networking/types";

/**
 * "The posts we fill" — the taxonomy's teaching levels as a ladder that climbs
 * from the nursery room to the principal's office, each rung with the
 * qualification that decides it and the live count of open posts.
 *
 * The way a principal thinks about a vacancy — by level — not a list of job
 * categories. Non-teaching posts are not a rung; they get the line under it.
 */
export default function PostLadder({ facets }: { facets: VacancyFacets | null }) {
  const posts = (facets?.taxonomy.posts ?? []).filter((post) => post.value !== "non_teaching");
  if (!posts.length) return null;

  const tally = (value: string) => facets?.post.find((entry) => entry.value === value)?.count ?? 0;
  const nonTeaching = tally("non_teaching");

  return (
    <section className="s-section border-y border-line bg-surface" aria-labelledby="ladder-heading">
      <div className="s-wrap">
        <div className="s-sec-head">
          <div>
            <span className="eyebrow eyebrow-rule">The posts we fill</span>
            <h2 id="ladder-heading" className="s-display s-h2 text-ink-1">
              From the nursery room
              <br className="hidden sm:block" /> to the <Accent text="principal’s office." />
            </h2>
          </div>
          <p className="s-lede max-w-[430px]">
            The way a principal thinks about a vacancy — by level, with the qualification that decides
            it — not a list of job categories.
          </p>
        </div>

        <div className="s-ladder overflow-x-auto">
          {posts.map((post, index) => {
            const level = LEVEL[post.value];
            const count = tally(post.value);
            return (
              <Link
                key={post.value}
                href={`/jobs?post=${post.value}`}
                className={cn("s-rung", index === posts.length - 1 && posts.length > 2 && "s-rung-top")}
                style={{ "--k": index } as React.CSSProperties}
              >
                <div>
                  <div className="s-rung-lvl">Level {index + 1}</div>
                  <h3>{level?.name ?? shortPost(post.label)}</h3>
                  {level?.grades ? <div className="s-rung-grades">{level.grades}</div> : null}
                </div>
                <div className="grid gap-3">
                  {level?.req ? <div className="s-rung-req">{level.req}</div> : null}
                  <div className="s-rung-count">
                    <b>{count}</b>
                    <span>open now</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {nonTeaching ? (
          <p className="s-ladder-note">
            <span>Also hiring for non-teaching roles — librarian, lab assistant, special educator.</span>
            <Link href="/jobs?post=non_teaching">
              See <span className="tabular-nums">{nonTeaching}</span> {nonTeaching === 1 ? "opening" : "openings"}
              <ArrowRightIcon aria-hidden className="h-4 w-4" />
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}
