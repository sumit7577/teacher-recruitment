"use client";

import { UsersIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import Avatar from "@/components/common/Avatar";
import EmptyState from "@/components/common/EmptyState";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import { shortPost } from "@/components/connect/TeacherResultCard";
import ApplicantPanel, { type StageAction } from "@/components/workspace/ApplicantPanel";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import StageBadge from "@/components/workspace/StageBadge";
import ApiController from "@/networking";

import { DocsChip } from "../_components/bits";

/**
 * The school's applicants, with the panel opening over the list.
 *
 * A school may shortlist, reject, book the demo and make an offer. It may NOT mark
 * someone as joined — that is the placement the firm invoices for, and a school that
 * could mark it itself could also quietly not mark it. The backend refuses either
 * way; this simply does not offer the button.
 */
const STAGES: StageAction[] = [
  { stage: "screening", label: "Checking documents" },
  { stage: "shortlisted", label: "Shortlist", variant: "accent" },
  { stage: "interview", label: "Interview" },
  { stage: "rejected", label: "Not selected", variant: "ghost" },
];

type Tab = "all" | "applied" | "open" | "shortlisted" | "joined";

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "applied", label: "New" },
  { value: "open", label: "In progress" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "joined", label: "Placed" },
];

export default function SchoolApplicants() {
  const router = useRouter();
  const search = useSearchParams();
  const params = useMemo(() => new URLSearchParams(search?.toString() ?? ""), [search]);
  const [stage, setStage] = useState(params.get("stage") ?? "");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(params.get("open"));

  const vacancy = params.get("vacancy") ?? "";

  const applicants = useQuery({
    queryKey: ["school", "applicants", { stage, page, vacancy }],
    queryFn: () =>
      ApiController.getApplicants({ ...(stage ? { stage } : {}), ...(vacancy ? { vacancy } : {}), page }),
  });

  const detail = useQuery({
    queryKey: ["school", "applicant", openId],
    queryFn: () => ApiController.getApplicant(openId as string),
    enabled: Boolean(openId),
  });

  const rows = applicants.data?.results ?? [];
  const tab = (TABS.some((t) => t.value === stage) ? stage || "all" : "all") as Tab;
  const filteredTitle = vacancy ? rows.find((row) => row.vacancy_id === vacancy)?.vacancy_title : undefined;

  return (
    <>
      <PageHeader
        title="Applicants"
        sub="Click a teacher to read their profile and move them along. A document only shows as done once our office has checked it."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Segmented<Tab>
          label="Stage"
          options={TABS}
          value={tab}
          onChange={(value) => { setStage(value === "all" ? "" : value); setPage(1); }}
        />
        {vacancy ? (
          <span className="chip chip-accent py-1 pr-1 pl-3 text-[13px]">
            <span className="chip-text">For {filteredTitle ?? "one vacancy"}</span>
            <button
              type="button"
              onClick={() => router.replace("/school/applicants")}
              aria-label="Show all vacancies"
              title="Show all"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full hover:bg-accent-200"
            >
              <XMarkIcon aria-hidden className="h-3.5 w-3.5" />
            </button>
          </span>
        ) : null}
      </div>

      <QueryState isLoading={applicants.isLoading} error={applicants.error}>
        {rows.length ? (
          <div className="grid gap-4">
            <div className="card overflow-hidden">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>For</th>
                    <th>Documents</th>
                    <th>Stage</th>
                    <th>Applied</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="row-click" onClick={() => setOpenId(row.id)}>
                      <td>
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={row.teacher.name} />
                          <div className="min-w-0">
                            {/* The button is the keyboard path into the panel;
                                the whole row is the mouse one. */}
                            <button
                              type="button"
                              onClick={(event) => { event.stopPropagation(); setOpenId(row.id); }}
                              className="block max-w-full truncate text-left font-bold text-ink-1 hover:underline"
                            >
                              {row.teacher.name}
                            </button>
                            <p className="truncate text-[13px] text-ink-3">
                              {[shortPost(row.teacher.post_label), row.teacher.subjects.join(", "), row.teacher.experience_label]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label="For" className="font-semibold text-ink-1">{row.vacancy_title}</td>
                      <td data-label="Documents"><DocsChip pending={row.documents_pending} short /></td>
                      <td data-label="Stage"><StageBadge stage={row.stage} label={row.stage_label} /></td>
                      <td data-label="Applied" className="whitespace-nowrap text-ink-3 tabular-nums">
                        {new Date(row.applied_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} count={applicants.data?.count ?? 0} onChange={setPage} />
          </div>
        ) : (
          <EmptyState
            icon={UsersIcon}
            title="No applicants yet"
            hint="Teachers see your live posts the moment they are published, and matching ones get a notification."
          />
        )}
      </QueryState>

      {openId && detail.data ? (
        <ApplicantPanel
            applicant={detail.data}
            stages={STAGES}
            onClose={() => setOpenId(null)}
            onStage={(stageValue, note) => ApiController.setApplicantStage(openId, stageValue, note)}
            onDemo={(body) => ApiController.bookDemoClass(openId, body)}
            onOffer={(body) => ApiController.makeOffer(openId, body)}
            extra={
              <p className="rounded-xl bg-surface-2 p-3.5 text-xs text-ink-3">
                Placements are confirmed by the office. Make the offer here and we will
                record the joining.
              </p>
            }
        />
      ) : null}
    </>
  );
}
