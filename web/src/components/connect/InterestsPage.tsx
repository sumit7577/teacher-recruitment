"use client";

import { ChatBubbleLeftRightIcon, CheckIcon, HeartIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import EmptyState from "@/components/common/EmptyState";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { InterestResp } from "@/networking/types";

type Box = "received" | "sent";
type Action = "accept" | "reject" | "withdraw";

const STATUS_TONE: Record<InterestResp["status"], string> = {
  pending: "chip-warn",
  accepted: "chip-ok",
  rejected: "chip-bad",
  withdrawn: "",
};

/**
 * Interest requests, both directions. One component, every workspace.
 *
 * A teacher, an institution and a parent all see the same two lists with the
 * two sides swapped, so this is one file rather than three that drift. `base`
 * is only used to build the link into the right workspace's message thread —
 * nothing else here varies by role, and nothing should.
 *
 * Accepting opens a conversation; that is the whole mechanic (section 9 feeds
 * section 12). The server is the one that decides whether a person may be
 * contacted at all, and it re-checks on accept, because a block may have gone
 * up or a guardian's consent may have lapsed since the heart was tapped.
 */
export default function InterestsPage({ base }: { base: string }) {
  const [box, setBox] = useState<Box>("received");
  const [withdrawing, setWithdrawing] = useState<InterestResp | null>(null);
  const cancelWithdraw = useCallback(() => setWithdrawing(null), []);
  const router = useRouter();

  const interests = useQuery({
    queryKey: ["connect", "interests", box],
    queryFn: () => ApiController.getInterests(box),
  });
  // The other box, for the count on its tab. Same key the box itself uses, so
  // switching tabs reads the cache rather than waiting on a second request.
  const other: Box = box === "received" ? "sent" : "received";
  const otherList = useQuery({
    queryKey: ["connect", "interests", other],
    queryFn: () => ApiController.getInterests(other),
  });
  const received = box === "received" ? interests.data : otherList.data;
  const sent = box === "sent" ? interests.data : otherList.data;

  // Clear the badge once the list has actually been looked at.
  useEffect(() => {
    if (box === "received" && interests.data) {
      ApiController.markInterestsSeen().catch(() => {});
    }
  }, [box, interests.data]);

  const respond = useMutation({
    mutationFn: ({ id, action }: { id: string; action: Action }) =>
      ApiController.respondToInterest(id, action),
    onSuccess: async (_data, variables) => {
      toast.success(
        variables.action === "accept" ? "Accepted — you can message each other now."
          : variables.action === "reject" ? "Declined." : "Withdrawn.",
      );
      setWithdrawing(null);
      await queryClient.invalidateQueries({ queryKey: ["connect"] });
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message : "That didn't work.",
      ),
  });

  const rows = interests.data?.results ?? [];
  const waiting = (received?.results ?? []).filter((row) => row.status === "pending").length;

  return (
    <>
      <PageHeader
        title="Interest"
        sub="Nobody can message anybody until both sides agree. Accept, and a conversation opens."
      />

      <section className="card overflow-hidden">
        <div className="border-b border-line-2 px-4 py-3 sm:px-5">
          <Segmented<Box>
            label="Which interest requests"
            value={box}
            onChange={setBox}
            options={[
              { value: "received", label: "Received", count: waiting || null },
              { value: "sent", label: "Sent", count: sent?.count ?? null },
            ]}
          />
        </div>

        <QueryState isLoading={interests.isLoading} error={interests.error}>
          {rows.length ? (
            <ul>
              {rows.map((row) => (
                <InterestRow
                  key={row.id}
                  interest={row}
                  busy={respond.isPending}
                  onRespond={(action) =>
                    action === "withdraw" ? setWithdrawing(row) : respond.mutate({ id: row.id, action })
                  }
                  onOpen={() => router.push(`${base}/messages?thread=${row.thread_id}`)}
                />
              ))}
            </ul>
          ) : (
            <EmptyState
              bare
              icon={HeartIcon}
              title={box === "received" ? "No interest yet" : "You have not sent any"}
              hint={
                box === "received"
                  ? "When somebody taps the heart on your profile, it lands here and you decide."
                  : "Tap the heart on a profile or a listing and it will show here until they answer."
              }
            />
          )}
        </QueryState>
      </section>

      {withdrawing ? (
        <ConfirmDialog
          title="Withdraw this interest?"
          body={`${withdrawing.person.name} will no longer see it. You can send another later from their profile or listing.`}
          confirmLabel="Withdraw"
          busy={respond.isPending}
          onCancel={cancelWithdraw}
          onConfirm={() => respond.mutate({ id: withdrawing.id, action: "withdraw" })}
        />
      ) : null}
    </>
  );
}

function InterestRow({
  interest, busy, onRespond, onOpen,
}: {
  interest: InterestResp;
  busy: boolean;
  onRespond: (action: Action) => void;
  onOpen: () => void;
}) {
  const received = interest.direction === "received";
  const pending = interest.status === "pending";
  const date = new Date(interest.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <li className="flex items-start gap-3.5 border-t border-line-2 px-4 py-4 first:border-t-0 sm:px-5">
      <Avatar name={interest.person.name} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <div className="min-w-0">
            <p className="truncate text-[14.5px] font-bold text-ink-1">{interest.person.name}</p>
            <p className="mt-0.5 text-[13px] text-ink-3">
              {interest.context_label} · <span className="tabular-nums">{date}</span>
            </p>
          </div>
          <span className={cn("chip chip-dot shrink-0", STATUS_TONE[interest.status])}>
            {interest.status_label}
          </span>
        </div>

        {interest.message ? (
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">&ldquo;{interest.message}&rdquo;</p>
        ) : null}

        {pending || interest.thread_id ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {received && pending ? (
              <>
                <button
                  type="button"
                  onClick={() => onRespond("accept")}
                  disabled={busy}
                  className="btn btn-accent btn-sm"
                >
                  <CheckIcon aria-hidden className="h-4 w-4" />
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => onRespond("reject")}
                  disabled={busy}
                  className="btn btn-outline btn-sm"
                >
                  Decline
                </button>
              </>
            ) : null}

            {!received && pending ? (
              <button
                type="button"
                onClick={() => onRespond("withdraw")}
                disabled={busy}
                className="btn btn-outline btn-sm"
              >
                Withdraw
              </button>
            ) : null}

            {/* The thread id is present only once accepted, which is exactly what
                "there is no conversation yet" looks like on the wire. */}
            {interest.thread_id ? (
              <button type="button" onClick={onOpen} className="btn btn-deep btn-sm">
                <ChatBubbleLeftRightIcon aria-hidden className="h-4 w-4" />
                Open the conversation
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}
