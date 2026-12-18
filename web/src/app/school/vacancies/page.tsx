"use client";

import { BriefcaseIcon, EyeIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { toast } from "react-toastify";

import EmptyState from "@/components/common/EmptyState";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import { shortPost } from "@/components/connect/TeacherResultCard";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";
import type { VacancyPanel } from "@/networking/types";

type Tab = "all" | "open" | "draft" | "filled" | "closed";

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Live" },
  { value: "draft", label: "Drafts" },
  { value: "filled", label: "Filled" },
  { value: "closed", label: "Closed" },
];

const EMPTY_HINT = "A post goes on the board and into the app, and matching teachers get a notification.";

export default function SchoolVacancies() {
  const [tab, setTab] = useState<Tab>("all");
  const [page, setPage] = useState(1);
  const status = tab === "all" ? "" : tab;

  const vacancies = useQuery({
    queryKey: ["school", "vacancies", { status, page }],
    queryFn: () => ApiController.getSchoolVacancies({ ...(status ? { status } : {}), page }),
  });

  const rows = vacancies.data?.results ?? [];

  return (
    <>
      <PageHeader
        title="Our vacancies"
        sub={EMPTY_HINT}
        actions={
          <Link href="/school/vacancies/new" className="btn btn-accent">
            <PlusIcon aria-hidden className="h-4 w-4" />
            Post a vacancy
          </Link>
        }
      />

      <Segmented<Tab>
        label="Status"
        options={TABS}
        value={tab}
        onChange={(value) => { setTab(value); setPage(1); }}
        className="self-start"
      />

      <QueryState isLoading={vacancies.isLoading} error={vacancies.error}>
        {rows.length ? (
          <div className="grid gap-4">
            {rows.map((vacancy) => (
              <VacancyRow key={vacancy.id} vacancy={vacancy} />
            ))}
            <Pager page={page} count={vacancies.data?.count ?? 0} onChange={setPage} />
          </div>
        ) : (
          <EmptyState
            icon={BriefcaseIcon}
            title={status ? "Nothing here" : "You have not posted a vacancy yet"}
            hint={EMPTY_HINT}
          >
            <Link href="/school/vacancies/new" className="btn btn-accent">Post a vacancy</Link>
          </EmptyState>
        )}
      </QueryState>
    </>
  );
}

function VacancyRow({ vacancy }: { vacancy: VacancyPanel }) {
  const act = useMutation({
    mutationFn: (action: "publish" | "close" | "fill" | "unpublish") =>
      ApiController.schoolVacancyAction(vacancy.id, action),
    onSuccess: (answer) => {
      toast.success(answer.message || "Done.");
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const live = Boolean(vacancy.published_at) && ["live", "shortlisting"].includes(vacancy.status);
  const fresh = vacancy.new_applications ?? 0;

  return (
    <section className="card grid gap-3.5 p-5">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-40">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[21px] font-semibold leading-tight text-ink-1">{vacancy.title}</h2>
            <span
              className={cn(
                "chip chip-dot",
                live ? "chip-ok" : vacancy.status === "draft" || vacancy.status === "pending_review" ? "chip-warn" : undefined,
              )}
            >
              {live ? "Live" : vacancy.status_label}
            </span>
            {vacancy.is_urgent ? <span className="chip chip-bad">Urgent</span> : null}
          </div>
          <p className="mt-1 text-sm text-ink-3">
            {[shortPost(vacancy.post_label), vacancy.city, vacancy.qualification].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1.5 font-bold text-ink-1 tabular-nums">{vacancy.salary}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-[38px] font-semibold leading-none text-ink-1 tabular-nums">
            {vacancy.applications_count}
          </p>
          <p className="text-xs font-semibold text-ink-3">
            {vacancy.applications_count === 1 ? "applicant" : "applicants"}
          </p>
          {fresh ? <span className="chip chip-accent mt-1.5 tabular-nums">{fresh} new</span> : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-3.5">
        <Link href={`/school/applicants?vacancy=${vacancy.id}`} className="btn btn-deep btn-sm">
          See applicants
        </Link>
        {live ? (
          <>
            <button
              type="button"
              onClick={() => act.mutate("unpublish")}
              disabled={act.isPending}
              className="btn btn-outline btn-sm"
            >
              Take off the board
            </button>
            <button
              type="button"
              onClick={() => act.mutate("fill")}
              disabled={act.isPending}
              className="btn btn-outline btn-sm"
            >
              Mark as filled
            </button>
          </>
        ) : vacancy.status !== "closed" && vacancy.status !== "filled" ? (
          <button
            type="button"
            onClick={() => act.mutate("publish")}
            disabled={act.isPending}
            className="btn btn-accent btn-sm"
          >
            {act.isPending ? "Publishing…" : "Publish"}
          </button>
        ) : null}
        <span className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-3 tabular-nums">
          <EyeIcon aria-hidden className="h-3.5 w-3.5" />
          {vacancy.view_count} {vacancy.view_count === 1 ? "view" : "views"}
        </span>
      </div>
    </section>
  );
}
