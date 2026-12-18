"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";

/** One bordered box holding a prefix, the input and a trailing button — the
 *  focus ring belongs to the box, so the input inside draws none of its own. */
const GROUP =
  "flex items-stretch overflow-hidden rounded-[13px] border border-line bg-surface transition-[border-color,box-shadow] focus-within:border-accent focus-within:shadow-[0_0_0_4px_var(--accent-100)]";
const INNER =
  "h-[46px] min-w-0 flex-1 border-0 bg-transparent px-3.5 text-[15.5px] font-semibold tracking-[0.02em] text-ink-1 outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-3 focus-visible:outline-none";

/**
 * The phone + password pair, shared by sign-in and sign-up.
 *
 * `autoComplete` is not decoration here. `tel-national` lets a phone fill the
 * number from the keyboard's own suggestion, and the right `current-password` /
 * `new-password` value is what makes a password manager offer to save it rather
 * than silently do nothing.
 */
export function PhoneField({
  value, onChange, disabled, error,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <div className="grid gap-0">
      <label htmlFor="phone" className="label">Mobile number</label>
      <div className={cn(GROUP, error && "border-bad")}>
        <span className="flex shrink-0 items-center gap-1.5 border-r border-line-2 bg-paper pr-3 pl-3.5 text-[15px] font-bold text-ink-2">
          <span aria-hidden>🇮🇳</span>+91
        </span>
        <input
          id="phone"
          name="phone"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 10))}
          disabled={disabled}
          required
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="10-digit mobile"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "phone-error" : undefined}
          className={INNER}
        />
      </div>
      {error ? <span id="phone-error" className="pt-1.5 text-xs font-semibold text-bad">{error}</span> : null}
    </div>
  );
}

export function PasswordField({
  value, onChange, error, label = "Password", autoComplete = "current-password", hint,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  label?: string;
  autoComplete?: "current-password" | "new-password";
  hint?: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="grid gap-0">
      <label htmlFor="password" className="label">{label}</label>
      <div className={cn(GROUP, error && "border-bad")}>
        <input
          id="password"
          name="password"
          type={shown ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          autoComplete={autoComplete}
          // A new password has a minimum the server also enforces; stating it
          // here means the browser says so before the round trip does.
          minLength={autoComplete === "new-password" ? 8 : undefined}
          placeholder={autoComplete === "new-password" ? "At least 8 characters" : "Your password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "password-error" : hint ? "password-hint" : undefined}
          className={INNER}
        />
        {/* Typing a password you cannot see, on a phone, is where most failed
            sign-ins actually come from. */}
        <button
          type="button"
          onClick={() => setShown((on) => !on)}
          aria-pressed={shown}
          className="flex shrink-0 items-center px-3.5 text-[13px] font-bold text-accent-text hover:underline focus-visible:outline-offset-[-3px]"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      {error ? <span id="password-error" className="pt-1.5 text-xs font-semibold text-bad">{error}</span> : null}
      {hint && !error ? <span id="password-hint" className="pt-1.5 text-xs leading-normal text-ink-3">{hint}</span> : null}
    </div>
  );
}
