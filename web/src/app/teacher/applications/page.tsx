"use client";

import { InformationCircleIcon, SparklesIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import Link from "next/link";
import { useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import Banner from "@/components/common/Banner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import DateTile from "@/components/common/DateTile";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import StageBadge from "@/components/workspace/StageBadge";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";
import type { MyApplication } from "@/networking/types";

import { CLOSED_STAGES } from "../_components/labels";
import Track from "../_components/Track";

type Show = "all" | "open";

/**
 * "Every application and the stage it has reached — set by the school, not guessed
 * at."
 *
 * This screen is the product's answer to the "koi update?" phone call, so it leads
 * with the stage and the demo-class date rather than with the vacancy.
 */
export default function TeacherApplications() {
  const [page, setPage] = useState(1);
  const [show, setShow] = useState<Show>("all");
  const applications = useQuery({
    // "In progress" is the server's own `stage=open` filter, so it pages
    // correctly; the plain key is unchanged for everything else that reads it.
    queryKey: ["teacher", "applications", show === "open" ? { page, stage: "open" } : { page }],
    queryFn: () => ApiController.getMyApplications(show === "open" ? { page, stage: "open" } : { page }),
  });

  return (
    <>
      <PageHeader
        title="My applications"
        sub="Every post you have applied for, and exactly where it stands."
        actions={
          <Segmented<Show>
            label="Show"
            value={show}
            onChange={(value) => { setShow(value); setPage(1); }}
            options={[
              { value: "all", label: "All" },
              { value: "open", label: "In progress" },
            ]}
          />
        }
      />

      <QueryState
        isLoading={applications.isLoading}
        error={applications.error}
        isEmpty={(applications.data?.results ?? []).length === 0}
        emptyTitle={show === "open" ? "Nothing in progress" : "You have not applied for anything yet"}
        emptyHint={
          show === "open"
            ? "Every application you have made has reached an outcome. The All tab has them."
            : "Vacancies you qualify for are on the Vacancies tab. Applying takes one tap — your CV and certificates go with it."
        }
        action={<Link href="/teacher/vacancies" className="btn btn-accent">See matching vacancies</Link>}
      >
        <div className="grid gap-4">
          {(applications.data?.results ?? []).map((row) => (
            <ApplicationCard key={row.id} row={row} />
          ))}
          <Pager page={page} count={applications.data?.count ?? 0} onChange={setPage} />
        </div>
      </QueryState>
    </>
  );
}

function ApplicationCard({ row }: { row: MyApplication }) {
  const closed = CLOSED_STAGES.includes(row.stage);
  const [asking, setAsking] = useState(false);

  const withdraw = useMutation({
    mutationFn: () => ApiController.withdrawApplication(row.id, "Withdrawn by the teacher"),
    onSuccess: () => {
      setAsking(false);
      toast.success("Withdrawn.");
      queryClient.invalidateQueries({ queryKey: ["teacher", "applications"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const demo = row.demo_class && row.demo_class.status === "scheduled" ? row.demo_class : null;

  return (
    <section className="card grid gap-[18px] p-5 sm:p-[22px]">
      <div className="flex flex-wrap items-start gap-3.5">
        <Avatar name={row.vacancy.institution} initials={row.vacancy.initials} square />
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="font-display text-xl font-semibold leading-tight text-ink-1">{row.vacancy.title}</h2>
          <p className="mt-0.5 text-sm text-ink-3">
            {row.vacancy.institution} · {row.vacancy.city} · applied{" "}
            {new Date(row.applied_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </p>
        </div>
        <StageBadge stage={row.stage} label={row.stage_label} />
      </div>

      {!closed ? <Track stage={row.stage} label={row.stage_label} /> : null}

      {demo ? (
        <div className="banner banner-accent items-center">
          <DateTile date={demo.scheduled_at} hot />
          <div className="min-w-0 flex-1 basis-52">
            <p className="text-[15px] font-bold text-ink-1">
              Demo class · {format(new Date(demo.scheduled_at), "EEE, d MMM · h:mm aaa")}
            </p>
            <p className="mt-0.5 text-sm text-ink-2">
              {[demo.topic, demo.grade, `${demo.duration_minutes} minutes`, demo.mode_label].filter(Boolean).join(" · ")}
            </p>
            {demo.venue || demo.panel ? (
              <p className="mt-0.5 text-[13px] text-ink-3">
                {[demo.venue, demo.panel ? `watched by ${demo.panel}` : ""].filter(Boolean).join(" · ")}
              </p>
            ) : null}
            {demo.meeting_link ? (
              <a
                href={demo.meeting_link}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-block text-sm font-bold text-accent hover:underline"
              >
                Join the online demo →
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      {row.offer ? (
        <Banner
          tone="ok"
          icon={SparklesIcon}
          title={
            <>
              You have an offer
              {row.offer.salary_lpa ? <> — <span className="tabular-nums">₹{row.offer.salary_lpa} LPA</span></> : null}
              {row.offer.joining_date
                ? ` · joining ${new Date(row.offer.joining_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
                : ""}
            </>
          }
        >
          {row.offer.terms ? <p>{row.offer.terms}</p> : null}
          {!row.offer.salary_lpa ? <p>Details with the office.</p> : null}
        </Banner>
      ) : null}

      {row.outcome_note ? (
        // Neutral, not red: the outcome is news, and the note is what helps.
        <div className="banner">
          <span aria-hidden className="banner-icon">
            <InformationCircleIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 basis-60">
            <p className="text-[15px] font-bold text-ink-1">{row.stage_label}</p>
            <p className="mt-1 text-sm text-ink-2">{row.outcome_note}</p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-line pt-3.5">
        <Link href={`/teacher/vacancies/${row.vacancy.id}`} className="text-[15px] font-bold text-accent hover:underline">
          View the vacancy
        </Link>
        {!closed ? (
          <button
            type="button"
            onClick={() => setAsking(true)}
            disabled={withdraw.isPending}
            className="btn btn-ghost btn-sm"
          >
            {withdraw.isPending ? "Withdrawing…" : "Withdraw"}
          </button>
        ) : null}
      </div>

      {asking ? (
        <ConfirmDialog
          title="Withdraw this application?"
          body={
            <>
              {row.vacancy.institution} will no longer see you for <b className="font-bold text-ink-1">{row.vacancy.title}</b>.
              You cannot apply to the same post again.
            </>
          }
          confirmLabel={withdraw.isPending ? "Withdrawing…" : "Withdraw it"}
          busy={withdraw.isPending}
          onConfirm={() => withdraw.mutate()}
          onCancel={() => setAsking(false)}
        />
      ) : null}
    </section>
  );
}
