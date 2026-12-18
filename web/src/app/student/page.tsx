"use client";

import {
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  HeartIcon,
  LockClosedIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import Avatar from "@/components/common/Avatar";
import Banner from "@/components/common/Banner";
import EmptyState from "@/components/common/EmptyState";
import HelloBand from "@/components/workspace/HelloBand";
import StatCard from "@/components/workspace/StatCard";
import ApiController from "@/networking";

import { firstName, greeting, plural } from "./_components/bits";

const STEPS = [
  ["Post what you need", "The class, the subjects, and roughly when."],
  ["Teachers nearby ask", "Those who take home tuition can send you an interest request."],
  ["You accept the ones you like", "Only then can either of you message."],
] as const;

/** The family's first screen. Deliberately thin: the one thing that matters is
 *  whether consent is outstanding, because nothing works until it is given. */
export default function StudentDashboard() {
  const profile = useQuery({
    queryKey: ["student", "profile"],
    queryFn: ApiController.getStudentProfile,
    retry: false,
  });
  const requirements = useQuery({
    queryKey: ["student", "requirements"],
    queryFn: ApiController.getMyRequirements,
  });
  const interests = useQuery({
    queryKey: ["connect", "interests", "received"],
    queryFn: () => ApiController.getInterests("received"),
  });

  const me = profile.data;
  const needsConsent = me?.needs_consent;
  const open = (requirements.data?.results ?? []).filter((r) => r.status === "open").length;
  const pending = (interests.data?.results ?? []).filter((i) => i.status === "pending");
  const waiting = pending.length;

  const student = me ? firstName(me.student_name) : "";
  const reader = me ? firstName(me.account_holder === "parent" ? me.guardian_name : me.student_name) : "";
  const whom = me?.account_holder === "parent" && student ? student : "you";

  return (
    <>
      {needsConsent ? (
        <Banner
          tone="accent"
          title="A parent or guardian needs to agree"
          action={<Link href="/student/profile" className="btn btn-accent btn-sm">Give consent</Link>}
        >
          Until then nothing is shown to any teacher and nobody can message you.
        </Banner>
      ) : null}

      {profile.isError ? (
        <Banner
          tone="accent"
          title="Tell us who this is for"
          action={<Link href="/student/profile" className="btn btn-accent btn-sm">Add our details</Link>}
        >
          Only the class and the general area are ever shown to a teacher.
        </Banner>
      ) : null}

      <HelloBand
        eyebrow={me ? [student, me.klass_label, me.city].filter(Boolean).join(" · ") : undefined}
        title={`${greeting()}${reader ? `, ${reader}` : ""}`}
        sub={
          waiting
            ? `${plural(waiting, "teacher wants", "teachers want")} to tutor ${whom}. Accept one and you can message each other.`
            : "Nothing is waiting for you right now."
        }
        actions={
          <>
            <Link href="/student/requirements" className="btn btn-accent">
              <PlusIcon aria-hidden className="h-4 w-4" />
              Post what we need
            </Link>
            <Link href="/student/teachers" className="btn btn-glass">Find a tutor</Link>
          </>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 gap-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <StatCard
              label="Posted"
              value={open}
              note={open === 1 ? "open requirement" : "open requirements"}
              href="/student/requirements"
              tone="accent"
              icon={ClipboardDocumentListIcon}
            />
            <StatCard
              label="Waiting"
              value={waiting}
              note="interest requests"
              href="/student/interests"
              tone={waiting ? "warn" : "plain"}
              icon={HeartIcon}
            />
          </div>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 pt-[18px] pb-3.5">
              <h2 className="font-sans text-[15.5px] font-bold tracking-normal text-ink-1">Waiting for your answer</h2>
              <Link href="/student/interests" className="text-sm font-bold text-accent hover:underline">All</Link>
            </div>
            {pending.length ? (
              <ul className="border-t border-line-2">
                {pending.map((row) => (
                  <li key={row.id} className="border-t border-line-2 first:border-t-0">
                    <Link
                      href="/student/interests"
                      className="flex items-start gap-3.5 px-5 py-3.5 transition-colors hover:bg-paper"
                    >
                      <Avatar name={row.person.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-bold text-ink-1">{row.person.name}</p>
                        <p className="mt-0.5 text-[13px] text-ink-3">
                          {row.message ? <>&ldquo;{row.message}&rdquo;</> : row.context_label}
                        </p>
                      </div>
                      <ChevronRightIcon aria-hidden className="mt-2.5 h-4 w-4 shrink-0 text-ink-3" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="border-t border-line-2">
                <EmptyState
                  bare
                  icon={HeartIcon}
                  title="Nothing waiting"
                  hint="When a teacher asks to take your requirement, it shows here."
                />
              </div>
            )}
          </section>
        </div>

        <aside className="grid min-w-0 gap-4">
          <section className="card p-5">
            <h2 className="font-sans text-[15.5px] font-bold tracking-normal text-ink-1">How this works</h2>
            <ol className="mt-4 grid">
              {STEPS.map(([title, line], index) => (
                <li key={title} className="relative grid grid-cols-[28px_1fr] gap-3 pb-4 last:pb-0">
                  {index < STEPS.length - 1 ? (
                    <span aria-hidden className="absolute top-7 bottom-0 left-[13.5px] w-[1.5px] bg-line" />
                  ) : null}
                  <span
                    aria-hidden
                    className={
                      index === 0
                        ? "grid h-7 w-7 place-items-center rounded-full bg-accent-100 font-display text-[13px] font-semibold text-accent-text"
                        : "grid h-7 w-7 place-items-center rounded-full bg-surface-2 font-display text-[13px] font-semibold text-ink-3"
                    }
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 text-sm">
                    <p className="font-bold text-ink-1">{title}</p>
                    <p className="text-[12.5px] text-ink-3">{line}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="card flex items-start gap-3 p-5">
            <LockClosedIcon aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-ink-2" />
            <p className="text-[13.5px] text-ink-2">
              Teachers see the class, the subjects and your general area — <b className="text-ink-1">never</b> your
              address, {student ? `${student}’s` : "the"} date of birth or a phone number.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
