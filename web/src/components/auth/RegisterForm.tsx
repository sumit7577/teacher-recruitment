"use client";

import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";

import type { AuthSite } from "@/components/auth/AuthPanel";
import AuthShell, { AuthBox, AuthHead, BackLink, Steps } from "@/components/auth/AuthShell";
import { ChipPicker, TagInput } from "@/components/auth/ChipMultiSelect";
import { PasswordField, PhoneField } from "@/components/auth/PhoneFields";
import RoleSwitch from "@/components/auth/RoleSwitch";
import Field from "@/components/common/Field";
import { HOME_FOR, useMounted, useSession, type Role } from "@/Hooks/useSession";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { Choice, VacancyFacets } from "@/networking/types";

type Step = "account" | "profile";

/** The line of steps above the form. A teacher's documents are the third step,
 *  done on their profile — named here so the next screen is no surprise. A
 *  parent's details are filled in on their own workspace. */
const STEPS: Partial<Record<Role, string[]>> = {
  teacher: ["Account", "About your teaching", "Documents"],
  school: ["Account", "Your institution"],
  student: ["Account", "Who it’s for"],
};

/**
 * Create an account. Phone first, then the questions that decide what they see.
 *
 * "Creating an account asks a teacher for post, subject, qualification and city —
 * the four things that decide which vacancies they will ever see. A school is asked
 * for its name, type, board and contact person instead."
 *
 * The account step comes first for a structural reason: there has to be a user row
 * before there is anything to attach a profile to. Which is also why someone who
 * signs in but has no profile lands straight on the profile step — `?step=profile`.
 */
