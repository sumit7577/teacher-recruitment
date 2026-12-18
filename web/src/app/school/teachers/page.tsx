"use client";

import {
  AcademicCapIcon,
  ArrowDownTrayIcon,
  ArrowRightIcon,
  BuildingLibraryIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import Banner from "@/components/common/Banner";
import Drawer from "@/components/common/Drawer";
import EmptyState from "@/components/common/EmptyState";
import HeartButton from "@/components/connect/HeartButton";
import TeacherResultCard, { shortPost } from "@/components/connect/TeacherResultCard";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";
import type { TeacherCard } from "@/networking/types";

/**
 * Find teachers — the institution's side of items 11 and 12.
 *
 * Search is open to any signed-in institution: a school that cannot see who is
 * on the platform has no reason to join it. What is gated is *reaching* those
 * people — the phone number, the email and the CV — and that gate is the
 * server's, asked again on every detail open. Nothing here decides access; it
 * renders the answer the server gave, including the reason.
 */
export default function FindTeachersPage() {
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("");
  const [city, setCity] = useState("");
  const [open, setOpen] = useState<TeacherCard | null>(null);
  const close = useCallback(() => setOpen(null), []);

  const teachers = useQuery({
    queryKey: ["school", "teachers", { query, subject, city }],
    queryFn: () => ApiController.searchSchoolTeachers({
      ...(query ? { q: query } : {}),
      ...(subject ? { subject } : {}),
      ...(city ? { city } : {}),
    }),
  });

  const rows = teachers.data?.results ?? [];

  return (
    <>
      <PageHeader
        title="Find teachers"
        sub="Teachers who are open to work and have chosen to be found. Open a profile for their contact details and CV."
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <SearchPill
          id="q" label="Name or headline" icon={MagnifyingGlassIcon}
          value={query} onChange={setQuery} placeholder="Name or headline — Physics, CBSE"
          className="basis-72"
        />
        <SearchPill
          id="subject" label="Subject" icon={AcademicCapIcon}
          value={subject} onChange={setSubject} placeholder="Subject"
          className="basis-36 sm:max-w-[240px]"
        />
        <SearchPill
          id="city" label="City" icon={MapPinIcon}
          value={city} onChange={setCity} placeholder="City"
          className="basis-36 sm:max-w-[220px]"
        />
      </div>

      <QueryState isLoading={teachers.isLoading} error={teachers.error}>
        {rows.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((teacher) => (
              <TeacherResultCard
                key={teacher.id}
                teacher={teacher}
                footer={
                  <>
                    <button
                      type="button"
                      onClick={() => setOpen(teacher)}
                      className="btn btn-ghost btn-sm -ml-2"
                    >
                      Open full profile
                      <ArrowRightIcon aria-hidden className="h-4 w-4" />
                    </button>
                    <HeartButton toUser={teacher.user_id} label="Interested" />
                  </>
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={UserGroupIcon}
            title="No teachers match that"
            hint="Try a broader subject, or clear the city. Teachers who have hidden their profile never appear here."
          />
        )}
      </QueryState>

      {open ? <TeacherDetail teacher={open} onClose={close} /> : null}
    </>
  );
}

/** A rounded search box with an icon. The label is real but visually hidden —
 *  the placeholder says the same thing to a sighted person. */
function SearchPill({
  id, label, icon: Icon, value, onChange, placeholder, className,
}: {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div
      className={`flex h-[42px] min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-surface px-3.5 focus-within:border-accent ${className ?? ""}`}
    >
      <Icon aria-hidden className="h-4 w-4 shrink-0 text-ink-3" />
      <label htmlFor={id} className="sr-only">{label}</label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent text-[14.5px] font-medium text-ink-1 outline-none placeholder:font-normal placeholder:text-ink-3"
      />
    </div>
  );
}

/**
 * The full profile, fetched on open rather than with the list.
 *
 * Deliberately a second request: the list is twenty cards and the gate is
 * asked per teacher, so folding the answer into the list would mean asking it
 * twenty times to render one.
 */
function TeacherDetail({ teacher, onClose }: { teacher: TeacherCard; onClose: () => void }) {
  const { id, name } = teacher;
  const [working, setWorking] = useState(false);
  const detail = useQuery({
    queryKey: ["school", "teacher", id],
    queryFn: () => ApiController.getSchoolTeacher(id),
  });

  const download = async () => {
    setWorking(true);
    try {
      const blob = await ApiController.downloadSchoolTeacherCv(id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${name.replace(/\s+/g, "-").toLowerCase()}-cv.pdf`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Downloaded. The teacher is told who fetched it.");
    } catch {
      // The server answers 402 when the institution has not subscribed. The
      // locked banner above already says why, so this stays short.
      toast.error("That CV is not available on your current plan.");
    } finally {
      setWorking(false);
    }
  };

  const data = detail.data;
  const role = teacher.designation_label || shortPost(teacher.post_label);

  return (
    <Drawer
      title={name}
      crumb={`Find teachers / ${name}`}
      onClose={onClose}
      footer={
        data ? (
          <div className="flex flex-wrap justify-end gap-2">
            {data.locked ? (
              <HeartButton toUser={teacher.user_id} label="Interested" size="md" />
            ) : (
              <button type="button" onClick={download} disabled={working} className="btn btn-accent">
                <ArrowDownTrayIcon aria-hidden className="h-4 w-4" />
                {working ? "Preparing…" : "Download CV"}
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      <div className="flex items-start gap-4">
        <Avatar name={name} size="xl" />
        <div className="min-w-0">
          <p className="text-ink-2">
            {[role, teacher.subjects.join(", "), teacher.city, teacher.experience_label].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {teacher.verification === "verified" ? (
              <span className="chip chip-dot chip-ok">Verified</span>
            ) : teacher.verification === "pending" ? (
              <span className="chip chip-dot chip-warn">Being verified</span>
            ) : null}
            {teacher.police_verified ? <span className="chip chip-ok">Police verified</span> : null}
          </div>
        </div>
      </div>

      {teacher.headline ? (
        <p className="font-display text-lg font-medium italic leading-snug text-ink-1">&ldquo;{teacher.headline}&rdquo;</p>
      ) : null}

      <QueryState isLoading={detail.isLoading} error={detail.error} loadingLabel="Opening">
        {data ? (
          <div className="grid gap-5">
            {data.about ? <p className="text-[15px] leading-relaxed text-ink-2">{data.about}</p> : null}

            {data.youtube_embed_url ? (
              <div className="overflow-hidden rounded-2xl border border-line">
                <iframe
                  src={data.youtube_embed_url}
                  title={`${name} introducing themselves`}
                  allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="aspect-video w-full"
                />
              </div>
            ) : data.intro_video ? (
              <video
                src={data.intro_video}
                controls
                preload="metadata"
                className="aspect-video w-full rounded-2xl border border-line bg-ink-1"
              />
            ) : null}

            {data.locked ? (
              <Banner tone="warn" icon={LockClosedIcon} title="Contact details are locked">
                {data.locked_reason}
              </Banner>
            ) : (
              <dl className="kv">
                <div>
                  <dt>Phone</dt>
                  <dd className="tabular-nums">{data.phone || "—"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd className="break-all">{data.email || "—"}</dd>
                </div>
                <div>
                  <dt>Expects</dt>
                  <dd className="tabular-nums">{data.expected_salary_lpa ? `${data.expected_salary_lpa} LPA` : "—"}</dd>
                </div>
                <div>
                  <dt>Notice</dt>
                  <dd className="tabular-nums">{data.notice_period_days ? `${data.notice_period_days} days` : "—"}</dd>
                </div>
              </dl>
            )}

            {data.experience?.length ? (
              <div>
                <p className="section-label mb-3">Where they have taught</p>
                <ol className="grid">
                  {data.experience.map((row, index) => (
                    <li key={row.id} className="relative grid grid-cols-[28px_1fr] gap-3 pb-4 last:pb-0">
                      {index < (data.experience?.length ?? 0) - 1 ? (
                        <span aria-hidden className="absolute top-7 bottom-0 left-[13.5px] w-[1.5px] bg-line" />
                      ) : null}
                      <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-surface-2 text-ink-3">
                        <BuildingLibraryIcon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 text-sm">
                        <p className="font-bold text-ink-1">{row.institution}</p>
                        <p className="text-[12.5px] text-ink-3">
                          {[row.subject, row.city, row.board_label].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
        ) : null}
      </QueryState>
    </Drawer>
  );
}
