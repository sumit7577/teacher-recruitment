"use client";

import { ShieldCheckIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import EmailCard from "@/components/account/EmailCard";
import Field from "@/components/common/Field";
import DocumentLocker from "@/components/workspace/DocumentLocker";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { StudentProfileResp } from "@/networking/types";

import FormSection from "../_components/FormSection";
import { CLASSES } from "../_components/bits";

/** The family's own details, and the consent that makes them visible. */
export default function StudentProfilePage() {
  const profile = useQuery({
    queryKey: ["student", "profile"],
    queryFn: ApiController.getStudentProfile,
    retry: false,
  });

  return (
    <>
      <PageHeader
        title="Our details"
        sub="Only the class and the general area are ever shown to a teacher."
      />
      <QueryState isLoading={profile.isLoading} error={null} loadingLabel="Loading your details">
        {profile.data ? (
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="grid min-w-0 gap-4">
              <ConsentCard profile={profile.data} />
              <DetailsForm profile={profile.data} />
            </div>
            <aside className="grid min-w-0 gap-4">
              <EmailCard />
              {/* Items 16–19. Beside the details, because a document proving the
                  child is in Class 10 is only worth sending after the profile
                  says Class 10. */}
              <DocumentLocker
                queryKey={["student", "documents"]}
                title="Documents"
                blurb="School ID, a fee receipt, a bonafide certificate or a report card. Optional, and they help a teacher take an enquiry seriously."
                fetch={ApiController.getStudentDocuments}
                upload={ApiController.uploadStudentDocument}
                remove={ApiController.deleteStudentDocument}
                footnote="PDF or a clear photo, up to 10 MB. Only the office sees these — never a teacher."
              />
            </aside>
          </div>
        ) : (
          <CreateForm />
        )}
      </QueryState>
    </>
  );
}

/**
 * The consent gate, at the top of the page because nothing else matters until
 * it is answered.
 *
 * A minor's profile is invisible to every teacher and cannot be contacted
 * through any route until a named guardian agrees. The wording says that
 * plainly rather than calling it "verification" — a parent should understand
 * exactly what they are agreeing to and what changes when they do.
 */
function ConsentCard({ profile }: { profile: StudentProfileResp }) {
  const [name, setName] = useState(profile.guardian_name || "");

  const consent = useMutation({
    mutationFn: () => ApiController.giveConsent(name),
    onSuccess: async () => {
      toast.success("Thank you. The profile is now visible to teachers.");
      await queryClient.invalidateQueries({ queryKey: ["student", "profile"] });
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message : "That didn't work.",
      ),
  });

  if (!profile.is_minor) return null;

  if (!profile.needs_consent) {
    return (
      <section className="card flex flex-wrap items-center gap-3.5 border-[color-mix(in_oklab,var(--ok)_25%,transparent)] bg-ok-soft p-5">
        <ShieldCheckIcon aria-hidden className="h-7 w-7 shrink-0 text-ok" />
        <div className="min-w-0 flex-1 basis-56">
          <h2 className="font-sans font-bold tracking-normal text-ink-1">Guardian consent recorded</h2>
          <p className="text-sm text-ink-2">
            Agreed by {profile.guardian_consent_by || "a guardian"} on{" "}
            {profile.guardian_consent_at
              ? new Date(profile.guardian_consent_at).toLocaleDateString("en-IN", {
                  day: "numeric", month: "long", year: "numeric",
                })
              : "—"}
            .
          </p>
        </div>
        <span className="chip chip-dot chip-ok">Given</span>
      </section>
    );
  }

  return (
    <section className="card grid gap-3.5 border-accent-100 bg-accent-50 p-5 sm:p-[22px]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-display text-[22px] font-semibold leading-tight text-ink-1">
          A parent or guardian needs to agree
        </h2>
        <span className="chip chip-dot chip-warn">Needed</span>
      </div>
      <p className="leading-relaxed text-ink-2">
        {profile.student_name || "This student"} is under 18, so nothing is
        shown to any teacher until a parent or guardian agrees. Until then the
        profile and any tuition requirement stay private, and nobody can send
        a message.
      </p>
      <p className="leading-relaxed text-ink-2">
        Once you agree, teachers can see the class, the subjects and the
        general area — <b className="text-ink-1">never the home address, the date of birth or a phone
        number</b>. Contact only becomes possible after you accept an interest
        request.
      </p>

      <form
        className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          consent.mutate();
        }}
      >
        <Field label="Parent or guardian's full name">
          <input
            id="guardian"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Type your name to agree"
            className="field"
          />
        </Field>
        <button
          type="submit"
          disabled={consent.isPending || name.trim().length < 3}
          className="btn btn-accent w-fit"
        >
          {consent.isPending ? "Saving…" : "I agree"}
        </button>
      </form>
    </section>
  );
}

