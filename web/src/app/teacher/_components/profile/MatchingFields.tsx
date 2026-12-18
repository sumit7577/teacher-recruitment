"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import { ChipPicker, TagInput } from "@/components/auth/ChipMultiSelect";
import Field from "@/components/common/Field";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import type { TeacherProfileResp, VacancyFacets } from "@/networking/types";
import { queryClient } from "@/queryClient";

/** The 21+ titles from the brief. A designation is the title on the
 *  appointment letter; `post` is the band the board filters on, and the server
 *  derives one from the other so nobody answers twice. */
const DESIGNATIONS: [string, string][] = [
  ["pgt", "PGT — Post Graduate Teacher"],
  ["tgt", "TGT — Trained Graduate Teacher"],
  ["prt", "PRT — Primary Teacher"],
  ["pre_primary", "Pre-primary / NTT"],
  ["principal", "Principal"],
  ["vice_principal", "Vice-Principal"],
  ["academic_coordinator", "Academic Coordinator"],
  ["sports", "Sports Teacher"],
  ["music", "Music Teacher"],
  ["fine_arts", "Fine Arts Teacher"],
  ["dance", "Dance Teacher"],
  ["counsellor", "Counsellor"],
  ["wellness", "Wellness Teacher"],
  ["special_educator", "Special Educator"],
  ["librarian", "Librarian"],
  ["lab_assistant", "Lab Assistant"],
  ["it", "IT / Computer"],
  ["accounts", "Accounts"],
  ["cashier", "Cashier"],
  ["front_office", "Front Office (PRO)"],
  ["office_incharge", "Office Incharge"],
  ["hr_head", "HR Head"],
  ["hostel_warden", "Hostel Warden / Superintendent"],
  ["housekeeping", "Housekeeping Supervisor"],
  ["transport", "Transport Incharge"],
  ["other", "Any other"],
];

const CLASS_OPTIONS = [
  { value: "nursery", label: "Nursery" },
  { value: "lkg", label: "LKG" },
  { value: "ukg", label: "UKG" },
  ...Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1), label: `Class ${i + 1}`,
  })),
];

/** One block of the form: a heading and a line of why on the left (on a wide
 *  screen), the fields on the right. */
function Section({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-[18px] border-t border-line-2 p-5 first:border-t-0 sm:p-[22px] min-[1380px]:grid-cols-[200px_minmax(0,1fr)] min-[1380px]:gap-7 min-[1380px]:px-7 min-[1380px]:py-[26px]">
      <div>
        <h3 className="font-display text-[19px] font-semibold leading-tight text-ink-1">{title}</h3>
        <p className="mt-1.5 max-w-[520px] text-[13.5px] leading-normal text-ink-3">{sub}</p>
      </div>
      <div className="grid min-w-0 gap-[18px]">{children}</div>
    </div>
  );
}

function Check({
  checked, onChange, children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-snug text-ink-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
      />
      <span>{children}</span>
    </label>
  );
}

