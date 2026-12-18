"use client";

import {
  ArrowTopRightOnSquareIcon,
  PencilSquareIcon,
  PhotoIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "react-toastify";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import EmptyState from "@/components/common/EmptyState";
import Field from "@/components/common/Field";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type {
  FaqResp,
  ProcessStepResp,
  ServiceResp,
  SiteSettings,
  SuccessStoryResp,
  TeamMemberResp,
  TestimonialResp,
} from "@/networking/types";

import { Switch, useOfficeCounts } from "../_components/office";

/**
 * "This is the part that decides whether the site is still alive in six months.
 * Everything on the website and in the app is edited here, by your staff, without
 * calling a developer."
 *
 * So every word on the five public pages is a row, and this is where they are
 * edited — including the two brand colours, which the website reads at render time.
 */
const TABS = [
  { value: "brand", label: "Brand & contact" },
  { value: "services", label: "Services" },
  { value: "process", label: "How it works" },
  { value: "team", label: "Team" },
  { value: "testimonials", label: "Testimonials" },
  { value: "faqs", label: "FAQs" },
  { value: "stories", label: "Success stories" },
] as const;

type Tab = (typeof TABS)[number]["value"];

export default function PanelSite() {
  const [tab, setTab] = useState<Tab>("brand");

  return (
    <>
      <PageHeader
        title="Website text"
        sub="Everything the public site says, changed here and live within five minutes."
        actions={
          <a href="/" target="_blank" rel="noopener noreferrer" className="btn btn-outline">
            <ArrowTopRightOnSquareIcon aria-hidden className="h-4 w-4" />
            Open the site
          </a>
        }
      />

      {/* Underline tabs: these switch between whole editors, not filters on
          one list, so they read as a page's sections rather than a pill. */}
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        <div role="group" aria-label="Section" className="flex min-w-max gap-1 border-b border-line">
          {TABS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              aria-pressed={tab === entry.value}
              onClick={() => setTab(entry.value)}
              className={cn(
                "-mb-px border-b-2 px-3 py-2.5 text-[14.5px] font-semibold whitespace-nowrap transition-colors",
                tab === entry.value
                  ? "border-accent text-ink-1"
                  : "border-transparent text-ink-3 hover:text-ink-1",
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "brand" ? <Brand /> : null}
      {tab === "services" ? <Services /> : null}
      {tab === "process" ? <Process /> : null}
      {tab === "team" ? <Team /> : null}
      {tab === "testimonials" ? <Testimonials /> : null}
      {tab === "faqs" ? <Faqs /> : null}
      {tab === "stories" ? <Stories /> : null}
    </>
  );
}

function fail(error: unknown) {
  if (error instanceof ClientError && error.errors) {
    toast.error(Object.values(error.errors)[0] ?? error.message);
    return;
  }
  toast.error(error instanceof Error ? error.message : "That did not save.");
}

/** The same rule BrandStyle applies before a colour reaches the page. */
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/* ── the brand, the contact details, and the numbers ──────────────────────── */

function Brand() {
  const settings = useQuery({
    queryKey: ["panel", "site", "settings"],
    queryFn: ApiController.panelSiteSettings,
  });
  const [form, setForm] = useState<Partial<SiteSettings> | null>(null);
  const [loaded, setLoaded] = useState(false);

  if (settings.data && !loaded) {
    setForm(settings.data);
    setLoaded(true);
  }

  const save = useMutation({
    mutationFn: () => ApiController.panelUpdateSiteSettings(form as Record<string, unknown>),
    onSuccess: () => {
      toast.success("Saved. The website picks it up within five minutes.");
      queryClient.invalidateQueries({ queryKey: ["panel", "site"] });
    },
    onError: fail,
  });

  const upload = useMutation({
    mutationFn: (args: { field: string; file: File }) => {
      const body = new FormData();
      body.set(args.field, args.file);
      return ApiController.panelUpdateSiteSettings(body);
    },
    onSuccess: (saved, args) => {
      toast.success("Uploaded.");
      // Only the uploaded image — the rest of the form may hold unsaved edits.
      setForm((current) => ({ ...(current ?? {}), [args.field]: saved[args.field as keyof SiteSettings] }));
      queryClient.invalidateQueries({ queryKey: ["panel", "site"] });
    },
    onError: fail,
  });

  const set = (patch: Partial<SiteSettings>) => setForm({ ...(form ?? {}), ...patch });

  return (
    <QueryState isLoading={settings.isLoading} error={settings.error} loadingLabel="Loading">
      {form ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="flex min-w-0 flex-col gap-5">
            <section className="card">
              <Section title="The brand" sub="Two colours carry the whole site. Change them here — no deploy.">
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
                  <Field label="Name">
                    <input
                      value={form.brand_name ?? ""}
                      onChange={(event) => set({ brand_name: event.target.value })}
                      className="field"
                    />
                  </Field>
                  <Field label="Established">
                    <input
                      value={String(form.established_year ?? "")}
                      onChange={(event) =>
                        set({ established_year: Number(event.target.value.replace(/\D/g, "")) || null })
                      }
                      inputMode="numeric"
                      className="field tabular-nums"
                    />
                  </Field>
                </div>

                <Field label="Tagline" hint="Under the name in the footer, and on Home when no heading is set.">
                  <input
                    value={form.tagline ?? ""}
                    onChange={(event) => set({ tagline: event.target.value })}
                    className="field"
                  />
                </Field>

                {/*
                  The two colours. These are written straight into the site's CSS custom
                  properties, so changing them here re-skins the whole website, the app's
                  web views and this panel — which is the "one block of settings, not a
                  rebuild" the proposal promises.
                */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColourField
                    label="Accent colour"
                    hint="Buttons, links, the salary on a vacancy."
                    value={form.accent_colour ?? ""}
                    fallback="#f0682b"
                    onChange={(accent_colour) => set({ accent_colour })}
                  />
                  <ColourField
                    label="Deep colour"
                    hint="The hero band and the footer."
                    value={form.deep_colour ?? ""}
                    fallback="#14283f"
                    onChange={(deep_colour) => set({ deep_colour })}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {([
                    ["logo", "Logo"],
                    ["logo_dark", "Logo for dark backgrounds"],
                    ["favicon", "Favicon"],
                    ["og_image", "Share image"],
                  ] as const).map(([field, label]) => (
                    <div
                      key={field}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border p-3",
                        form[field] ? "border-line bg-surface" : "border-dashed border-line bg-paper",
                      )}
                    >
                      {form[field] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={form[field] as string}
                          alt=""
                          className={cn(
                            "h-11 w-11 shrink-0 rounded-xl border border-line object-contain p-1",
                            field === "logo_dark" ? "bg-deep" : "bg-surface",
                          )}
                        />
                      ) : (
                        <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-3">
                          <PhotoIcon className="h-5 w-5" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-ink-1">{label}</span>
                        <span className="block text-xs text-ink-3">{form[field] ? "Set" : "Not set"}</span>
                      </span>
                      <label className="btn btn-outline btn-sm shrink-0 cursor-pointer focus-within:outline-2 focus-within:outline-accent">
                        {form[field] ? "Replace" : "Upload"}
                        <span className="sr-only"> {label.toLowerCase()}</span>
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,.svg"
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) upload.mutate({ field, file });
                            event.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </Section>

              <Section title="Contact details" sub="In the footer and on Contact.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Phone">
                    <input
                      value={form.phone ?? ""}
                      onChange={(event) => set({ phone: event.target.value })}
                      className="field tabular-nums"
                    />
                  </Field>
                  <Field label="WhatsApp">
                    <input
                      value={form.whatsapp ?? ""}
                      onChange={(event) => set({ whatsapp: event.target.value })}
                      className="field tabular-nums"
                    />
                  </Field>
                </div>
                <Field label="Email">
                  <input
                    value={form.email ?? ""}
                    onChange={(event) => set({ email: event.target.value })}
                    type="email"
                    className="field"
                  />
                </Field>
                <Field label="Office address">
                  <textarea
                    value={form.address ?? ""}
                    onChange={(event) => set({ address: event.target.value })}
                    rows={2}
                    className="field resize-y"
                  />
                </Field>
                <Field label="Office hours">
                  <input
                    value={form.office_hours ?? ""}
                    onChange={(event) => set({ office_hours: event.target.value })}
                    placeholder="Monday to Saturday, 10am – 6pm"
                    className="field"
                  />
                </Field>
              </Section>

              <Section title="About, and the numbers" sub="Shown on Home and About. Leave a label blank to drop it.">
                <Field label="Heading" hint="The big line on Home and at the top of About.">
                  <input
                    value={form.about_heading ?? ""}
                    onChange={(event) => set({ about_heading: event.target.value })}
                    className="field"
                  />
                </Field>
                <Field label="About the firm">
                  <textarea
                    value={form.about_body ?? ""}
                    onChange={(event) => set({ about_body: event.target.value })}
                    rows={5}
                    className="field resize-y"
                  />
                </Field>

                <Field label="The numbers" group>
                  <div className="flex flex-col gap-2">
                    {(form.stats ?? []).map((stat, index) => (
                      <div key={index} className="grid grid-cols-[minmax(0,1fr)_6.5rem_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_minmax(0,0.8fr)_auto]">
                        <input
                          value={stat.label}
                          onChange={(event) => {
                            const stats = [...(form.stats ?? [])];
                            stats[index] = { ...stat, label: event.target.value };
                            set({ stats });
                          }}
                          placeholder="Teachers placed"
                          aria-label={`Label ${index + 1}`}
                          className="field"
                        />
                        <input
                          value={stat.value}
                          onChange={(event) => {
                            const stats = [...(form.stats ?? [])];
                            stats[index] = { ...stat, value: event.target.value };
                            set({ stats });
                          }}
                          placeholder="1,200+"
                          aria-label={`Value ${index + 1}`}
                          className="field font-bold tabular-nums"
                        />
                        <input
                          value={stat.note ?? ""}
                          onChange={(event) => {
                            const stats = [...(form.stats ?? [])];
                            stats[index] = { ...stat, note: event.target.value };
                            set({ stats });
                          }}
                          placeholder="since 2016"
                          aria-label={`Note ${index + 1}`}
                          className="field col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto"
                        />
                        <button
                          type="button"
                          onClick={() => set({ stats: (form.stats ?? []).filter((_, i) => i !== index) })}
                          aria-label={`Remove ${stat.label || `number ${index + 1}`}`}
                          className="icon-btn col-start-3 row-start-1 sm:col-start-auto hover:text-bad"
                        >
                          <TrashIcon className="h-[18px] w-[18px]" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => set({ stats: [...(form.stats ?? []), { label: "", value: "", note: "" }] })}
                      className="btn btn-ghost btn-sm w-fit"
                    >
                      <PlusIcon aria-hidden className="h-4 w-4" />
                      Add a number
                    </button>
                  </div>
                </Field>
              </Section>

              <Section title="Google" sub="What a search result shows.">
                <Field label="Page title" hint="What Google shows as the headline.">
                  <input
                    value={form.seo_title ?? ""}
                    onChange={(event) => set({ seo_title: event.target.value })}
                    maxLength={200}
                    className="field"
                  />
                </Field>
                <Field label="Description" hint="The two lines under it. Around 155 characters.">
                  <textarea
                    value={form.seo_description ?? ""}
                    onChange={(event) => set({ seo_description: event.target.value })}
                    rows={2}
                    maxLength={320}
                    className="field resize-y"
                  />
                </Field>
                <SearchResult
                  title={form.seo_title || form.brand_name || ""}
                  description={form.seo_description || form.tagline || ""}
                />
                <Field
                  label="Search Console verification"
                  hint="The content of the google-site-verification meta tag."
                >
                  <input
                    value={form.google_verification ?? ""}
                    onChange={(event) => set({ google_verification: event.target.value })}
                    className="field"
                  />
                </Field>
              </Section>
            </section>

            <div className="savebar">
              <span className="text-[13px] text-ink-3">The website picks changes up within five minutes.</span>
              <button
                type="button"
                onClick={() => save.mutate()}
                disabled={save.isPending}
                className="btn btn-accent"
              >
                {save.isPending ? "Saving…" : "Save"}
              </button>
            </div>
          </div>

          <aside className="flex flex-col gap-3 lg:sticky lg:top-24">
            <h2 className="font-sans section-label">Live preview</h2>
            <SitePreview form={form} />
            <p className="text-[13px] leading-relaxed text-ink-3">
              Every tint on the site is mixed from these two colours, so a change here
              re-themes everything consistently. Nothing changes on the site until you save.
            </p>
          </aside>
        </div>
      ) : null}
    </QueryState>
  );
}

/** One titled block of a long form, divided from the next by a rule. */
function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-t border-line p-5 first:border-t-0 sm:p-7">
      <div>
        <h2 className="font-display text-[1.25rem] font-semibold text-ink-1">{title}</h2>
        {sub ? <p className="mt-1 text-[13.5px] text-ink-3">{sub}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** A colour as a swatch (the native picker) beside the hex it stores. The
 *  hex box keeps its own label, which the end-to-end suite types into. */
function ColourField({
  label, hint, value, fallback, onChange,
}: {
  label: string;
  hint: string;
  value: string;
  fallback: string;
  onChange: (value: string) => void;
}) {
  const valid = HEX.test(value);
  return (
    <Field label={label} hint={hint} group>
      <div
        className={cn(
          "flex items-center gap-3 rounded-[13px] border bg-surface p-1.5 pr-3 focus-within:border-accent",
          valid || !value ? "border-line" : "border-bad",
        )}
      >
        <input
          type="color"
          value={valid && value.length === 7 ? value.toLowerCase() : fallback}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-[10px] border-0 bg-transparent p-0 [&::-webkit-color-swatch]:rounded-[9px] [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`${label}, as a hex value`}
          aria-invalid={value && !valid ? true : undefined}
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent py-2 font-mono text-[0.95rem] font-semibold uppercase text-ink-1 outline-none"
        />
      </div>
    </Field>
  );
}

/**
 * The site's hero, in miniature, painted with the colours in the form rather
 * than the ones saved — so a change is visible before anyone presses Save.
 * The heading and line are the same fields the real hero reads.
 */
function SitePreview({ form }: { form: Partial<SiteSettings> }) {
  const counts = useOfficeCounts();
  const accent = HEX.test(form.accent_colour ?? "") ? (form.accent_colour as string) : "var(--accent)";
  const deep = HEX.test(form.deep_colour ?? "") ? (form.deep_colour as string) : "var(--deep)";
  const brand = form.brand_name || "Your name";
  const heading = form.about_heading || "Teachers for schools, colleges and universities";
  const words = heading.trim().split(/\s+/);
  const last = words.pop();
  const live = counts?.live_vacancies ?? 0;

  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[18px] border border-line shadow-[var(--shadow-card)]"
      style={{ "--pv-acc": accent, "--pv-deep": deep } as React.CSSProperties}
    >
      <div className="flex items-center gap-2 bg-surface px-3.5 py-2.5">
        <span className="relative grid h-6 w-6 place-items-center rounded-[7px] bg-[var(--pv-deep)] pr-px font-display text-[13px] leading-none font-semibold text-white italic">
          {brand.slice(0, 1)}
          <span className="absolute right-[4px] bottom-[4px] h-[3px] w-[3px] rounded-full bg-[var(--pv-acc)]" />
        </span>
        <span className="truncate text-[13px] font-bold text-ink-1">{brand}</span>
        <span className="ml-auto rounded-full bg-[var(--pv-acc)] px-2.5 py-1 text-[10.5px] font-bold text-white">
          Register
        </span>
      </div>
      <div className="relative isolate overflow-hidden bg-[var(--pv-deep)] px-4 pt-5 pb-6 text-white">
        <span className="absolute -top-16 -right-12 -z-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--pv-acc)_45%,transparent),transparent_65%)]" />
        {live > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--pv-acc)]" />
            {live} {live === 1 ? "vacancy" : "vacancies"} open now
          </span>
        ) : null}
        <p className="mt-2.5 font-display text-[1.3rem] leading-[1.15] font-semibold">
          {words.join(" ")} <em className="font-medium text-[var(--pv-acc)]">{last}</em>
        </p>
        {form.tagline ? <p className="mt-2 line-clamp-2 text-[11.5px] text-white/70">{form.tagline}</p> : null}
        <span className="mt-3.5 inline-flex items-center gap-1 rounded-full bg-[var(--pv-acc)] px-3 py-1.5 text-[11.5px] font-bold text-white">
          Find jobs →
        </span>
      </div>
      <div className="flex gap-1.5 bg-surface px-4 py-3">
        <span className="h-2 w-16 rounded-full bg-[color-mix(in_oklab,var(--pv-acc)_30%,var(--surface))]" />
        <span className="h-2 w-10 rounded-full bg-surface-3" />
        <span className="h-2 w-12 rounded-full bg-surface-3" />
      </div>
    </div>
  );
}

/** The result as Google lists it: address, headline, two lines. */
function SearchResult({ title, description }: { title: string; description: string }) {
  const host = typeof window === "undefined" ? "" : window.location.host;
  return (
    <div aria-hidden className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs text-ink-3">{host}</p>
      <p className="mt-0.5 line-clamp-1 text-lg leading-snug text-info">{title || "Page title"}</p>
      <p className="mt-0.5 line-clamp-2 text-[13.5px] text-ink-2">{description || "The description goes here."}</p>
    </div>
  );
}

/* ── the reorderable collections ──────────────────────────────────────────── */

/**
 * One editor for every table of short rows.
 *
 * They are the same shape — a list of short rows with an order, a published flag and
 * two or three text fields — so they share this rather than being written six
 * times. `fields` describes what differs, which keeps the difference in one place
 * where it can be compared. `api` is the four calls, because FAQs and stories
 * have their own endpoints rather than the shared content one.
 */
type FieldSpec = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "select" | "image" | "number";
  hint?: string;
  options?: { value: string; label: string }[];
};

type Row = { id: string; order: number; is_published: boolean };

type Api<T> = {
  list: () => Promise<T[]>;
  create: (body: Record<string, unknown> | FormData) => Promise<T>;
  update: (id: string, body: Record<string, unknown> | FormData) => Promise<T>;
  remove: (id: string) => Promise<void>;
};

type ContentCollection = "services" | "process" | "team" | "testimonials";

/** The shared content endpoint, as an `Api`. */
function contentApi<T>(collection: ContentCollection): Api<T> {
  return {
    list: () => ApiController.panelContent<T>(collection),
    create: (body) => ApiController.panelCreateContent<T>(collection, body),
    update: (id, body) => ApiController.panelUpdateContent<T>(collection, id, body),
    remove: (id) => ApiController.panelDeleteContent(collection, id),
  };
}

function Collection<T extends Row>({
  name, api, title, blurb, fields, titleOf, subOf, blank,
}: {
  name: string;
  api: Api<T>;
  title: string;
  blurb: string;
  fields: FieldSpec[];
  titleOf: (row: T) => string;
  subOf?: (row: T) => string;
  blank: Record<string, unknown>;
}) {
  const key = ["panel", "site", name];
  const rows = useQuery({ queryKey: key, queryFn: api.list });
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<T | null>(null);
  const stopRemoving = useCallback(() => setRemoving(null), []);

  const create = useMutation({
    mutationFn: (body: Record<string, unknown> | FormData) => api.create(body),
    onSuccess: () => {
      setAdding(false);
      toast.success("Added.");
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.remove(id),
    onSuccess: () => {
      setRemoving(null);
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: fail,
  });

  const list = rows.data ?? [];

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="font-display text-[1.25rem] font-semibold text-ink-1">{title}</h2>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-3">{blurb}</p>
        </div>
        <button
          type="button"
          onClick={() => setAdding((open) => !open)}
          aria-expanded={adding}
          className={adding ? "btn btn-ghost btn-sm" : "btn btn-accent btn-sm"}
        >
          {adding ? "Cancel" : (
            <>
              <PlusIcon aria-hidden className="h-4 w-4" />
              Add one
            </>
          )}
        </button>
      </div>

      {adding ? (
        <div className="border-t border-line px-5 py-4 sm:px-6">
          <RowEditor
            fields={fields}
            initial={{ ...blank, order: list.length ? Math.max(...list.map((row) => row.order)) + 1 : 0 }}
            saving={create.isPending}
            onSave={(body) => create.mutate(body)}
            onCancel={() => setAdding(false)}
          />
        </div>
      ) : null}

      <QueryState isLoading={rows.isLoading} error={rows.error}>
        {list.length ? (
          <ol>
            {list.map((row, index) => (
              <ExistingRow
                key={row.id}
                index={index}
                name={name}
                api={api}
                row={row}
                fields={fields}
                label={titleOf(row)}
                sub={subOf?.(row) ?? ""}
                onRemove={() => setRemoving(row)}
              />
            ))}
          </ol>
        ) : (
          <div className="border-t border-line">
            <EmptyState bare title="Nothing here yet" hint="Add one and it appears on the website straight away." />
          </div>
        )}
      </QueryState>

      {removing ? (
        <ConfirmDialog
          title={`Remove “${titleOf(removing) || "this one"}”?`}
          body="It comes off the website straight away. To hide it for now and keep the words, switch off “On the site” instead."
          confirmLabel={remove.isPending ? "Removing…" : "Remove it"}
          onConfirm={() => remove.mutate(removing.id)}
          onCancel={stopRemoving}
          busy={remove.isPending}
        />
      ) : null}
    </section>
  );
}

function ExistingRow<T extends Row>({
  index, name, api, row, fields, label, sub, onRemove,
}: {
  index: number;
  name: string;
  api: Api<T>;
  row: T;
  fields: FieldSpec[];
  label: string;
  sub: string;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);

  const update = useMutation({
    mutationFn: (body: Record<string, unknown> | FormData) => api.update(row.id, body),
    onSuccess: () => {
      toast.success("Saved.");
      queryClient.invalidateQueries({ queryKey: ["panel", "site", name] });
    },
    onError: fail,
  });

  return (
    <li className="border-t border-line">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3.5 sm:flex-nowrap sm:px-6">
        <span className="w-6 shrink-0 text-sm font-bold text-ink-3 tabular-nums">{index + 1}</span>
        <div className="min-w-0 flex-1 basis-48">
          <p className={cn("truncate font-bold", row.is_published ? "text-ink-1" : "text-ink-3")}>{label || "Untitled"}</p>
          {sub ? <p className="truncate text-[13px] text-ink-3">{sub}</p> : null}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Switch
            checked={row.is_published}
            onChange={(checked) => update.mutate({ is_published: checked })}
            disabled={update.isPending}
            label="On the site"
            className="mr-2"
          />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={`${open ? "Close" : "Edit"} ${label || "this one"}`}
            title={open ? "Close" : "Edit"}
            className={cn("icon-btn", open && "bg-surface-2 text-ink-1")}
          >
            <PencilSquareIcon className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${label || "this one"}`}
            title="Remove"
            className="icon-btn hover:text-bad"
          >
            <TrashIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      {open ? (
        <div className="px-5 pb-4 sm:px-6">
          <RowEditor
            fields={fields}
            initial={row as unknown as Record<string, unknown>}
            saving={update.isPending}
            onSave={(body) => update.mutate(body)}
            onCancel={() => setOpen(false)}
          />
        </div>
      ) : null}
    </li>
  );
}

function RowEditor({
  fields, initial, saving, onSave, onCancel,
}: {
  fields: FieldSpec[];
  initial: Record<string, unknown>;
  saving: boolean;
  onSave: (body: Record<string, unknown> | FormData) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<Record<string, unknown>>(() => {
    const seed: Record<string, unknown> = {};
    for (const field of fields) {
      if (field.type === "image") continue;
      seed[field.key] = initial[field.key] ?? "";
    }
    seed.order = initial.order ?? 0;
    return seed;
  });
  const [file, setFile] = useState<File | null>(null);

  function submit() {
    // A blank number is "not set", which the API stores as null — an empty
    // string is rejected for an integer field.
    const body: Record<string, unknown> = { ...form };
    for (const field of fields) {
      if (field.type === "number") body[field.key] = form[field.key] === "" ? null : Number(form[field.key]);
    }
    if (file) {
      // Multipart when there is a photograph, JSON otherwise — the backend takes
      // both, and FormData for every save would send the text fields as strings
      // where a number is expected.
      const multipart = new FormData();
      for (const [key, value] of Object.entries(body)) multipart.set(key, value === null ? "" : String(value));
      const imageField = fields.find((field) => field.type === "image");
      if (imageField) multipart.set(imageField.key, file);
      onSave(multipart);
      return;
    }
    onSave(body);
  }

  return (
    <form
      className="flex flex-col gap-4 rounded-2xl bg-surface-2 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!saving) submit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <Field
            key={field.key}
            label={field.label}
            hint={field.hint}
            className={field.type === "textarea" ? "sm:col-span-2" : undefined}
          >
            {field.type === "textarea" ? (
              <textarea
                value={String(form[field.key] ?? "")}
                onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                rows={3}
                className="field resize-y"
              />
            ) : field.type === "select" ? (
              <select
                value={String(form[field.key] ?? "")}
                onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                className="field"
              >
                {(field.options ?? []).map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            ) : field.type === "image" ? (
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="field file:mr-3 file:rounded-full file:border-0 file:bg-accent-100 file:px-3 file:py-1 file:text-sm file:font-semibold file:text-accent-text"
              />
            ) : field.type === "number" ? (
              <input
                value={String(form[field.key] ?? "")}
                onChange={(event) => setForm({ ...form, [field.key]: event.target.value.replace(/\D/g, "") })}
                inputMode="numeric"
                className="field tabular-nums"
              />
            ) : (
              <input
                value={String(form[field.key] ?? "")}
                onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                className="field"
              />
            )}
          </Field>
        ))}
        <Field label="Position" hint="Lower numbers come first.">
          <input
            value={String(form.order ?? 0)}
            onChange={(event) => setForm({ ...form, order: Number(event.target.value.replace(/\D/g, "")) || 0 })}
            inputMode="numeric"
            className="field w-24 tabular-nums"
          />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="btn btn-ghost btn-sm">Cancel</button>
        <button type="submit" disabled={saving} className="btn btn-accent btn-sm">
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}

/* ── the instances ────────────────────────────────────────────────────────── */

const ICON_OPTIONS = [
  { value: "UserGroupIcon", label: "People" },
  { value: "DocumentCheckIcon", label: "Document with a tick" },
  { value: "PresentationChartBarIcon", label: "Presentation" },
  { value: "ArrowPathIcon", label: "Replacement / cycle" },
  { value: "ShieldCheckIcon", label: "Shield" },
];

const clip = (text: string, n = 90) => (text.length > n ? `${text.slice(0, n - 1)}…` : text);

function Services() {
  return (
    <Collection<ServiceResp>
      name="services"
      api={contentApi<ServiceResp>("services")}
      title="Services"
      blurb="The cards on For Institutions."
      titleOf={(row) => row.title}
      subOf={(row) => clip(row.description)}
      blank={{ title: "", description: "", icon: "UserGroupIcon", order: 0 }}
      fields={[
        { key: "title", label: "Title" },
        { key: "icon", label: "Icon", type: "select", options: ICON_OPTIONS },
        { key: "description", label: "Description", type: "textarea" },
      ]}
    />
  );
}

function Process() {
  return (
    <Collection<ProcessStepResp>
      name="process"
      api={contentApi<ProcessStepResp>("process")}
      title="How it works"
      blurb="The numbered steps. Institutions and teachers have their own list."
      titleOf={(row) => `${row.title} — ${row.audience === "teacher" ? "for teachers" : "for institutions"}`}
      subOf={(row) => row.timing || clip(row.description)}
      blank={{ title: "", description: "", timing: "", audience: "institution", order: 0 }}
      fields={[
        { key: "title", label: "Title" },
        {
          key: "audience",
          label: "Whose list",
          type: "select",
          options: [
            { value: "institution", label: "For institutions" },
            { value: "teacher", label: "For teachers" },
          ],
        },
        { key: "description", label: "Description", type: "textarea" },
        { key: "timing", label: "Timing", hint: "“Day 1”, “Days 2–5”. Shown as a chip beside the step." },
      ]}
    />
  );
}

function Team() {
  return (
    <Collection<TeamMemberResp>
      name="team"
      api={contentApi<TeamMemberResp>("team")}
      title="The team"
      blurb="The consultants a principal will be dealing with. A named person with no number is a brochure, so the phone shows on the About page."
      titleOf={(row) => row.name}
      subOf={(row) => [row.role, row.phone].filter(Boolean).join(" · ")}
      blank={{ name: "", role: "", bio: "", phone: "", email: "", order: 0 }}
      fields={[
        { key: "name", label: "Name" },
        { key: "role", label: "Role" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "bio", label: "A line or two", type: "textarea" },
        { key: "photo", label: "Photograph", type: "image" },
      ]}
    />
  );
}

function Testimonials() {
  return (
    <Collection<TestimonialResp>
      name="testimonials"
      api={contentApi<TestimonialResp>("testimonials")}
      title="Testimonials"
      blurb="One shows on Home and one on For Institutions — whichever is first in each list."
      titleOf={(row) => `${row.author}${row.institution ? ` — ${row.institution}` : ""}`}
      subOf={(row) => (row.side === "teacher" ? "A teacher — Home" : "An institution — For Institutions")}
      blank={{ quote: "", author: "", author_role: "", institution: "", side: "institution", order: 0 }}
      fields={[
        { key: "quote", label: "What they said", type: "textarea" },
        { key: "author", label: "Who said it" },
        { key: "author_role", label: "Their role" },
        { key: "institution", label: "Their institution" },
        {
          key: "side",
          label: "Which page",
          type: "select",
          options: [
            { value: "institution", label: "An institution — For Institutions" },
            { value: "teacher", label: "A teacher — Home" },
          ],
        },
        { key: "photo", label: "Photograph", type: "image" },
      ]}
    />
  );
}

const FAQ_API: Api<FaqResp> = {
  list: ApiController.panelFaqs,
  create: (body) => ApiController.panelSaveFaq(null, body as Record<string, unknown>),
  update: (id, body) => ApiController.panelSaveFaq(id, body as Record<string, unknown>),
  remove: ApiController.panelDeleteFaq,
};

function Faqs() {
  return (
    <Collection<FaqResp>
      name="faqs"
      api={FAQ_API}
      title="FAQs"
      blurb="The questions on Home. Each one is shown to teachers, institutions, families, or everyone."
      titleOf={(row) => row.question}
      subOf={(row) => `For ${row.audience_label.toLowerCase()}`}
      blank={{ question: "", answer: "", audience: "all", order: 0 }}
      fields={[
        { key: "question", label: "The question" },
        {
          key: "audience",
          label: "Who asks it",
          type: "select",
          options: [
            { value: "all", label: "Everyone" },
            { value: "teacher", label: "Teachers" },
            { value: "institution", label: "Institutions" },
            { value: "student", label: "Students and parents" },
          ],
        },
        { key: "answer", label: "The answer", type: "textarea" },
      ]}
    />
  );
}

const STORY_API: Api<SuccessStoryResp> = {
  list: ApiController.panelStories,
  create: (body) => ApiController.panelSaveStory(null, body as Record<string, unknown>),
  update: (id, body) => ApiController.panelSaveStory(id, body as Record<string, unknown>),
  remove: ApiController.panelDeleteStory,
};

function Stories() {
  const facets = useQuery({
    queryKey: ["public", "facets"],
    queryFn: ApiController.getVacancyFacets,
    staleTime: 10 * 60 * 1000,
  });
  return (
    <Collection<SuccessStoryResp>
      name="stories"
      api={STORY_API}
      title="Success stories"
      blurb="An outcome with a number on it — who, where, how many days. Name a teacher or an institution only when they have agreed to it."
      titleOf={(row) => row.headline}
      subOf={(row) =>
        [row.city, row.institution_name, row.days_to_place ? `${row.days_to_place} days` : ""].filter(Boolean).join(" · ")
      }
      blank={{
        headline: "", body: "", teacher_name: "", teacher_post: "", institution_name: "", city: "",
        days_to_place: "", order: 0,
      }}
      fields={[
        { key: "headline", label: "Headline", hint: "“PGT Physics placed in eleven days”." },
        { key: "days_to_place", label: "Days to place", type: "number", hint: "The number that does the persuading." },
        { key: "teacher_name", label: "Teacher's name", hint: "Optional." },
        {
          key: "teacher_post",
          label: "Their post",
          type: "select",
          options: [{ value: "", label: "Not given" }, ...(facets.data?.taxonomy.posts ?? [])],
        },
        { key: "institution_name", label: "Institution", hint: "Or “a CBSE school in Patna”." },
        { key: "city", label: "City" },
        { key: "body", label: "The story", type: "textarea" },
      ]}
    />
  );
}
