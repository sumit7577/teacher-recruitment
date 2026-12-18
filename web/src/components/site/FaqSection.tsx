"use client";

import { useState } from "react";

import Accent from "@/components/site/Accent";
import type { FaqResp } from "@/networking/types";

/**
 * Section 8's FAQs, grouped by who is asking.
 *
 * Both sides ask completely different questions — a teacher wants to know
 * whether registering costs anything, a principal wants to know how long a
 * shortlist takes — so one undifferentiated list makes each side read past half
 * of it. The tabs only appear when there is genuinely more than one audience to
 * choose between.
 *
 * Plain <details>/<summary> rather than a bespoke accordion: it is keyboard
 * accessible and findable by the browser's own in-page search without any of
 * that being written, and in-page search is how people actually use an FAQ.
 *
 * `aside` is the "ask the office" card under the heading — passed in from the
 * server page, which has the office's numbers.
 */
const LABELS: Record<string, string> = {
  all: "Everyone",
  teacher: "Teachers",
  institution: "Institutions",
  student: "Parents",
};

export default function FaqSection({ faqs, aside }: { faqs: FaqResp[]; aside?: React.ReactNode }) {
  const published = faqs.filter((faq) => faq.is_published);
  const audiences = [...new Set(published.map((faq) => faq.audience))];
  const tabs = audiences.filter((audience) => audience !== "all");
  const [tab, setTab] = useState<string>(tabs[0] ?? audiences[0] ?? "all");

  if (!published.length) return null;

  // "Everyone" questions belong under whichever tab is open, not in a tab of
  // their own that nobody clicks.
  const shown = published.filter((faq) => faq.audience === tab || faq.audience === "all");

  return (
    <section className="s-section pt-0" aria-labelledby="faq-heading">
      <div className="s-wrap s-faq">
        <div>
          <span className="eyebrow eyebrow-rule">Questions</span>
          <h2 id="faq-heading" className="s-display s-h2 mt-4 text-ink-1">
            <Accent text="Questions we are asked." />
          </h2>
          {aside}
        </div>

        <div>
          {tabs.length > 1 ? (
            <div className="seg mb-5" role="group" aria-label="Questions for">
              {tabs.map((audience) => (
                <button
                  key={audience}
                  type="button"
                  aria-pressed={tab === audience}
                  onClick={() => setTab(audience)}
                >
                  {LABELS[audience] ?? audience}
                </button>
              ))}
            </div>
          ) : null}

          <div>
            {shown.map((faq, index) => (
              <details key={faq.id} className="s-qa" open={index === 0}>
                <summary>
                  <span className="min-w-0">{faq.question}</span>
                  <span aria-hidden className="s-pm" />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
