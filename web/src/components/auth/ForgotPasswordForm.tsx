"use client";

import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";

import type { AuthSite } from "@/components/auth/AuthPanel";
import AuthShell, { AuthBox, AuthHead, BackLink, Steps } from "@/components/auth/AuthShell";
import { PasswordField } from "@/components/auth/PhoneFields";
import Field from "@/components/common/Field";
import { type Role } from "@/Hooks/useSession";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";

/**
 * "I have forgotten my password."
 *
 * Two steps on one page, because the second one needs the first one's answer
 * and a route change would lose the address they typed.
 *
 *   1. An email address  →  a six-digit code is posted to it
 *   2. The code + a new password  →  signed out everywhere, sign in again
 *
 * ## The thing not to 'improve'
 *
 * Step one says the same sentence whether or not the address is on an account.
 * That is not vagueness to be tidied up later — any difference between the two
 * cases turns this form into a way to ask which addresses hold accounts, one
 * submission at a time, and the accounts here belong to people looking for
 * work. The server answers identically too; adding a branch on this side would
 * leak what the server is careful not to.
 *
 * The office can still reset a password from the panel. That remains the only
 * route for a teacher who has no email address at all, which is a real and
 * common case here — hence the line pointing at it.
 */
export default function ForgotPasswordForm({ role = "teacher", site }: { role?: Role; site?: AuthSite }) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const message = (error: unknown, fallback: string) => {
    if (error instanceof ClientError && error.errors) {
      setErrors(error.errors);
      return;
    }
    toast.error(error instanceof Error ? error.message : fallback);
  };

  const ask = useMutation({
    mutationFn: () => ApiController.forgotPassword(email),
    // Always advances, because the server always succeeds. Stopping here on
    // "no such account" is exactly the leak the endpoint avoids.
    onSuccess: () => {
      setStep("code");
      setErrors({});
    },
    onError: (error: unknown) => message(error, "That didn't work. Try again."),
  });

  const reset = useMutation({
    mutationFn: () => ApiController.resetPasswordWithCode(email, code, password),
    onSuccess: () => {
      toast.success("Password changed. Sign in with the new one.");
      router.replace(`/login?as=${role}`);
    },
    onError: (error: unknown) => message(error, "That code did not work."),
  });

  return (
    <AuthShell role={role} site={site}>
      <BackLink />

      <AuthHead
        brand={site?.brand}
        title={step === "email" ? "Forgotten password" : "Check your email"}
        sub={
          step === "email" ? (
            "Tell us the email address on your account and we will send a code to it."
          ) : (
            <>
              We have sent a six-digit code to <b className="font-bold break-all text-ink-1">{email}</b>.
              It works for ten minutes.
            </>
          )
        }
      />

      <Steps steps={["Your email", "The code and a new password"]} current={step === "email" ? 0 : 1} />

      {step === "email" ? (
        <AuthBox
          onSubmit={(event) => {
            event.preventDefault();
            ask.mutate();
          }}
        >
          <Field label="Email address" error={errors.email}>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrors({});
              }}
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="field h-[46px]"
            />
          </Field>
          <button
            type="submit"
            className="btn btn-accent btn-lg mt-1 w-full"
            disabled={ask.isPending || !email.includes("@")}
          >
            {ask.isPending ? "Sending…" : "Send me a code"}
            {ask.isPending ? null : <ArrowRightIcon aria-hidden className="h-4 w-4" />}
          </button>
        </AuthBox>
      ) : (
        <AuthBox
          onSubmit={(event) => {
            event.preventDefault();
            reset.mutate();
          }}
        >
          <Field label="The six-digit code" error={errors.code}>
            <input
              id="code"
              name="code"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                setErrors({});
              }}
              required
              inputMode="numeric"
              // Lets iOS and Android offer the code straight from the
              // notification instead of making them switch apps to read it.
              autoComplete="one-time-code"
              placeholder="000000"
              className="field h-[58px] text-center font-display text-2xl font-semibold tracking-[0.45em] tabular-nums"
            />
          </Field>

          <PasswordField
            value={password}
            onChange={(value) => {
              setPassword(value);
              setErrors({});
            }}
            error={errors.new_password}
            label="New password"
            autoComplete="new-password"
            hint="At least 8 characters."
          />

          <button
            type="submit"
            className="btn btn-accent btn-lg mt-1 w-full"
            disabled={reset.isPending || code.length !== 6 || password.length < 8}
          >
            {reset.isPending ? "Saving…" : "Set my new password"}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setCode("");
                setErrors({});
              }}
              className="font-bold text-ink-3 hover:text-ink-1"
            >
              Wrong address?
            </button>
            <span className="text-ink-3">
              Nothing arrived?{" "}
              <button
                type="button"
                onClick={() => ask.mutate()}
                disabled={ask.isPending}
                className="font-bold text-accent hover:underline disabled:opacity-50"
              >
                {ask.isPending ? "Sending…" : "Send it again"}
              </button>
            </span>
          </div>
        </AuthBox>
      )}

      <p className="text-center text-[12.5px] leading-normal text-ink-3">
        No email address on your account? Call the office and they will set a
        new password for you while you are on the phone.
      </p>
      <p className="text-center text-[14.5px]">
        <Link href={`/login?as=${role}`} className="font-bold text-accent hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
