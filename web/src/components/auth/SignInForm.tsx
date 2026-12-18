"use client";

import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "react-toastify";

import type { AuthSite } from "@/components/auth/AuthPanel";
import AuthShell, { AuthBox, AuthHead, BackLink } from "@/components/auth/AuthShell";
import { PasswordField, PhoneField } from "@/components/auth/PhoneFields";
import RoleSwitch from "@/components/auth/RoleSwitch";
import { HOME_FOR, type Role } from "@/Hooks/useSession";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";

/** What the form says it is for, which is not the same question for both sides. */
const SUB: Record<Role, string> = {
  teacher: "Sign in to see the vacancies matching your subject.",
  school: "Sign in to post a vacancy and read your applicants.",
  student: "Sign in to post what you need and answer interested teachers.",
  staff: "Use the number the office registered for you.",
};

/**
 * Sign in. A number and a password, and nothing else.
 *
 * There is no one-time code over SMS. It needed a DLT-registered sender the
 * client does not have, and a sign-in box that accepts nothing because a
 * gateway is unconfigured is worse than a password to remember.
 *
 * A forgotten password is now self-service, by a code emailed to a verified
 * address — see `/forgot`. The office can still reset one from the panel, and
 * that remains the only route for a teacher with no email address at all,
 * which here is a real and common case.
 *
 * `next` is honoured only when it is a local path. An open redirect on a sign-in
 * page is how a phishing link gets to look like it came from us.
 */
export default function SignInForm({
  initialRole, next, site,
}: {
  initialRole: Role;
  next?: string;
  site?: AuthSite;
}) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(initialRole);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const land = useCallback(
    (needsProfile: boolean, signedInAs: Role) => {
      queryClient.clear();
      if (needsProfile) {
        // The register wizard asks a teacher what they teach and a school what
        // it is. It has no third form, and a parent does not need one — their
        // profile is four fields on their own workspace. Sending them into the
        // wizard is how `?as=student` ended up on the teacher questions.
        router.replace(
          signedInAs === "student"
            ? "/student/profile"
            : `/register?as=${signedInAs}&step=profile`,
        );
        return;
      }
      const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
      router.replace(safe ?? HOME_FOR[signedInAs]);
    },
    [next, router],
  );

  const signIn = useMutation({
    mutationFn: () => ApiController.signInWithPassword(phone, password, role),
    onSuccess: (data) => land(data.needs_profile, data.role),
    onError: (error: unknown) => {
      if (error instanceof ClientError && error.errors) {
        setErrors(error.errors);
        return;
      }
      toast.error(error instanceof Error ? error.message : "That didn't work. Try again.");
    },
  });

  return (
    <AuthShell role={role} site={site}>
      <BackLink />

      <AuthHead
        brand={site?.brand}
        title={role === "staff" ? "Office sign-in" : "Welcome back"}
        sub={SUB[role]}
      />

      {role !== "staff" ? (
        <RoleSwitch
          value={role}
          onChange={(nextRole) => {
            setRole(nextRole);
            setErrors({});
          }}
        />
      ) : null}

      <AuthBox
        onSubmit={(event) => {
          event.preventDefault();
          signIn.mutate();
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
          autoComplete="current-password"
        />
        <button
          type="submit"
          className="btn btn-accent btn-lg mt-1 w-full"
          disabled={signIn.isPending || phone.length !== 10 || !password}
        >
          {signIn.isPending ? "Signing you in…" : "Sign in"}
          {signIn.isPending ? null : <ArrowRightIcon aria-hidden className="h-4 w-4" />}
        </button>
        <p className="text-center text-[12.5px] leading-normal text-ink-3">
          <Link href={`/forgot?as=${role}`} className="font-bold text-accent hover:underline">
            Forgotten your password?
          </Link>{" "}
          We will email you a code. No email on your account? Call the
          office and they will set a new one while you are on the phone.
        </p>
      </AuthBox>

      {role !== "staff" ? (
        <p className="text-center text-[14.5px] text-ink-3">
          New here?{" "}
          <Link href={`/register?as=${role}`} className="font-bold text-accent hover:underline">
            Create an account
          </Link>
        </p>
      ) : null}
    </AuthShell>
  );
}
