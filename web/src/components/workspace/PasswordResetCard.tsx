"use client";

import { KeyIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import type { PasswordReset } from "@/networking/types";

/**
 * "I can't get into my account."
 *
 * The whole password-recovery path, because there is no SMS gateway and so no
 * self-service "forgot password" to send anyone to. A teacher rings, whoever
 * picks up confirms who they are the same way they already do for certificates,
 * and reads out what appears here.
 *
 * The password is shown once. It is hashed on the way in, so the office cannot
 * look it up afterwards — pressing the button again mints a different one. That
 * is stated on the card rather than left to be discovered.
 */
export default function PasswordResetCard() {
  const [phone, setPhone] = useState("");
  const [issued, setIssued] = useState<PasswordReset | null>(null);

  const reset = useMutation({
    mutationFn: () => ApiController.resetUserPassword(phone),
    onSuccess: (data) => setIssued(data),
    onError: (error: unknown) =>
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message
          : "That didn't work.",
      ),
  });

  return (
    <section className="card flex flex-col gap-4 p-5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-surface-2 text-ink-2">
          <KeyIcon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-[1.15rem] font-semibold text-ink-1">Reset a password</h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ink-2">
            For a teacher or institution locked out of their account. Check who you
            are speaking to before you read the new one out.
          </p>
        </div>
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setIssued(null);
          reset.mutate();
        }}
      >
        <div>
          <label htmlFor="reset-phone" className="label">Their mobile number</label>
          <div className="flex items-stretch overflow-hidden rounded-[13px] border border-line bg-surface focus-within:border-accent focus-within:shadow-[0_0_0_4px_var(--accent-100)]">
            <span aria-hidden className="grid place-items-center border-r border-line bg-surface-2 px-3 text-sm font-semibold text-ink-2">
              +91
            </span>
            <input
              id="reset-phone"
              name="reset-phone"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
                setIssued(null);
              }}
              inputMode="numeric"
              autoComplete="off"
              placeholder="10-digit mobile"
              className="min-w-0 flex-1 bg-transparent px-3.5 py-[0.72rem] text-[0.94rem] font-medium tabular-nums text-ink-1 outline-none placeholder:font-normal placeholder:text-ink-3"
            />
          </div>
        </div>
        <button
          type="submit"
          className="btn btn-deep w-full"
          disabled={reset.isPending || phone.length !== 10}
        >
          {reset.isPending ? "Working…" : "Set a new password"}
        </button>
      </form>

      {issued ? (
        <div className="banner banner-ok flex-col gap-2" role="status">
          <p className="text-sm font-bold text-ink-1">
            {issued.name || issued.phone} — read this out now
          </p>
          <p className="font-display text-[2rem] leading-none font-semibold tracking-[0.12em] break-all text-ok tabular-nums">
            {issued.temporary_password}
          </p>
          <p className="text-[12.5px] leading-relaxed text-ink-2">
            It is not shown again and cannot be looked up — pressing the button
            again makes a different one. They were signed out everywhere, and
            they can change it from their own profile once they are back in.
          </p>
        </div>
      ) : null}
    </section>
  );
}
