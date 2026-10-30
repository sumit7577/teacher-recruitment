"use client";

import {
  ArrowDownTrayIcon,
  LockClosedIcon,
  PlayCircleIcon,
} from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import Column from "@/components/common/Column";
import Row from "@/components/common/Row";
import HeartButton from "@/components/connect/HeartButton";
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
  const [open, setOpen] = useState<string | null>(null);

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
      <Row className="flex-wrap items-end gap-3">
        <Column className="min-w-[10rem] flex-1 gap-0">
          <label htmlFor="q" className="label">Name or headline</label>
          <input
            id="q" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Physics, CBSE" className="field"
          />
        </Column>
        <Column className="min-w-[8rem] flex-1 gap-0">
          <label htmlFor="subject" className="label">Subject</label>
          <input
            id="subject" value={subject} onChange={(e) => setSubject(e.target.value)}
            placeholder="Mathematics" className="field"
          />
        </Column>
        <Column className="min-w-[8rem] flex-1 gap-0">
          <label htmlFor="city" className="label">City</label>
          <input
            id="city" value={city} onChange={(e) => setCity(e.target.value)}
            placeholder="Lucknow" className="field"
          />
        </Column>
      </Row>

      <QueryState
        isLoading={teachers.isLoading}
        error={teachers.error}
        isEmpty={rows.length === 0}
        emptyTitle="No teachers match that"
        emptyHint="Try a broader subject, or clear the city. Teachers who have hidden their profile never appear here."
      >
        <Column className="gap-2.5">
          {rows.map((teacher) => (
            <TeacherRow
              key={teacher.id}
              teacher={teacher}
              expanded={open === teacher.id}
              onToggle={() => setOpen(open === teacher.id ? null : teacher.id)}
            />
          ))}
        </Column>
      </QueryState>
    </>
  );
}

function TeacherRow({
  teacher, expanded, onToggle,
}: {
  teacher: TeacherCard;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <Column className="card gap-2 p-4">
      <Row className="flex-wrap items-start justify-between gap-3">
        <Column className="min-w-0 flex-1 gap-0.5">
          <span className="font-display text-sm font-bold text-ink-1">{teacher.name}</span>
          <span className="text-xs text-ink-3">
            {teacher.designation_label || teacher.post_label}
            {teacher.city ? ` · ${teacher.city}` : ""}
            {teacher.experience_label ? ` · ${teacher.experience_label}` : ""}
          </span>
          {teacher.subjects?.length ? (
            <Row className="flex-wrap gap-1 pt-1">
              {teacher.subjects.map((s) => <span key={s} className="chip">{s}</span>)}
            </Row>
          ) : null}
        </Column>
        <Column className="shrink-0 items-end gap-1.5">
          {teacher.verification === "verified" ? (
            <span className="chip chip-ok">Verified</span>
          ) : null}
          {teacher.intro_video || teacher.youtube_embed_url ? (
            <Row className="items-center gap-1 text-xs text-ink-3">
              <PlayCircleIcon aria-hidden className="h-4 w-4" />
              Has a video
            </Row>
          ) : null}
          <HeartButton toUser={teacher.user_id} label="Interested" />
        </Column>
      </Row>

      {teacher.headline ? <p className="text-sm text-ink-2">{teacher.headline}</p> : null}

      <Row className="pt-1">
        <button type="button" onClick={onToggle} className="btn btn-ghost border border-line text-xs">
          {expanded ? "Close" : "Open full profile"}
        </button>
      </Row>

      {expanded ? <TeacherDetail id={teacher.id} name={teacher.name} /> : null}
    </Column>
  );
}

/**
 * The full profile, fetched on open rather than with the list.
 *
 * Deliberately a second request: the list is twenty cards and the gate is
 * asked per teacher, so folding the answer into the list would mean asking it
 * twenty times to render one.
 */
function TeacherDetail({ id, name }: { id: string; name: string }) {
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

  return (
    <QueryState isLoading={detail.isLoading} error={detail.error} loadingLabel="Opening">
      {detail.data ? (
        <Column className="gap-3 border-t border-line pt-3">
          {detail.data.about ? <p className="text-sm text-ink-2">{detail.data.about}</p> : null}

          {detail.data.youtube_embed_url ? (
            <div className="overflow-hidden rounded-xl border border-line">
              <iframe
                src={detail.data.youtube_embed_url}
                title={`${name} introducing themselves`}
                allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
                allowFullScreen
                className="aspect-video w-full"
              />
            </div>
          ) : detail.data.intro_video ? (
            <video
              src={detail.data.intro_video}
              controls
              preload="metadata"
              className="aspect-video w-full rounded-xl border border-line bg-ink-1"
            />
          ) : null}

          {detail.data.locked ? (
            <Row className="flex-wrap items-center gap-2 rounded-xl bg-warn-soft p-3.5">
              <LockClosedIcon aria-hidden className="h-5 w-5 shrink-0 text-warn" />
              <span className="text-sm text-ink-2">{detail.data.locked_reason}</span>
            </Row>
          ) : (
            <Column className="gap-2 rounded-xl border border-line p-3.5">
              <Row className="flex-wrap gap-x-6 gap-y-1 text-sm">
                {detail.data.phone ? (
                  <span className="text-ink-1">
                    <span className="text-ink-3">Phone </span>{detail.data.phone}
                  </span>
                ) : null}
                {detail.data.email ? (
                  <span className="text-ink-1">
                    <span className="text-ink-3">Email </span>{detail.data.email}
                  </span>
                ) : null}
                {detail.data.expected_salary_lpa ? (
                  <span className="text-ink-1">
                    <span className="text-ink-3">Expects </span>
                    {detail.data.expected_salary_lpa} LPA
                  </span>
                ) : null}
                {detail.data.notice_period_days ? (
                  <span className="text-ink-1">
                    <span className="text-ink-3">Notice </span>
                    {detail.data.notice_period_days} days
                  </span>
                ) : null}
              </Row>
              <Row>
                <button
                  type="button"
                  onClick={download}
                  disabled={working}
                  className="btn btn-accent"
                >
                  <ArrowDownTrayIcon aria-hidden className="h-4 w-4" />
                  {working ? "Preparing…" : "Download CV"}
                </button>
              </Row>
            </Column>
          )}

          {detail.data.experience?.length ? (
            <Column className="gap-1.5">
              <span className="label">Where they have taught</span>
              {detail.data.experience.map((row) => (
                <Row key={row.id} className="flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm text-ink-1">{row.institution}</span>
                  <span className="text-xs text-ink-3">
                    {[row.subject, row.city, row.board_label].filter(Boolean).join(" · ")}
                  </span>
                </Row>
              ))}
            </Column>
          ) : null}
        </Column>
      ) : null}
    </QueryState>
  );
}
