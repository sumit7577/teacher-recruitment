"use client";

import { PlayIcon } from "@heroicons/react/24/solid";

import Avatar from "@/components/common/Avatar";
import type { TeacherCard } from "@/networking/types";

/** "PGT — Post Graduate Teacher" → "PGT". The long label is right on a form; on
 *  a card the abbreviation is what a school says out loud. */
export function shortPost(label: string): string {
  return label.split(" — ")[0] ?? label;
}

/**
 * One teacher in a search result — the institution's "Find teachers" and the
 * family's "Find a tutor" draw the same card, with their own footer.
 *
 * Nothing here is contact information: the card is what a teacher has chosen
 * to show to anyone looking. The footer carries the heart (and, for a school,
 * the way into the full profile).
 */
export default function TeacherResultCard({
  teacher, footer, showPolice = true,
}: {
  teacher: TeacherCard;
  footer: React.ReactNode;
  showPolice?: boolean;
}) {
  const role = teacher.designation_label || shortPost(teacher.post_label);
  const line = [role, teacher.city, teacher.experience_label].filter(Boolean).join(" · ");
  const hasVideo = Boolean(teacher.intro_video || teacher.youtube_embed_url);

  return (
    <section className="card flex flex-col gap-3 p-5">
      <div className="flex items-start gap-3.5">
        <Avatar name={teacher.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-xl font-semibold leading-tight text-ink-1">{teacher.name}</h2>
          {line ? <p className="mt-1 text-[13.5px] text-ink-3">{line}</p> : null}
        </div>
        {hasVideo ? (
          <span className="chip chip-info shrink-0">
            <PlayIcon aria-hidden className="h-3 w-3" />
            Video
          </span>
        ) : null}
      </div>

      {teacher.headline ? (
        <p className="font-display text-[15.5px] font-medium italic leading-snug text-ink-1">
          &ldquo;{teacher.headline}&rdquo;
        </p>
      ) : null}

      <div className="flex flex-wrap gap-1.5">
        {(teacher.subjects ?? []).map((subject) => (
          <span key={subject} className="chip">{subject}</span>
        ))}
        {teacher.verification === "verified" ? (
          <span className="chip chip-dot chip-ok">Verified</span>
        ) : teacher.verification === "pending" ? (
          <span className="chip chip-dot chip-warn">Being verified</span>
        ) : null}
        {showPolice && teacher.police_verified ? <span className="chip chip-ok">Police verified</span> : null}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-line pt-3">
        {footer}
      </div>
    </section>
  );
}