export default function RegisterForm({
  initialRole, initialStep, facets, site,
}: {
  initialRole: Role;
  initialStep: Step;
  facets: VacancyFacets | null;
  site?: AuthSite;
}) {
  const router = useRouter();
  const session = useSession();
  const [role, setRole] = useState<Role>(initialRole);
  const [rawStep, setStep] = useState<Step>(initialStep);
  const mounted = useMounted();

  /**
   * Derived, not an effect.
   *
   * `?step=profile` is a link we send someone whose number is verified but who has
   * no profile yet. Reaching it with no session means a stale link or cleared
   * storage — there is nothing to attach a profile to, so the phone step is the
   * only place to start.
   *
   * It has to wait for `mounted`: `sessionSnapshot()` is null on the server AND
   * for a signed-out visitor, so acting on the first render would bounce a
   * legitimately signed-in teacher back to the phone step for one frame.
   */
  const step: Step = rawStep === "profile" && mounted && !session ? "account" : rawStep;
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function fail(error: unknown) {
    if (error instanceof ClientError && error.errors) {
      setErrors(error.errors);
      return;
    }
    toast.error(error instanceof Error ? error.message : "That didn't work. Try again.");
  }

  const createAccount = useMutation({
    mutationFn: () => ApiController.signUp(phone, password, role),
    onSuccess: (data) => {
      setErrors({});
      queryClient.clear();
      // A fresh account has no profile, so this is all but unreachable — it is
      // here because `needs_profile` is the server's answer and the client
      // guessing instead is how the two drift apart.
      if (!data.needs_profile) {
        router.replace(HOME_FOR[data.role]);
        return;
      }
      // There are two profile steps in this wizard — what a teacher teaches,
      // and what a school is. A parent's profile is four fields and lives on
      // their own workspace, so send them there rather than growing a third
      // step that duplicates it.
      if (data.role === "student") {
        router.replace("/student/profile");
        return;
      }
      setStep("profile");
    },
    onError: fail,
  });

  const steps = STEPS[role] ?? STEPS.teacher!;

  if (step === "profile") {
    return (
      <AuthShell role={role} site={site} wide>
        {role === "school" ? (
          <SchoolProfileStep facets={facets} onFail={fail} errors={errors} steps={steps} brand={site?.brand} />
        ) : (
          <TeacherProfileStep facets={facets} onFail={fail} errors={errors} steps={steps} brand={site?.brand} />
        )}
      </AuthShell>
    );
  }

  return (
    <AuthShell role={role} site={site}>
      <BackLink />

      <AuthHead
        brand={site?.brand}
        mark="phone"
        title="Create an account"
        sub={
          role === "school"
            ? "Register your institution. We verify it before your vacancies go live."
            : "Takes about two minutes. Your mobile number is your login."
        }
      />

      <RoleSwitch
        value={role}
        onChange={(next) => { setRole(next); setStep("account"); setErrors({}); }}
      />

      <Steps steps={steps} current={0} />

      <AuthBox
        onSubmit={(event) => {
          event.preventDefault();
          createAccount.mutate();
        }}
      >
        <PhoneField
          value={phone}
          onChange={(value) => { setPhone(value); setErrors({}); }}
          error={errors.phone}
        />
        <PasswordField
          value={password}
          onChange={(value) => { setPassword(value); setErrors({}); }}
          error={errors.password}
          label="Choose a password"
          autoComplete="new-password"
          hint="At least 8 characters. You will need it every time you sign in."
        />
        <button
          type="submit"
          className="btn btn-accent btn-lg mt-1 w-full"
          disabled={createAccount.isPending || phone.length !== 10 || password.length < 8}
        >
          {createAccount.isPending ? "Creating your account…" : "Create account"}
          {createAccount.isPending ? null : <ArrowRightIcon aria-hidden className="h-4 w-4" />}
        </button>
      </AuthBox>

      <p className="text-center text-[14.5px] text-ink-3">
        Already registered?{" "}
        <Link href={`/login?as=${role}`} className="font-bold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

/** The four things that decide which vacancies a teacher will ever see. */
function TeacherProfileStep({
  facets, onFail, errors, steps, brand,
}: {
  facets: VacancyFacets | null;
  onFail: (error: unknown) => void;
  errors: Record<string, string>;
  steps: string[];
  brand?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [post, setPost] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [qualifications, setQualifications] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const [years, setYears] = useState("0");
  const [relocate, setRelocate] = useState(false);

  const save = useMutation({
    mutationFn: () =>
      ApiController.createTeacherProfile({
        name,
        post,
        subjects,
        qualifications,
        city,
        experience_years: years,
        willing_to_relocate: relocate,
      }),
    onSuccess: () => {
      queryClient.clear();
      router.replace("/teacher?welcome=1");
    },
    onError: onFail,
  });

  const posts: Choice[] = facets?.taxonomy.posts ?? [];
  const quals: Choice[] = facets?.taxonomy.qualifications ?? [];

  return (
    <>
      <AuthHead
        brand={brand}
        mark="phone"
        title={<>A little about your <em className="hl">teaching</em></>}
        sub="Four questions. They decide which vacancies you see — you can change any of them later."
      />
      <Steps steps={steps} current={1} />
      <AuthBox
        className="gap-[18px]"
        onSubmit={(event) => { event.preventDefault(); save.mutate(); }}
      >
        <Field label="Your full name" error={errors.name}>
          <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" className="field" />
        </Field>

        <Field label="The post you are looking for" error={errors.post}>
          <select value={post} onChange={(e) => setPost(e.target.value)} required className="field">
            <option value="">Choose a post</option>
            {posts.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </Field>

        <Field
          label="Subjects you teach"
          hint="Type one and press Enter. Up to six."
          error={errors.subjects}
          group
        >
          <TagInput value={subjects} onChange={setSubjects} placeholder="Physics, Mathematics…" label="Add a subject" />
        </Field>

        <Field label="What you hold" hint="Everything that applies." error={errors.qualifications} group>
          <ChipPicker options={quals} value={qualifications} onChange={setQualifications} />
        </Field>

        <div className="grid gap-[18px] sm:grid-cols-2">
          <Field label="Your city" error={errors.city}>
            <input value={city} onChange={(e) => setCity(e.target.value)} required className="field" />
          </Field>
          <Field label="Years of experience" error={errors.experience_years}>
            <input
              value={years}
              onChange={(e) => setYears(e.target.value.replace(/[^\d.]/g, ""))}
              inputMode="decimal"
              className="field tabular-nums"
            />
          </Field>
        </div>

        <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-snug text-ink-2">
          <input
            type="checkbox"
            checked={relocate}
            onChange={(e) => setRelocate(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
          />
          I would move for the right post — show me vacancies in other cities too
        </label>

        <button
          type="submit"
          className="btn btn-accent btn-lg w-full"
          disabled={save.isPending || !post || !name || !city}
        >
          {save.isPending ? "Saving…" : "Finish"}
          {save.isPending ? null : <ArrowRightIcon aria-hidden className="h-4 w-4" />}
        </button>
        <p className="text-center text-[12.5px] leading-normal text-ink-3">
          Your CV and certificates come next — you can apply as soon as the CV is up.
        </p>
      </AuthBox>
    </>
  );
}

/** A school is asked for its name, type, board and contact person instead. */
function SchoolProfileStep({
  facets, onFail, errors, steps, brand,
}: {
  facets: VacancyFacets | null;
  onFail: (error: unknown) => void;
  errors: Record<string, string>;
  steps: string[];
  brand?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState("school");
  const [board, setBoard] = useState("");
  const [city, setCity] = useState("");
  const [person, setPerson] = useState("");
  const [designation, setDesignation] = useState("");
  const [officePhone, setOfficePhone] = useState("");

  const save = useMutation({
    mutationFn: () =>
      ApiController.createSchool({
        name,
        institution_type: type,
        board,
        city,
        contact_person: person,
        designation,
        office_phone: officePhone,
      }),
    onSuccess: () => {
      queryClient.clear();
      router.replace("/school?welcome=1");
    },
    onError: onFail,
  });

  return (
    <>
      <AuthHead
        brand={brand}
        mark="phone"
        title={<>About your <em className="hl">institution</em></>}
        sub="We verify every institution before its vacancies go live — usually within a day. You can post in the meantime."
      />
      <Steps steps={steps} current={1} />
      <AuthBox
        className="gap-[18px]"
        onSubmit={(event) => { event.preventDefault(); save.mutate(); }}
      >
        <Field label="Institution name" error={errors.name}>
          <input value={name} onChange={(e) => setName(e.target.value)} required className="field" />
        </Field>

        <div className="grid gap-[18px] sm:grid-cols-2">
          <Field label="Type" error={errors.institution_type}>
            <select value={type} onChange={(e) => setType(e.target.value)} className="field">
              {(facets?.taxonomy.institutions ?? []).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Board or affiliation" error={errors.board}>
            <select value={board} onChange={(e) => setBoard(e.target.value)} className="field">
              <option value="">Choose</option>
              {(facets?.taxonomy.boards ?? []).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="City" error={errors.city}>
          <input value={city} onChange={(e) => setCity(e.target.value)} required className="field" />
        </Field>

        <div className="grid gap-[18px] sm:grid-cols-2">
          <Field label="Contact person" error={errors.contact_person}>
            <input value={person} onChange={(e) => setPerson(e.target.value)} required className="field" />
          </Field>
          <Field label="Their designation" error={errors.designation}>
            <input
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="Principal, Director…"
              className="field"
            />
          </Field>
        </div>

        <Field
          label="Office phone"
          hint="The switchboard — printed on your vacancies. Not your own number."
          error={errors.office_phone}
        >
          <input
            value={officePhone}
            onChange={(e) => setOfficePhone(e.target.value)}
            inputMode="tel"
            className="field"
          />
        </Field>

        <button
          type="submit"
          className="btn btn-accent btn-lg w-full"
          disabled={save.isPending || !name || !city || !person}
        >
          {save.isPending ? "Saving…" : "Register our institution"}
          {save.isPending ? null : <ArrowRightIcon aria-hidden className="h-4 w-4" />}
        </button>
      </AuthBox>
    </>
  );
}
