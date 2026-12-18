"use client";

import { MagnifyingGlassIcon, UserGroupIcon } from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import Banner from "@/components/common/Banner";
import EmptyState from "@/components/common/EmptyState";
import Segmented from "@/components/common/Segmented";
import HeartButton from "@/components/connect/HeartButton";
import TeacherResultCard from "@/components/connect/TeacherResultCard";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";

type Km = "5" | "10" | "25" | "50";

const DISTANCES: { value: Km; label: string }[] = [
  { value: "5", label: "5 km" },
  { value: "10", label: "10 km" },
  { value: "25", label: "25 km" },
  { value: "50", label: "50 km" },
];

/** Teachers who take home tuition, nearest first.
 *
 *  The list carries no phone and no email — that is the product, not an
 *  oversight. Contact happens after an interest is accepted, through the
 *  conversation, which is also the only record of it.
 */
export default function FindTutorPage() {
  const [subject, setSubject] = useState("");
  const [km, setKm] = useState<Km>("25");

  const teachers = useQuery({
    queryKey: ["student", "teachers", { subject, km }],
    queryFn: () => ApiController.getNearbyTeachers({
      ...(subject ? { subject } : {}), km: Number(km),
    }),
  });
  // Already cached from the dashboard — read here only to say why hearts may
  // be refused until a guardian has agreed.
  const profile = useQuery({
    queryKey: ["student", "profile"],
    queryFn: ApiController.getStudentProfile,
    retry: false,
  });

  const rows = teachers.data?.results ?? [];

  return (
    <>
      <PageHeader
        title="Find a tutor"
        sub="Teachers near you who take home tuition. Tap the heart, and once they accept you can message each other."
      />

      {profile.data?.needs_consent ? (
        <Banner
          tone="accent"
          title="A parent or guardian needs to agree"
          action={<Link href="/student/profile" className="btn btn-accent btn-sm">Give consent</Link>}
        >
          Until then nothing is shown to any teacher and nobody can message you.
        </Banner>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex h-[42px] min-w-0 flex-1 basis-60 items-center gap-2.5 rounded-full border border-line bg-surface px-3.5 focus-within:border-accent sm:max-w-[300px]">
          <MagnifyingGlassIcon aria-hidden className="h-4 w-4 shrink-0 text-ink-3" />
          <label htmlFor="subject" className="sr-only">Subject</label>
          <input
            id="subject"
            type="search"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Subject — Maths"
            className="w-full min-w-0 bg-transparent text-[14.5px] font-medium text-ink-1 outline-none placeholder:font-normal placeholder:text-ink-3"
          />
        </div>
        <Segmented<Km> label="Within" options={DISTANCES} value={km} onChange={setKm} />
      </div>

      <QueryState isLoading={teachers.isLoading} error={teachers.error}>
        {rows.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((teacher) => (
              <TeacherResultCard
                key={teacher.id}
                teacher={teacher}
                showPolice={false}
                footer={<HeartButton toUser={teacher.user_id} label="I'm interested" className="ml-auto" />}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={UserGroupIcon}
            title="No tutors yet"
            hint="Nobody matching that is listed near you. Try a wider distance, or post what you need and let teachers come to you."
          >
            <Link href="/student/requirements" className="btn btn-accent">Post what we need</Link>
          </EmptyState>
        )}
      </QueryState>
    </>
  );
}
