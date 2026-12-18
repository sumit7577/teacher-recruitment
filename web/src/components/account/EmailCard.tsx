"use client";

import { EnvelopeIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import Field from "@/components/common/Field";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";

/**
 * The email address on your account, and proving it is yours.
 *
 * This card is what makes `/forgot` usable at all. A password reset is only
 * ever sent to an address somebody has proved they can read — an unverified
 * one may be a typo for a stranger's mailbox, and mailing a reset code there
 * hands that stranger the account. So until an address is confirmed here,
 * forgotten passwords stay an office telephone call.
 *
 * Shown on every workspace's profile. A teacher's address and an institution's
 * are the same column on the same `User` row; `School.office_email` is a
 * different thing entirely (where applicants should write), and is edited on
 * the institution profile form.
 */
export default function EmailCard() {
  const me = useQuery({ queryKey: ["me"], queryFn: ApiController.getMe });

  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);

  const current = me.data?.email ?? "";
  const verified = Boolean(me.data?.email_verified_at);

  const say = (error: unknown, fallback: string) =>
    toast.error(
      error instanceof ClientError || error instanceof Error ? error.message : fallback,
    );

  const request = useMutation({
    mutationFn: () => ApiController.requestEmailCode(email),
    onSuccess: () => {
      setSent(true);
      toast.success(`Code sent to ${email}.`);
    },
    onError: (error) => say(error, "We could not send that code."),
  });

  const confirm = useMutation({
    mutationFn: () => ApiController.verifyEmail(email, code),
    onSuccess: async () => {
      toast.success("Email confirmed.");
      setEditing(false);
      setSent(false);
      setCode("");
      // The address and its verified stamp both live on `me`, and the header
      // reads the same query — invalidate rather than patching it by hand.
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error) => say(error, "That code did not work."),
  });

  const start = () => {
    setEmail(current);
    setCode("");
    setSent(false);
    setEditing(true);
  };

  return (
    <section className="card min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-5 pt-[18px]">
        <div className="min-w-0">
          <h2 className="font-sans text-[15.5px] font-bold leading-snug tracking-normal text-ink-1">Email address</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-3">
            {verified
              ? "Used for receipts, alerts, and resetting your password."
              : "Confirm it and you can reset your own password without calling the office."}
          </p>
        </div>
        {current ? (
          <span className={verified ? "chip chip-dot chip-ok" : "chip chip-dot chip-warn"}>
            {verified ? "Confirmed" : "Not confirmed"}
          </span>
        ) : null}
      </div>

      <div className="px-5 pt-4 pb-5">
        {!editing ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2.5">
              <EnvelopeIcon aria-hidden className="h-5 w-5 shrink-0 text-ink-3" />
              <span className={current ? "min-w-0 break-all font-bold text-ink-1" : "text-ink-3"}>
                {current || "No email address yet"}
              </span>
            </span>
            <button type="button" onClick={start} className="btn btn-outline btn-sm shrink-0">
              {current ? (verified ? "Change it" : "Confirm it") : "Add one"}
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            <Field label="Email address">
              <input
                id="account-email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  // Changing the address invalidates a code sent to the old one.
                  setSent(false);
                  setCode("");
                }}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="field"
              />
            </Field>

            {sent ? (
              <Field label="The six-digit code we sent">
                <input
                  id="account-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  className="field max-w-xs text-center font-display text-xl font-semibold tracking-[0.4em] tabular-nums"
                />
              </Field>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {!sent ? (
                <button
                  type="button"
                  onClick={() => request.mutate()}
                  disabled={request.isPending || !email.includes("@")}
                  className="btn btn-accent btn-sm"
                >
                  {request.isPending ? "Sending…" : "Send me a code"}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => confirm.mutate()}
                    disabled={confirm.isPending || code.length !== 6}
                    className="btn btn-accent btn-sm"
                  >
                    {confirm.isPending ? "Checking…" : "Confirm this address"}
                  </button>
                  <button
                    type="button"
                    onClick={() => request.mutate()}
                    disabled={request.isPending}
                    className="btn btn-ghost btn-sm"
                  >
                    Send it again
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="btn btn-ghost btn-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
