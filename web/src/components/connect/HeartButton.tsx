"use client";

import { HeartIcon } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolidIcon } from "@heroicons/react/24/solid";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { cn } from "@/lib/cn";

/**
 * The heart from section 9, wherever a profile or a listing is shown.
 *
 * Deliberately NOT a toggle. A heart that un-sends looks like a like button,
 * and this is a request a person on the other end has already been notified
 * about and may be in the middle of answering — quietly retracting it from
 * under them is worse than leaving it. Withdrawing is possible, from the
 * interest list, where it is a deliberate act rather than a mis-tap.
 *
 * The server is idempotent on a second tap, so a double-tap is harmless and
 * reports success rather than an error that would read as a bug.
 *
 * A pill rather than the round `.heart` toggle for the same reason: it says
 * what it does ("Interested"), and once sent it settles into a quiet ghost
 * "Interest sent" that cannot be pressed again.
 */
export default function HeartButton({
  toUser, context = "profile", contextId = "", label = "I'm interested", size = "sm", className,
}: {
  toUser: string;
  context?: "profile" | "vacancy" | "tuition";
  contextId?: string;
  label?: string;
  /** `sm` on a card, `md` beside other full-size buttons (a drawer footer). */
  size?: "sm" | "md";
  className?: string;
}) {
  const [sent, setSent] = useState(false);

  const send = useMutation({
    mutationFn: () =>
      ApiController.sendInterest({ to_user: toUser, context, context_id: contextId }),
    onSuccess: () => {
      setSent(true);
      toast.success("Interest sent. You can message once they accept.");
    },
    onError: (error: unknown) =>
      // The server refuses for reasons it will not always explain — a block,
      // or a guardian who has not consented. Show its wording, not ours.
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message : "That didn't work.",
      ),
  });

  const Icon = sent ? HeartSolidIcon : HeartIcon;

  return (
    <button
      type="button"
      onClick={() => send.mutate()}
      disabled={send.isPending || sent}
      aria-label={label}
      className={cn(
        "btn shrink-0",
        size === "sm" && "btn-sm",
        sent ? "btn-ghost text-accent-text disabled:opacity-100" : "btn-accent",
        className,
      )}
    >
      <Icon aria-hidden className={cn("h-4 w-4", send.isPending && "animate-pulse")} />
      {send.isPending ? "Sending…" : sent ? "Interest sent" : label}
    </button>
  );
}
