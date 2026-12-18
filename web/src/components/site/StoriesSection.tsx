import Accent from "@/components/site/Accent";
import { initialsOf } from "@/components/common/Avatar";
import { cn } from "@/lib/cn";
import type { SuccessStoryResp, TestimonialResp } from "@/networking/types";

/**
 * Section 8's success stories, then the two quotes.
 *
 * A story is distinct from a testimonial. A story is an outcome with a number on
 * it — who, where, how many days — and that is what persuades a principal who
 * has been let down by a consultant before. "Great service" does not. The
 * quotes follow it: one from an institution, one from a teacher, each only if
 * the panel has published one.
 *
 * A server component: nothing here is interactive, and it renders inside the
 * homepage's existing data fetch rather than adding a round trip.
 */
export default function StoriesSection({
  stories, testimonials = [], className,
}: {
  stories: SuccessStoryResp[];
  testimonials?: TestimonialResp[];
  className?: string;
}) {
  const published = stories.filter((story) => story.is_published);
  const quotes = testimonials.filter((quote) => quote.is_published);
  const institution = quotes.find((quote) => quote.side === "institution");
  const teacher = quotes.find((quote) => quote.side === "teacher");
  const pair = [institution, teacher].filter(Boolean) as TestimonialResp[];

  if (!published.length && !pair.length) return null;

  return (
    <section className={cn("s-section", className)} aria-labelledby="stories-heading">
      <div className="s-wrap">
        <div className="s-sec-head">
          <div>
            <span className="eyebrow eyebrow-rule">{published.length ? "Placements we have made" : "In their words"}</span>
            <h2 id="stories-heading" className="s-display s-h2 text-ink-1">
              {published.length ? (
                <>Real posts, filled — <Accent text="counted in days." /></>
              ) : (
                <Accent text="What they tell us." />
              )}
            </h2>
          </div>
          {published.length ? (
            <p className="s-lede max-w-[400px]">Names are given where both sides agreed to it.</p>
          ) : null}
        </div>

        {published.length ? (
          <div className="s-stories" style={{ "--n": Math.min(published.length, 3) } as React.CSSProperties}>
            {published.map((story, index) => (
              <article
                key={story.id}
                className={cn("s-story", index === 0 && "s-story-feature", published.length === 1 && "s-story-wide")}
              >
                {story.days_to_place ? (
                  <div className="s-story-days">
                    <b>{story.days_to_place}</b>
                    <span>
                      {story.days_to_place === 1 ? "day" : "days"}
                      <em>brief → joining</em>
                    </span>
                  </div>
                ) : null}
                <h3>{story.headline}</h3>
                {story.body ? <p>{story.body}</p> : null}
                <div className="s-story-meta">
                  {story.post_label ? <span className="chip">{story.post_label.split("—")[0].trim()}</span> : null}
                  {story.city ? <span className="chip">{story.city}</span> : null}
                  {story.institution_name ? <span className="chip">{story.institution_name}</span> : null}
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {pair.length ? (
          <div className={cn("s-quotes", published.length && "mt-4", pair.length === 2 && "s-quotes-2")}>
            {pair.map((quote) => (
              <figure key={quote.id} className={cn("s-quote", quote.side === "teacher" && "s-quote-dark")}>
                <span aria-hidden className="s-quote-mark">“</span>
                <blockquote>{quote.quote}</blockquote>
                <figcaption className="s-who">
                  <span aria-hidden className="s-who-av">
                    {quote.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={quote.photo_url} alt="" />
                    ) : (
                      initialsOf(quote.author)
                    )}
                  </span>
                  <span className="min-w-0">
                    <b>{quote.author}</b>
                    <small>
                      {quote.side === "teacher"
                        ? [quote.author_role, quote.institution].filter(Boolean).join(" · ")
                        : [quote.author_role, quote.institution].filter(Boolean).join(", ")}
                    </small>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