/** The fields that decide matching — and the rest of what a school reads. */
export default function MatchingFields({
  profile, facets,
}: {
  profile: TeacherProfileResp;
  facets: VacancyFacets | null;
}) {
  const [form, setForm] = useState({
    post: profile.post,
    subjects: profile.subjects,
    qualifications: profile.qualifications,
    city: profile.city,
    preferred_cities: profile.preferred_cities,
    willing_to_relocate: profile.willing_to_relocate,
    experience_years: profile.experience_years,
    headline: profile.headline,
    about: profile.about,
    expected_salary_lpa: profile.expected_salary_lpa ?? "",
    is_open_to_work: profile.is_open_to_work,
    // Added with the fuller profile. `teaching_preferences` is the one that
    // actually gates a feature: the parent-facing tutor search filters on it
    // containing "home_tuition", so without a row here no teacher can ever
    // opt in and that search is permanently empty.
    designation: profile.designation ?? "",
    teaching_preferences: profile.teaching_preferences ?? [],
    medium: profile.medium ?? "",
    exams: profile.exams ?? [],
    classes_taught: profile.classes_taught ?? [],
    pincode: profile.pincode ?? "",
    open_to_residential: profile.open_to_residential ?? false,
    accommodation_preference: profile.accommodation_preference ?? "",
    food_preference: profile.food_preference ?? "",
    is_hidden: profile.is_hidden ?? false,
  });

  const save = useMutation({
    mutationFn: () =>
      ApiController.updateTeacherProfile({
        ...form,
        // An empty string is not a number; Django rejects "" for a decimal field,
        // and null is how "no expectation" is stored.
        expected_salary_lpa: form.expected_salary_lpa === "" ? null : form.expected_salary_lpa,
      }),
    onSuccess: () => {
      toast.success("Saved. Your matches update straight away.");
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
    },
    onError: (error: unknown) => {
      if (error instanceof ClientError && error.errors) {
        toast.error(Object.values(error.errors)[0] ?? error.message);
        return;
      }
      toast.error(error instanceof Error ? error.message : "That did not save.");
    },
  });

  return (
    <div className="grid gap-4">
      <section className="card min-w-0">
        <Section
          title="The four that decide your matches"
          sub="The post, your subjects, what you hold, and where you will work."
        >
          <div className="grid gap-[18px] sm:grid-cols-2">
            <Field label="Post">
              <select
                value={form.post}
                onChange={(event) => setForm({ ...form, post: event.target.value as typeof form.post })}
                className="field"
              >
                {(facets?.taxonomy.posts ?? []).map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Years of experience">
              <input
                value={form.experience_years}
                onChange={(event) =>
                  setForm({ ...form, experience_years: event.target.value.replace(/[^\d.]/g, "") })
                }
                inputMode="decimal"
                className="field tabular-nums"
              />
            </Field>
          </div>

          <Field label="Subjects" hint="Type one and press Enter. Up to six." group>
            <TagInput
              value={form.subjects}
              onChange={(subjects) => setForm({ ...form, subjects })}
              placeholder="Type one and press Enter"
              label="Add a subject"
            />
          </Field>

          <Field label="What you hold" group>
            <ChipPicker
              options={facets?.taxonomy.qualifications ?? []}
              value={form.qualifications}
              onChange={(qualifications) => setForm({ ...form, qualifications })}
            />
          </Field>

          <Field label="Where you will work" group hint="A school post and home tuition are not exclusive — tick both if you want both.">
            <ChipPicker
              options={[
                { value: "school", label: "School teaching" },
                { value: "coaching", label: "Coaching institute" },
                { value: "home_tuition", label: "Home tuition" },
              ]}
              value={form.teaching_preferences}
              onChange={(teaching_preferences) => setForm({ ...form, teaching_preferences })}
            />
          </Field>
        </Section>

        <Section title="Where" sub="Your city decides matches; the PIN code is for “tutors near me”.">
          <div className="grid gap-[18px] sm:grid-cols-2">
            <Field label="Your city">
              <input
                value={form.city}
                onChange={(event) => setForm({ ...form, city: event.target.value })}
                className="field"
              />
            </Field>
            <Field label="PIN code" hint="Used for 'tutors near me'.">
              <input
                value={form.pincode}
                onChange={(event) =>
                  setForm({ ...form, pincode: event.target.value.replace(/\D/g, "").slice(0, 6) })
                }
                inputMode="numeric"
                className="field tabular-nums"
              />
            </Field>
          </div>

          <Field label="Other cities you would work in" group>
            <TagInput
              value={form.preferred_cities}
              onChange={(preferred_cities) => setForm({ ...form, preferred_cities })}
              placeholder="Noida, Ghaziabad…"
              label="Add a city"
            />
          </Field>

          <div className="grid items-end gap-[18px] sm:grid-cols-2">
            <Field label="Expected salary (LPA, optional)">
              <input
                value={String(form.expected_salary_lpa ?? "")}
                onChange={(event) =>
                  setForm({ ...form, expected_salary_lpa: event.target.value.replace(/[^\d.]/g, "") })
                }
                inputMode="decimal"
                className="field tabular-nums"
              />
            </Field>
            <div className="pb-3">
              <Check
                checked={form.willing_to_relocate}
                onChange={(willing_to_relocate) => setForm({ ...form, willing_to_relocate })}
              >
                Show me vacancies in any city
              </Check>
            </div>
          </div>
        </Section>

        <Section title="Classes and exams" sub="Shown on your card to schools and families.">
          <div className="grid gap-[18px] sm:grid-cols-2">
            <Field label="Your designation" hint="The title on your appointment letter.">
              <select
                value={form.designation}
                onChange={(event) => setForm({ ...form, designation: event.target.value })}
                className="field"
              >
                <option value="">Not set</option>
                {DESIGNATIONS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>
            <Field label="Teaching medium">
              <select
                value={form.medium}
                onChange={(event) => setForm({ ...form, medium: event.target.value })}
                className="field"
              >
                <option value="">Not set</option>
                <option value="english">English</option>
                <option value="hindi">Hindi</option>
                <option value="both">English and Hindi</option>
                <option value="regional">Regional language</option>
              </select>
            </Field>
          </div>

          <Field label="Classes you take" group>
            <ChipPicker
              options={CLASS_OPTIONS}
              value={form.classes_taught}
              onChange={(classes_taught) => setForm({ ...form, classes_taught })}
            />
          </Field>

          <Field label="Exams you prepare students for" group>
            <ChipPicker
              options={[
                { value: "jee", label: "JEE" },
                { value: "neet", label: "NEET" },
                { value: "olympiad", label: "Olympiad" },
                { value: "ntse", label: "NTSE" },
                { value: "boards", label: "Board exams" },
                { value: "foundation", label: "Foundation (9th–10th)" },
              ]}
              value={form.exams}
              onChange={(exams) => setForm({ ...form, exams })}
            />
          </Field>
        </Section>

        {/* Asked symmetrically of the vacancy, so a match is a comparison
            rather than an interpretation. */}
        <Section title="Residential posts" sub="Boarding schools ask about this first.">
          <Check
            checked={form.open_to_residential}
            onChange={(open_to_residential) => setForm({ ...form, open_to_residential })}
          >
            I would take a residential post
          </Check>
          {form.open_to_residential ? (
            <div className="grid gap-[18px] sm:grid-cols-2">
              <Field label="Accommodation you would accept">
                <select
                  value={form.accommodation_preference}
                  onChange={(event) =>
                    setForm({ ...form, accommodation_preference: event.target.value })
                  }
                  className="field"
                >
                  <option value="">No preference</option>
                  <option value="separate_room">Separate room</option>
                  <option value="shared_room">Shared room</option>
                  <option value="dormitory">Dormitory</option>
                  <option value="family_quarter">Family quarter</option>
                </select>
              </Field>
              <Field label="Food">
                <select
                  value={form.food_preference}
                  onChange={(event) => setForm({ ...form, food_preference: event.target.value })}
                  className="field"
                >
                  <option value="">No preference</option>
                  <option value="veg">Vegetarian</option>
                  <option value="non_veg">Non-vegetarian</option>
                  <option value="both">Both</option>
                </select>
              </Field>
            </div>
          ) : null}
        </Section>

        <Section title="About you" sub="One line a principal reads in two seconds.">
          <Field label="One line about you" hint={`${form.headline.length} of 160 characters.`}>
            <input
              value={form.headline}
              onChange={(event) => setForm({ ...form, headline: event.target.value })}
              placeholder="PGT Physics, 4 years CBSE, board results since 2022"
              maxLength={160}
              className="field"
            />
          </Field>

          <Field label="A short note for schools">
            <textarea
              value={form.about}
              onChange={(event) => setForm({ ...form, about: event.target.value })}
              rows={4}
              className="field resize-y"
            />
          </Field>

          <Check
            checked={form.is_open_to_work}
            onChange={(is_open_to_work) => setForm({ ...form, is_open_to_work })}
          >
            I am looking for a post — untick this to go quiet without closing your account
          </Check>
        </Section>
      </section>

      <div className="savebar">
        <small className="text-[13px] text-ink-3">Your matches update the moment you save.</small>
        <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className="btn btn-accent">
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
