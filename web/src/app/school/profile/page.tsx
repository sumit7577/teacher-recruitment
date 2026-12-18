"use client";

import { ArrowUpTrayIcon, DocumentCheckIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "react-toastify";

import EmailCard from "@/components/account/EmailCard";
import Field from "@/components/common/Field";
import DocumentLocker from "@/components/workspace/DocumentLocker";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import VerificationBanner from "@/components/workspace/VerificationBanner";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { SchoolResp, VacancyFacets } from "@/networking/types";

import FormSection from "../_components/FormSection";

export default function SchoolProfilePage() {
  const school = useQuery({ queryKey: ["school", "profile"], queryFn: ApiController.getSchool });
  const facets = useQuery({
    queryKey: ["public", "facets"],
    queryFn: ApiController.getVacancyFacets,
    staleTime: 10 * 60 * 1000,
  });

  return (
    <>
      <PageHeader title="Our institution" sub="What teachers read on every vacancy you post." />
      <QueryState isLoading={school.isLoading} error={school.error} loadingLabel="Loading your profile">
        {school.data ? (
          <>
            <VerificationBanner school={school.data} />
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
              <Details school={school.data} facets={facets.data ?? null} />
              <aside className="grid min-w-0 gap-4">
                <Certificate school={school.data} />
                {/* Everything else the office may ask for — school ID, bonafide,
                    registration, PAN. Separate from the affiliation certificate
                    above, which is the single document that gates publishing and
                    whose rule must not change by being folded into a list. */}
                <DocumentLocker
                  queryKey={["school", "documents"]}
                  title="Supporting documents"
                  blurb="School ID, bonafide certificate, registration, PAN — whatever the office has asked you for. Each one is checked once and reused."
                  fetch={ApiController.getSchoolDocuments}
                  upload={ApiController.uploadSchoolDocument}
                  remove={ApiController.deleteSchoolDocument}
                />
                {/* The address on the *account* — the one that signs in and receives
                    password resets. `office_email` in the form is a different
                    thing: where applicants should write. */}
                <EmailCard />
              </aside>
            </div>
          </>
        ) : null}
      </QueryState>
    </>
  );
}

/**
 * The affiliation certificate.
 *
 * Its own card, above the details form, because it is the one thing that decides
 * whether this institution's vacancies ever go live — and the banner above points
 * at it by name.
 */
function Certificate({ school }: { school: SchoolResp }) {
  const fileInput = useRef<HTMLInputElement | null>(null);

  const upload = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.set("affiliation_certificate", file);
      return ApiController.updateSchool(form);
    },
    onSuccess: () => {
      toast.success("Uploaded. Our office will confirm it, usually within a day.");
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (error: unknown) => {
      if (error instanceof ClientError && error.errors) {
        toast.error(Object.values(error.errors)[0] ?? error.message);
        return;
      }
      toast.error(error instanceof Error ? error.message : "That did not upload.");
    },
  });

  const uploaded = Boolean(school.affiliation_certificate);

  return (
    <section className="card grid gap-3.5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sans text-[15.5px] font-bold tracking-normal text-ink-1">Affiliation certificate</h2>
        <span className={uploaded ? "chip chip-dot chip-ok" : "chip chip-dot chip-warn"}>
          {uploaded ? "Uploaded" : "Not uploaded"}
        </span>
      </div>
      <p className="text-sm text-ink-2">
        We check this before your vacancies go on the board. It is also what teachers
        are told we have checked, which is why we ask for it rather than taking your
        word.
      </p>

      <input
        ref={fileInput}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload.mutate(file);
          event.target.value = "";
        }}
      />

      {uploaded ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3.5">
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ok-soft text-ok">
            <DocumentCheckIcon className="h-5 w-5" />
          </span>
          <a
            href={school.affiliation_certificate}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 text-sm font-bold text-accent hover:underline"
          >
            View it
          </a>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={upload.isPending}
            className="btn btn-outline btn-sm"
          >
            <ArrowUpTrayIcon aria-hidden className="h-4 w-4" />
            {upload.isPending ? "Uploading…" : "Replace it"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={upload.isPending}
          className="grid justify-items-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-line bg-paper px-4 py-6 text-center transition-colors hover:border-accent hover:bg-accent-50 disabled:opacity-60"
        >
          <span aria-hidden className="mb-1 grid h-11 w-11 place-items-center rounded-full bg-accent-100 text-accent-text">
            <ArrowUpTrayIcon className="h-5 w-5" />
          </span>
          <span className="font-bold text-ink-1">{upload.isPending ? "Uploading…" : "Upload it"}</span>
          <span className="text-[12.5px] text-ink-3">PDF or a clear photo · our office confirms it, usually within a day</span>
        </button>
      )}
    </section>
  );
}