function CreateForm() {
  const [form, setForm] = useState({
    account_holder: "parent", student_name: "", klass: "", date_of_birth: "",
    guardian_name: "", guardian_relation: "mother", guardian_phone: "", city: "",
  });
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const create = useMutation({
    mutationFn: () =>
      ApiController.createStudentProfile({
        ...form,
        date_of_birth: form.date_of_birth || null,
      }),
    onSuccess: async () => {
      toast.success("Saved.");
      await queryClient.invalidateQueries({ queryKey: ["student", "profile"] });
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message : "That didn't work.",
      ),
  });

  return (
    <form
      className="card overflow-hidden"
      onSubmit={(event) => {
        event.preventDefault();
        create.mutate();
      }}
    >
      <FormSection
        title="Tell us who this is for"
        sub="Only the class and the general area are ever shown to a teacher."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Who is registering?">
            <select
              value={form.account_holder}
              onChange={(e) => set("account_holder", e.target.value)}
              className="field"
            >
              <option value="parent">A parent or guardian</option>
              <option value="student">The student</option>
            </select>
          </Field>
          <Field label="Student's name">
            <input
              value={form.student_name}
              onChange={(e) => set("student_name", e.target.value)}
              required
              className="field"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Class">
            <select value={form.klass} onChange={(e) => set("klass", e.target.value)} className="field">
              <option value="">Select</option>
              {CLASSES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
          <Field label="Date of birth" hint="Decides whether a guardian must agree.">
            <input
              type="date"
              value={form.date_of_birth}
              onChange={(e) => set("date_of_birth", e.target.value)}
              className="field"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Parent or guardian">
            <input
              value={form.guardian_name}
              onChange={(e) => set("guardian_name", e.target.value)}
              className="field"
            />
          </Field>
          <Field label="Their mobile">
            <input
              value={form.guardian_phone}
              onChange={(e) => set("guardian_phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              className="field tabular-nums"
            />
          </Field>
          <Field label="City">
            <input value={form.city} onChange={(e) => set("city", e.target.value)} className="field" />
          </Field>
        </div>
      </FormSection>

      <div className="flex justify-end border-t border-line-2 px-5 py-3.5 sm:px-7">
        <button
          type="submit"
          disabled={create.isPending || !form.student_name.trim()}
          className="btn btn-accent"
        >
          {create.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}

function DetailsForm({ profile }: { profile: StudentProfileResp }) {
  const [form, setForm] = useState({
    student_name: profile.student_name, klass: profile.klass,
    school_name: profile.school_name, board: profile.board, medium: profile.medium,
    guardian_name: profile.guardian_name, guardian_phone: profile.guardian_phone,
    address: profile.address, village: profile.village, city: profile.city,
    pincode: profile.pincode, is_hidden: profile.is_hidden,
  });
  const set = (key: string, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: () => ApiController.updateStudentProfile(form),
    onSuccess: async () => {
      toast.success("Saved.");
      await queryClient.invalidateQueries({ queryKey: ["student", "profile"] });
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message : "That didn't save.",
      ),
  });

  return (
    <form
      className="card overflow-hidden"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <FormSection title="Your details" sub="The address and the date of birth stay with us.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Student's name">
            <input value={form.student_name} onChange={(e) => set("student_name", e.target.value)} className="field" />
          </Field>
          <Field label="Class">
            <select value={form.klass} onChange={(e) => set("klass", e.target.value)} className="field">
              <option value="">Select</option>
              {CLASSES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="School">
            <input value={form.school_name} onChange={(e) => set("school_name", e.target.value)} className="field" />
          </Field>
          <Field label="Medium">
            <select value={form.medium} onChange={(e) => set("medium", e.target.value)} className="field">
              <option value="">Any</option>
              <option value="english">English</option>
              <option value="hindi">Hindi</option>
              <option value="both">Both</option>
              <option value="regional">Regional</option>
            </select>
          </Field>
        </div>

        <Field label="Address" hint="Never shown to a teacher.">
          <input value={form.address} onChange={(e) => set("address", e.target.value)} className="field" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City">
            <input value={form.city} onChange={(e) => set("city", e.target.value)} className="field" />
          </Field>
          <Field label="PIN code">
            <input
              value={form.pincode}
              onChange={(e) => set("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              className="field tabular-nums"
            />
          </Field>
        </div>

        <label className="flex items-center gap-2.5 text-sm font-semibold text-ink-2">
          <input
            type="checkbox"
            checked={form.is_hidden}
            onChange={(e) => set("is_hidden", e.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Hide us from teachers for now
        </label>
      </FormSection>

      <div className="flex justify-end border-t border-line-2 px-5 py-3.5 sm:px-7">
        <button type="submit" disabled={save.isPending} className="btn btn-accent">
          {save.isPending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
