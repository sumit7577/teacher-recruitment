"use client";

import { ArrowDownTrayIcon, CheckIcon, ClockIcon, PhoneIcon } from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import EmailCard from "@/components/account/EmailCard";
import Avatar from "@/components/common/Avatar";
import PageHeader from "@/components/workspace/PageHeader";
import ProgressRing from "@/components/workspace/ProgressRing";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import type { TeacherProfileResp } from "@/networking/types";

import { documentLabel, formatPhone } from "../_components/labels";
import Panel from "../_components/Panel";
import Documents from "../_components/profile/Documents";
import Experience from "../_components/profile/Experience";
import GeneratedCv from "../_components/profile/GeneratedCv";
import IntroVideo from "../_components/profile/IntroVideo";
import MatchingFields from "../_components/profile/MatchingFields";
import Tabs from "../_components/Tabs";

type Tab = "documents" | "teach" | "intro" | "cv" | "experience" | "account";

/**
 * "One profile — CV, degree, B.Ed, CTET, experience letters."
 *
 * Who you are on the left, what you are working on to the right, one section at
 * a time. Documents come first because a CV is what gates applying at all —
 * and they are the tab that opens, so the Apply button's `cv_missing` redirect
 * (`?focus=documents`) lands on the thing it told the teacher to fix.
 */
const TABS: { value: Tab; label: string }[] = [
  { value: "documents", label: "Documents" },
  { value: "teach", label: "What you teach" },
  { value: "intro", label: "Introduce yourself" },
  { value: "cv", label: "Your CV" },
  { value: "experience", label: "Where you have taught" },
  { value: "account", label: "Account" },
];

