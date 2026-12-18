import {
  AcademicCapIcon,
  ArrowRightIcon,
  HomeIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import type { Metadata } from "next";
import Link from "next/link";

import Accent from "@/components/site/Accent";
import PageHero from "@/components/site/PageHero";
import { serverGetData } from "@/networking/server";
import type { PublicSiteResp } from "@/networking/types";

export const metadata: Metadata = {
  title: "Home tuition — find a tutor, or take tuition work",
  description:
    "Parents post what they need and teachers nearby ask to take it. Every teacher's certificates are checked before anyone meets.",
};

export const revalidate = 300;

/**
 * The public face of section 6.
 *
 * Two audiences on one page, because the same page is the answer to both "I
 * need a tutor for my daughter" and "I would take tuition work in the
 * evenings", and splitting it would mean guessing which one a visitor is
 * before they have told us.
 *
 * No listings are shown here. A tuition requirement carries a child's class and
 * area, and that is behind a sign-in on purpose — a public page of them would
 * be a directory of children, which is precisely what the consent rule exists
 * to prevent.
 */
const PARENT_STEPS = [
  { title: "Post what you need", body: "The class, the subjects and roughly when." },
  { title: "Teachers nearby ask", body: "Verified teachers in your area send an interest request." },
  { title: "You choose", body: "Accept the ones you like — only then can anyone message you." },
];

const TEACHER_STEPS = [
  { title: "Tick “home tuition”", body: "On your profile — the same profile you apply for posts with." },
  { title: "See requirements near you", body: "With the budget stated up front." },
  { title: "Ask to take it", body: "The ones that suit your timetable. The family decides." },
];

export default async function TuitionPage() {
  const site = await serverGetData<PublicSiteResp>("/v1/public/site/");

  return (
    <>
      <PageHero
        crumb="Tuition"
        eyebrow="Home tuition"
        title={<>Home tuition, with the checking <Accent text="already done." /></>}
        lede="Say what you need. Teachers near you ask to take it, and you choose who to speak to. Every teacher's degree and certificates are verified by our office before anyone meets."
        actions={
          <>
            <Link href="/register?as=student" className="btn btn-accent btn-lg">
              I need a tutor
              <ArrowRightIcon aria-hidden className="h-4 w-4" />
            </Link>
            <Link href="/register?as=teacher" className="btn btn-glass btn-lg">
              I want tuition work
            </Link>
          </>
        }
      />

      <section className="s-section" aria-labelledby="tuition-how">
        <div className="s-wrap">
          <div className="s-sec-head">
            <div>
              <span className="eyebrow eyebrow-rule">How it works</span>
              <h2 id="tuition-how" className="s-display s-h2 text-ink-1">
                Two sides, one <Accent text="rule." />
              </h2>
            </div>
            <p className="s-lede max-w-[430px]">
              Nobody can message a family until the family says yes. Everything else follows from that.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Side
              tone="parent"
              Icon={HomeIcon}
              title="For parents"
              steps={PARENT_STEPS}
              note={
                <>
                  <b className="text-ink-1">What a teacher sees:</b> the class, the subjects and your general
                  area. Never your address, never a phone number, never a date of birth. If the student is
                  under 18, nothing is shown at all until a parent or guardian agrees.
                </>
              }
              action={<Link href="/register?as=student" className="btn btn-deep">Post what you need</Link>}
            />
            <Side
              tone="teacher"
              Icon={AcademicCapIcon}
              title="For teachers"
              steps={TEACHER_STEPS}
              note="Tuition work sits alongside a school post, not instead of it. The same profile and the same verified certificates do both."
              action={<Link href="/register?as=teacher" className="btn btn-accent">Register as a teacher</Link>}
            />
          </div>

          <div className="banner banner-info mt-4">
            <span aria-hidden className="banner-icon"><LockClosedIcon className="h-5 w-5" /></span>
            <p className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-ink-2">
              <b className="text-ink-1">No listings on this page, on purpose.</b> A tuition requirement carries a
              child&apos;s class and area, so the list is only visible to signed-in, verified teachers.
            </p>
          </div>
        </div>
      </section>

      {site?.live_vacancies ? (
        <section className="s-wrap" aria-labelledby="tuition-jobs">
          <div className="s-closer">
            <div className="s-closer-grid">
              <div>
                <h2 id="tuition-jobs" className="s-display mt-0">Looking for a full-time post instead?</h2>
                <p>
                  <span className="tabular-nums">{site.live_vacancies}</span> school and coaching{" "}
                  {site.live_vacancies === 1 ? "vacancy is" : "vacancies are"} open right now.
                </p>
              </div>
              <div className="s-closer-acts">
                <Link href="/jobs" className="btn btn-lg s-btn-white">
                  See the vacancies
                  <ArrowRightIcon aria-hidden className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

function Side({
  tone, Icon, title, steps, note, action,
}: {
  tone: "parent" | "teacher";
  Icon: React.ComponentType<{ className?: string }>;
  title: string;
  steps: { title: string; body: string }[];
  note: React.ReactNode;
  action: React.ReactNode;
}) {
  const teacher = tone === "teacher";
  return (
    <div
      className={
        teacher
          ? "flex flex-col gap-5 rounded-[32px] border border-accent-100 bg-accent-50 p-6 sm:p-8"
          : "card flex flex-col gap-5 rounded-[32px] p-6 sm:p-8"
      }
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className={
            teacher
              ? "grid h-12 w-12 place-items-center rounded-[15px] bg-accent text-accent-ink"
              : "grid h-12 w-12 place-items-center rounded-[15px] bg-deep-100 text-deep"
          }
        >
          <Icon className="h-6 w-6" />
        </span>
        <h3 className="font-display text-[1.7rem] font-semibold leading-tight text-ink-1">{title}</h3>
      </div>
      <ol className="s-mini-pipe">
        {steps.map((step, index) => (
          <li key={step.title} className={index === steps.length - 1 ? "k" : undefined}>
            <i>{index + 1}</i>
            <div>
              <b>{step.title}</b>
              {step.body}
            </div>
          </li>
        ))}
      </ol>
      <p className={`rounded-[16px] p-4 text-[13.5px] leading-relaxed text-ink-2 ${teacher ? "bg-surface" : "bg-paper"}`}>{note}</p>
      <div className="mt-auto">{action}</div>
    </div>
  );
}
