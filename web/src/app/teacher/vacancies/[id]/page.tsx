"use client";

import {
  ArrowLeftIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  PresentationChartBarIcon,
} from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { differenceInCalendarDays } from "date-fns";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import Banner from "@/components/common/Banner";
import Field from "@/components/common/Field";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import type { VacancyDetail } from "@/networking/types";
import { queryClient } from "@/queryClient";

import { stageLabel } from "../../_components/labels";
import Panel from "../../_components/Panel";
import Track from "../../_components/Track";

/**
 * One vacancy, with the Apply button.
 *
 * The teacher endpoint rather than the public one, because it answers `has_applied`
 * — without it the page shows an Apply button that fails on the unique constraint,
 * and a 409 reads as a bug rather than as "you already did this".
 */
export default function TeacherVacancyPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const router = useRouter();
  const [note, setNote] = useState("");

  const vacancy = useQuery({
    queryKey: ["teacher", "vacancy", id],
    queryFn: () => ApiController.getTeacherVacancy(id),
    enabled: Boolean(id),
  });
  // What goes with an application — the same copy the profile's documents tab
  // reads, so an upload there shows here without a reload.
  const documents = useQuery({
    queryKey: ["teacher", "documents"],
    queryFn: ApiController.getTeacherDocuments,
    enabled: vacancy.data ? !vacancy.data.has_applied : false,
  });

  const apply = useMutation({
    mutationFn: () => ApiController.apply(id, note),
    onSuccess: () => {
      toast.success("Applied. You will see the stage change here and in your applications.");
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
      router.push("/teacher/applications");
    },
    onError: (error: unknown) => {
      // `cv_missing` is the one error with an action attached, so it gets a link
      // rather than a toast that tells them off and leaves them where they are.
      if (error instanceof ClientError && error.code === "cv_missing") {
        toast.error(error.message);
        router.push("/teacher/profile?focus=documents");
        return;
      }
      toast.error(error instanceof Error ? error.message : "That did not go through.");
    },
  });

  const held = documents.data?.documents ?? [];

  return (
    <QueryState isLoading={vacancy.isLoading} error={vacancy.error} loadingLabel="Loading the vacancy">
      {vacancy.data ? (
        <>
          <Link
            href="/teacher/vacancies"
            className="-mb-2 inline-flex w-fit items-center gap-1.5 pt-1.5 text-sm font-bold text-accent hover:underline"
          >
            <ArrowLeftIcon aria-hidden className="h-4 w-4" />
            Back to vacancies
          </Link>

          {/* Three cells, so a phone reads the header, then the Apply card,
              then the detail — and a wide screen keeps Apply in a sticky
              column beside both. */}
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="min-w-0 xl:col-start-1 xl:row-start-1">
              <Header vacancy={vacancy.data} />
            </div>

            <div className="grid min-w-0 gap-4 xl:col-start-1 xl:row-start-2">
              {vacancy.data.description ? (
                <Panel title="About the post">
                  <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{vacancy.data.description}</p>
                </Panel>
              ) : null}

              {vacancy.data.duties?.length || vacancy.data.requirements?.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {vacancy.data.duties?.length ? <Bullets title="What you will teach" items={vacancy.data.duties} /> : null}
                  {vacancy.data.requirements?.length ? (
                    <Bullets title="What they are looking for" items={vacancy.data.requirements} />
                  ) : null}
                </div>
              ) : null}

              {vacancy.data.demo_class ? (
                <Banner tone="accent" title="How the selection works" icon={PresentationChartBarIcon}>
                  <p className="text-[14.5px] leading-relaxed">{vacancy.data.demo_class}</p>
                </Banner>
              ) : null}
            </div>

            <aside className="row-start-2 grid min-w-0 gap-4 xl:sticky xl:top-[88px] xl:col-start-2 xl:row-span-2 xl:row-start-1">
              {vacancy.data.has_applied ? (
                <section className="card grid gap-5 p-5 sm:p-[22px]">
                  <Banner tone="ok" title="You have applied for this post">
                    {/* The vacancy carries the bare stage code; the words come
                        from the same list the server labels with. */}
                    Stage: {stageLabel(vacancy.data.application?.stage ?? "applied")}
                  </Banner>
                  {vacancy.data.application ? (
                    <Track
                      stage={vacancy.data.application.stage}
                      label={stageLabel(vacancy.data.application.stage)}
                    />
                  ) : null}
                  <Link href="/teacher/applications" className="btn btn-outline w-full">
                    See my applications
                  </Link>
                </section>
              ) : (
                <section className="card grid gap-4 p-5 sm:p-[22px]">
                  <h2 className="font-display text-[22px] font-semibold leading-tight text-ink-1">Apply for this post</h2>
                  <Field label="Anything you want the school to know (optional)">
                    <textarea
                      id="note"
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      rows={3}
                      placeholder="Available from April. Board results for XII since 2022."
                      className="field resize-y"
                    />
                  </Field>

                  {documents.data ? (
                    <div className="grid gap-2">
                      {held.length ? (
                        held.slice(0, 5).map((document) => (
                          <p key={document.id} className="flex items-center gap-2 text-[13.5px] font-semibold text-ink-1">
                            {document.status === "verified" ? (
                              <CheckIcon aria-hidden className="h-4 w-4 shrink-0 text-ok" />
                            ) : document.status === "rejected" ? (
                              <ExclamationTriangleIcon aria-hidden className="h-4 w-4 shrink-0 text-bad" />
                            ) : (
                              <ClockIcon aria-hidden className="h-4 w-4 shrink-0 text-warn" />
                            )}
                            <span className="min-w-0 truncate">{document.kind_label}</span>
                            <span className="sr-only">— {document.status_label}</span>
                          </p>
                        ))
                      ) : (
                        <p className="flex items-start gap-2 text-[13.5px] text-ink-2">
                          <ExclamationTriangleIcon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
                          Nothing uploaded yet — a CV goes with every application.
                        </p>
                      )}
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => apply.mutate()}
                    disabled={apply.isPending}
                    className="btn btn-accent btn-lg w-full px-4 text-[0.94rem] whitespace-normal"
                  >
                    {apply.isPending ? "Applying…" : "Apply — your CV and certificates go with it"}
                  </button>
                </section>
              )}
            </aside>
          </div>
        </>
      ) : null}
    </QueryState>
  );
}