function Details({ school, facets }: { school: SchoolResp; facets: VacancyFacets | null }) {
  const [form, setForm] = useState({
    name: school.name,
    institution_type: school.institution_type,
    board: school.board,
    city: school.city,
    state: school.state,
    locality: school.locality,
    address: school.address,
    pincode: school.pincode,
    contact_person: school.contact_person,
    designation: school.designation,
    office_phone: school.office_phone,
    office_email: school.office_email,
    website: school.website,
    about: school.about,
    established_year: school.established_year ?? "",
    student_count: school.student_count ?? "",
    staff_count: school.staff_count ?? "",
  });

  const save = useMutation({
    mutationFn: () =>
      ApiController.updateSchool({
        ...form,
        // Django rejects "" for an integer; null is how "not recorded" is stored.
        established_year: form.established_year === "" ? null : form.established_year,
        student_count: form.student_count === "" ? null : form.student_count,
        staff_count: form.staff_count === "" ? null : form.staff_count,
      }),
    onSuccess: () => {
      toast.success("Saved.");
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (error: unknown) => {
      if (error instanceof ClientError && error.errors) {
        toast.error(Object.values(error.errors)[0] ?? error.message);
        return;
      }
      toast.error(error instanceof Error ? error.message : "That did not save.");
    },
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm({ ...form, [key]: value });

  return (
    <form
      noValidate
      className="card min-w-0 overflow-hidden"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <FormSection title="The institution" sub="Teachers read this on your vacancies.">
        <Field label="Name">
          <input value={form.name} onChange={(e) => set("name", e.target.value)} className="field" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <select
              value={form.institution_type}
              onChange={(e) => set("institution_type", e.target.value)}
              className="field"
            >
              {(facets?.taxonomy.institutions ?? []).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Board or affiliation">
            <select value={form.board} onChange={(e) => set("board", e.target.value)} className="field">
              <option value="">Not specified</option>
              {(facets?.taxonomy.boards ?? []).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Established">
            <input
              value={String(form.established_year)}
              onChange={(e) => set("established_year", e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              className="field tabular-nums"
            />
          </Field>
          <Field label="Students">
            <input
              value={String(form.student_count)}
              onChange={(e) => set("student_count", e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              className="field tabular-nums"
            />
          </Field>
          <Field label="Teaching staff">
            <input
              value={String(form.staff_count)}
              onChange={(e) => set("staff_count", e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              className="field tabular-nums"
            />
          </Field>
        </div>

        <Field label="About the institution" hint="Teachers read this on your vacancies.">
          <textarea
            value={form.about}
            onChange={(e) => set("about", e.target.value)}
            rows={4}
            className="field resize-y"
          />
        </Field>
      </FormSection>

      <FormSection title="Where" sub="The city on each vacancy comes from here.">
        <Field label="Address">
          <textarea
            value={form.address}
            onChange={(e) => set("address", e.target.value)}
            rows={2}
            className="field resize-y"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_8rem]">
          <Field label="City">
            <input value={form.city} onChange={(e) => set("city", e.target.value)} className="field" />
          </Field>
          <Field label="State">
            <input value={form.state} onChange={(e) => set("state", e.target.value)} className="field" />
          </Field>
          <Field label="Pincode">
            <input value={form.pincode} onChange={(e) => set("pincode", e.target.value)} className="field tabular-nums" />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Contact" sub="The office phone is printed on your vacancies.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact person">
            <input
              value={form.contact_person}
              onChange={(e) => set("contact_person", e.target.value)}
              className="field"
            />
          </Field>
          <Field label="Their designation">
            <input
              value={form.designation}
              onChange={(e) => set("designation", e.target.value)}
              className="field"
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Office phone" hint="Printed on your vacancies.">
            <input
              value={form.office_phone}
              onChange={(e) => set("office_phone", e.target.value)}
              inputMode="tel"
              className="field tabular-nums"
            />
          </Field>
          <Field label="Office email">
            <input
              value={form.office_email}
              onChange={(e) => set("office_email", e.target.value)}
              type="email"
              className="field"
            />
          </Field>
        </div>
        <Field label="Website (optional)">
          <input value={form.website} onChange={(e) => set("website", e.target.value)} className="field" />
        </Field>
      </FormSection>

      <div className="flex justify-end border-t border-line-2 px-5 py-3.5 sm:px-7">
        <button type="submit" disabled={save.isPending} className="btn btn-accent">
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
