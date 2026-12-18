"use client";

import { PaperAirplaneIcon, UsersIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import Banner from "@/components/common/Banner";
import EmptyState from "@/components/common/EmptyState";
import Field from "@/components/common/Field";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import BrandMark from "@/layout/BrandMark";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";

import { dayMonthTime } from "../_components/office";

/**
 * "A push notification sender for new posts and walk-in days."
 *
 * Two steps on purpose. This button reaches every teacher the firm has, so the
 * preview — which answers with the headcount and sends nothing — comes first, and an
 * accidental double-click costs a draft rather than four hundred notifications.
 */
const AUDIENCES = [
  { value: "all", label: "Every teacher" },
  { value: "post", label: "One post type" },
  { value: "subject", label: "One subject" },
  { value: "city", label: "One city" },
  { value: "schools", label: "Every institution" },
];

export default function PanelNotifications() {
  const [form, setForm] = useState({ title: "", body: "", audience: "all", post: "", subject: "", city: "" });
  const [recipients, setRecipients] = useState<number | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);

  const campaigns = useQuery({
    queryKey: ["panel", "campaigns"],
    queryFn: () => ApiController.panelCampaigns(),
  });
  const brand = useQuery({
    queryKey: ["panel", "site", "settings"],
    queryFn: ApiController.panelSiteSettings,
    staleTime: 5 * 60 * 1000,
  });
  const facets = useQuery({
    queryKey: ["public", "facets"],
    queryFn: ApiController.getVacancyFacets,
    staleTime: 10 * 60 * 1000,
  });

  const filters = () => {
    if (form.audience === "post") return { post: form.post };
    if (form.audience === "subject") return { subject: form.subject };
    if (form.audience === "city") return { city: form.city };
    return {};
  };

  const saveDraft = useMutation({
    mutationFn: () =>
      ApiController.panelCreateCampaign(
        { title: form.title, body: form.body, audience: form.audience, filters: filters() },
        false,
      ),
    onSuccess: (campaign) => {
      setDraftId(campaign.id);
      queryClient.invalidateQueries({ queryKey: ["panel", "campaigns"] });
      toast.success("Draft saved. Check who it will reach, then send it.");
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not save."),
  });

  const preview = useMutation({
    mutationFn: async () => {
      // Needs a saved row, because the audience is resolved server-side from the
      // campaign's own filter — the same resolution the real send will do.
      const id = draftId ?? (await saveDraft.mutateAsync()).id;
      setDraftId(id);
      return ApiController.panelSendCampaign(id, true);
    },
    onSuccess: (answer) => {
      const data = answer.data as { recipients?: number };
      setRecipients(data?.recipients ?? 0);
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const send = useMutation({
    mutationFn: async () => {
      const id = draftId ?? (await saveDraft.mutateAsync()).id;
      return ApiController.panelSendCampaign(id, false);
    },
    onSuccess: (answer) => {
      toast.success(answer.message || "Sent.");
      setForm({ title: "", body: "", audience: "all", post: "", subject: "", city: "" });
      setRecipients(null);
      setDraftId(null);
      queryClient.invalidateQueries({ queryKey: ["panel", "campaigns"] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not send."),
  });

  const ready = Boolean(form.title.trim());
  const busy = saveDraft.isPending || preview.isPending || send.isPending;

  // Editing after a preview invalidates the count — showing the old number beside
  // changed filters is the one way this screen could mislead.
  const change = (patch: Partial<typeof form>) => {
    setForm({ ...form, ...patch });
    setRecipients(null);
    setDraftId(null);
  };

  const rows = campaigns.data?.results ?? [];

  return (
    <>
      <PageHeader
        title="Push notifications"
        sub="New vacancies notify matching teachers automatically when they are published — this is for everything else."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="card overflow-hidden">
          <div className="flex flex-col gap-5 p-5 sm:p-7">
            <div>
              <h2 className="font-display text-[1.25rem] font-semibold text-ink-1">Send a notification</h2>
              <p className="mt-1 text-[13.5px] text-ink-3">
                Goes to the app. Check who it will reach before you send it — the count is
                worked out the same way the send is.
              </p>
            </div>

            <Field label="Title" hint="Short. It is what shows on the lock screen.">
              <input
                value={form.title}
                onChange={(event) => change({ title: event.target.value })}
                maxLength={160}
                className="field"
              />
            </Field>

            <Field label="Message">
              <textarea
                value={form.body}
                onChange={(event) => change({ body: event.target.value })}
                rows={3}
                className="field resize-y"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Who gets it">
                <select
                  value={form.audience}
                  onChange={(event) => change({ audience: event.target.value })}
                  className="field"
                >
                  {AUDIENCES.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </Field>

              {form.audience === "post" ? (
                <Field label="Which post">
                  <select value={form.post} onChange={(event) => change({ post: event.target.value })} className="field">
                    <option value="">Choose</option>
                    {(facets.data?.taxonomy.posts ?? []).map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </Field>
              ) : null}
              {form.audience === "subject" ? (
                <Field label="Which subject">
                  <input
                    value={form.subject}
                    onChange={(event) => change({ subject: event.target.value })}
                    placeholder="Physics"
                    className="field"
                  />
                </Field>
              ) : null}
              {form.audience === "city" ? (
                <Field label="Which city">
                  <select value={form.city} onChange={(event) => change({ city: event.target.value })} className="field">
                    <option value="">Choose</option>
                    {(facets.data?.city ?? []).map((entry) => (
                      <option key={entry.value} value={entry.value}>{entry.value}</option>
                    ))}
                  </select>
                </Field>
              ) : null}
            </div>

            <div aria-live="polite">
              {recipients === null ? (
                <p className="text-[13px] text-ink-3">Check who it will reach before Send becomes available.</p>
              ) : recipients === 0 ? (
                <Banner tone="warn" icon={UsersIcon} title="Nobody matches that — nothing would be sent.">
                  Widen who gets it, then check again.
                </Banner>
              ) : (
                <Banner
                  tone="accent"
                  icon={UsersIcon}
                  title={`This will go to ${recipients} ${recipients === 1 ? "person" : "people"}.`}
                >
                  Worked out the same way the send is.
                </Banner>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-5 py-4 sm:px-7">
            <button
              type="button"
              onClick={() => saveDraft.mutate()}
              disabled={!ready || busy}
              className="btn btn-ghost mr-auto"
            >
              Save as a draft
            </button>
            <button
              type="button"
              onClick={() => preview.mutate()}
              disabled={!ready || busy}
              className="btn btn-outline"
            >
              <UsersIcon aria-hidden className="h-4 w-4" />
              {preview.isPending ? "Checking…" : "Who will get it?"}
            </button>
            <button
              type="button"
              onClick={() => send.mutate()}
              disabled={!ready || busy || recipients === null || recipients === 0}
              title={recipients === null ? "Check who it will reach first" : undefined}
              className="btn btn-accent"
            >
              <PaperAirplaneIcon aria-hidden className="h-4 w-4" />
              {send.isPending ? "Sending…" : "Send it"}
            </button>
          </div>
        </section>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-24">
          <div className="flex flex-col gap-3">
            <h2 className="font-sans section-label">On a phone</h2>
            <LockScreen title={form.title} body={form.body} brand={brand.data?.brand_name || "Jeewan Sir"} />
          </div>

          <section className="card overflow-hidden">
            <h2 className="px-5 pt-5 pb-2 font-display text-[1.15rem] font-semibold text-ink-1">What has been sent</h2>
            <QueryState
              isLoading={campaigns.isLoading}
              error={campaigns.error}
              loadingLabel="Loading"
            >
              {rows.length ? (
                <ul>
                  {rows.map((campaign) => (
                    <li key={campaign.id} className="border-t border-line-2 px-5 py-3.5 first:border-t-0">
                      <p className="font-bold text-ink-1">{campaign.title}</p>
                      <div className="my-1.5 flex flex-wrap gap-1.5">
                        <span className="chip">{campaign.audience_label}</span>
                        <span className={cn("chip chip-dot", campaign.status === "sent" ? "chip-ok" : "chip-warn")}>
                          {campaign.status_label}
                        </span>
                      </div>
                      <p className="text-[12.5px] text-ink-3 tabular-nums">
                        {campaign.status === "sent"
                          ? `${campaign.recipients.toLocaleString("en-IN")} people · ${campaign.delivered.toLocaleString("en-IN")} delivered${
                              campaign.failed ? `, ${campaign.failed} failed` : ""
                            }`
                          : "Not sent"}
                        {campaign.sent_by_name ? ` · ${campaign.sent_by_name}` : ""}
                        {campaign.sent_at ? ` · ${dayMonthTime(campaign.sent_at)}` : ""}
                      </p>
                      {campaign.error ? <p className="mt-1 text-[12.5px] text-bad">{campaign.error}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  bare
                  icon={PaperAirplaneIcon}
                  title="Nothing sent yet"
                  hint="New vacancies notify matching teachers automatically when they are published — this is for everything else."
                />
              )}
            </QueryState>
          </section>
        </aside>
      </div>
    </>
  );
}

/** The notification as it lands on a lock screen — the title is all most
 *  people read, which is why the Title field says to keep it short. */
function LockScreen({ title, body, brand }: { title: string; body: string; brand: string }) {
  const time = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).replace(/\s?[ap]m$/i, "");
  return (
    <div
      aria-hidden
      className="relative isolate overflow-hidden rounded-[26px] bg-deep p-4 pt-10 pb-16"
    >
      <span className="absolute -top-24 -right-16 -z-10 h-64 w-64 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent)_45%,transparent),transparent_65%)]" />
      <p className="text-center font-display text-[2.6rem] leading-none font-medium text-white/90 tabular-nums">{time}</p>
      <p className="mt-1 mb-6 text-center text-[12px] font-semibold text-white/60">Notifications</p>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 rounded-2xl bg-surface/90 p-3 text-ink-1 shadow-[var(--shadow-card)] backdrop-blur">
        <BrandMark size="sm" brand={brand} />
        <div className="min-w-0">
          <p className="flex items-baseline justify-between gap-2 text-[12.5px] font-bold text-ink-2">
            <span className="truncate">{brand}</span>
            <span className="shrink-0 text-[11.5px] font-medium text-ink-3">now</span>
          </p>
          <p className={cn("mt-0.5 text-[13.5px] font-bold break-words", title ? "text-ink-1" : "text-ink-3")}>
            {title || "Your title"}
          </p>
          <p className={cn("line-clamp-3 text-[12.5px] break-words", body ? "text-ink-2" : "text-ink-3")}>
            {body || "Your message, as it will read."}
          </p>
        </div>
      </div>
    </div>
  );
}