function posted(published: string | null): string | null {
  if (!published) return null;
  const days = differenceInCalendarDays(new Date(), new Date(published));
  if (days <= 0) return "posted today";
  if (days === 1) return "posted yesterday";
  return `posted ${days} days ago`;
}

/** Who is hiring, the post, and the facts that rule someone in or out —
 *  the qualification first, highlighted, because it is the first thing that
 *  disqualifies someone. */
function Header({ vacancy }: { vacancy: VacancyDetail }) {
  const where = [vacancy.city, vacancy.board_label, posted(vacancy.published_at)].filter(Boolean).join(" · ");
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center gap-3.5">
        {vacancy.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={vacancy.logo} alt="" className="h-14 w-14 shrink-0 rounded-xl border border-line object-contain" />
        ) : (
          <Avatar name={vacancy.institution} initials={vacancy.initials} size="lg" square />
        )}
        <div className="min-w-0">
          <p className="font-bold text-ink-1">{vacancy.institution}</p>
          {where ? <p className="text-sm text-ink-3">{where}</p> : null}
        </div>
      </div>

      <h1 className="mt-[18px] font-display text-[clamp(1.8rem,1.5rem+1vw,2.4rem)] font-semibold leading-[1.08] text-ink-1">
        {vacancy.title}
      </h1>

      <div className="mt-3 flex flex-wrap gap-2">
        {vacancy.is_urgent ? <span className="chip chip-dot chip-bad">Urgent</span> : null}
        {vacancy.is_new ? <span className="chip chip-dot chip-ok">New</span> : null}
        {vacancy.post_label ? <span className="chip">{vacancy.post_label}</span> : null}
        {vacancy.subject ? <span className="chip">{vacancy.subject}</span> : null}
      </div>

      <dl className="kv mt-5">
        <div className="kv-full kv-hl">
          <dt>Qualification required</dt>
          <dd className="font-display text-[1.05rem] font-semibold">{vacancy.qualification || "—"}</dd>
        </div>
        <div>
          <dt>Salary</dt>
          <dd className="tabular-nums">{vacancy.salary}</dd>
          {vacancy.salary_note ? <p className="mt-1 text-xs text-ink-3">{vacancy.salary_note}</p> : null}
        </div>
        <div>
          <dt>Experience</dt>
          <dd>{vacancy.experience_label || "—"}</dd>
        </div>
        <div>
          <dt>Classes</dt>
          <dd>{vacancy.grades || "—"}</dd>
        </div>
        <div>
          <dt>Openings</dt>
          <dd className="tabular-nums">{vacancy.openings}</dd>
        </div>
      </dl>
    </section>
  );
}

function Bullets({ title, items }: { title: string; items: string[] }) {
  return (
    <Panel title={title}>
      <ul className="grid gap-2.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-ink-2">
            <CheckCircleIcon aria-hidden className="mt-0.5 h-[18px] w-[18px] shrink-0 text-ok" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