export default function TeacherProfilePage() {
  const profile = useQuery({
    queryKey: ["teacher", "profile"],
    queryFn: ApiController.getTeacherProfile,
  });
  // The taxonomy. Public, unauthenticated, and it changes about never — hence the
  // long staleTime rather than refetching it beside every profile read.
  const facets = useQuery({
    queryKey: ["public", "facets"],
    queryFn: ApiController.getVacancyFacets,
    staleTime: 10 * 60 * 1000,
  });
  const [tab, setTab] = useState<Tab>("documents");

  // Deep-linked from the Apply button's `cv_missing` error. Documents is
  // already the open tab; on a phone the identity card sits above it, so bring
  // the tab into view rather than leaving them at the top of the page.
  const tabs = useRef<HTMLDivElement | null>(null);
  const data = profile.data;
  const ready = Boolean(data);
  useEffect(() => {
    if (!ready) return;
    if (new URLSearchParams(window.location.search).get("focus") === "documents") {
      tabs.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [ready]);

  return (
    <>
      <PageHeader
        title="My profile"
        sub="What schools read first — and what decides your matches."
        actions={
          <button type="button" onClick={() => setTab("cv")} className="btn btn-outline">
            <ArrowDownTrayIcon aria-hidden className="h-4 w-4" />
            My CV
          </button>
        }
      />

      <QueryState isLoading={profile.isLoading} error={profile.error} loadingLabel="Loading your profile">
        {data ? (
          <div className="grid items-start gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
            <IdentityCard profile={data} />

            <div ref={tabs} className="grid min-w-0 scroll-mt-24 gap-4">
              <Tabs idBase="profile" label="Profile sections" tabs={TABS} value={tab} onChange={setTab} />
              {/* Every panel stays mounted and only the open one shows, so a
                  half-edited form survives a look at another tab. */}
              {TABS.map(({ value }) => (
                <div
                  key={value}
                  role="tabpanel"
                  id={`profile-panel-${value}`}
                  aria-labelledby={`profile-tab-${value}`}
                  hidden={tab !== value}
                  className="min-w-0"
                >
                  {value === "documents" ? <Documents profile={data} /> : null}
                  {value === "teach" ? <MatchingFields profile={data} facets={facets.data ?? null} /> : null}
                  {value === "intro" ? <IntroVideo profile={data} /> : null}
                  {value === "cv" ? <GeneratedCv profile={data} /> : null}
                  {value === "experience" ? <Experience profile={data} facets={facets.data ?? null} /> : null}
                  {value === "account" ? <Account profile={data} /> : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </QueryState>
    </>
  );
}

/** What a school reads first, and what is left to do — each line from the
 *  profile itself, mirroring what the completeness number counts. */
function IdentityCard({ profile }: { profile: TeacherProfileResp }) {
  const held = new Set(profile.documents.map((document) => document.kind));
  const checklist: { label: string; done: boolean }[] = [
    { label: "Post, subjects and city", done: Boolean(profile.post && profile.subjects.length && profile.city) },
    { label: "What you hold", done: profile.qualifications.length > 0 },
    { label: "CV uploaded", done: held.has("cv") },
    ...profile.missing_documents
      .filter((kind) => kind !== "cv")
      .map((kind) => ({ label: documentLabel(kind), done: false })),
    ...profile.documents
      .filter((document) => document.status === "rejected")
      .map((document) => ({ label: `A clearer ${document.kind_label}`, done: false })),
    { label: "One line about you", done: Boolean(profile.headline) },
    { label: "A short note for schools", done: Boolean(profile.about) },
    { label: "An introduction video", done: Boolean(profile.youtube_url || profile.intro_video) },
  ];

  return (
    <aside className="min-w-0 xl:sticky xl:top-[88px]">
      <section className="card grid justify-items-start gap-4 p-6">
        {profile.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.image} alt="" className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <Avatar name={profile.name} size="xl" />
        )}
        <div className="min-w-0">
          <h2 className="font-display text-[26px] leading-tight font-semibold text-ink-1">{profile.name}</h2>
          <p className="mt-1 text-sm text-ink-2">
            {[profile.post_label, profile.city, profile.experience_label].filter(Boolean).join(" · ")}
          </p>
          <p className="text-[13.5px] tabular-nums text-ink-3">{formatPhone(profile.phone)}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span
            className={cn(
              "chip chip-dot",
              profile.verification === "verified" ? "chip-ok" : profile.verification === "rejected" ? "chip-bad" : "chip-warn",
            )}
          >
            {profile.verification === "verified"
              ? "Verified by the office"
              : profile.verification === "rejected"
                ? "Needs attention"
                : "Awaiting verification"}
          </span>
          {profile.police_verified ? <span className="chip chip-dot chip-ok">Police verified</span> : null}
        </div>

        <div className="flex items-center gap-3.5">
          <ProgressRing value={profile.completeness} size={64} />
          <div>
            <p className="text-sm font-bold text-ink-1">Profile completeness</p>
            <p className="text-[12.5px] text-ink-3">The first thing a school reads.</p>
          </div>
        </div>

        <ul className="grid w-full gap-2">
          {checklist.map((item) => (
            <li
              key={item.label}
              className={cn("flex items-center gap-2.5 text-[13.5px] font-semibold", item.done ? "text-ink-2" : "text-ink-1")}
            >
              {item.done ? (
                <CheckIcon aria-hidden className="h-4 w-4 shrink-0 text-ok" />
              ) : (
                <ClockIcon aria-hidden className="h-4 w-4 shrink-0 text-warn" />
              )}
              <span className="min-w-0">{item.label}</span>
              <span className="sr-only">{item.done ? "— done" : "— to do"}</span>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}

function Account({ profile }: { profile: TeacherProfileResp }) {
  return (
    <div className="grid gap-4">
      <EmailCard />
      <Panel title="Mobile number" sub="Your mobile number is your login.">
        <p className="flex items-center gap-2.5">
          <PhoneIcon aria-hidden className="h-5 w-5 shrink-0 text-ink-3" />
          <b className="font-bold tabular-nums text-ink-1">{formatPhone(profile.phone)}</b>
        </p>
      </Panel>
    </div>
  );
}
