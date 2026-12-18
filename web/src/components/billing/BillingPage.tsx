"use client";

import { CheckIcon, CreditCardIcon, DocumentTextIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { loadRazorpay } from "@/components/billing/razorpay";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { Order, Plan, PlanAudience, PlanState } from "@/networking/types";

/**
 * Paying, and what has been paid. One component, both workspaces.
 *
 * A teacher's plans and an institution's are the same screen against a
 * different `audience` — the backend decides which rows exist and this decides
 * nothing, which is why there is one file and not two that drift.
 *
 * ## What this screen is NOT allowed to believe
 *
 * Razorpay's widget calls `handler` with a signature and we post it to
 * `/v1/pay/verify`. That call is a *report*, not proof: the server re-asks
 * Razorpay what actually happened before it settles anything, and the webhook
 * settles it independently a moment later. So a failure here does not mean the
 * money did not move — it means we could not confirm it yet, and the wording
 * below says exactly that rather than telling someone their successful payment
 * failed.
 */
export default function BillingPage({ role }: { role: PlanAudience }) {
  const [busy, setBusy] = useState<string | null>(null);

  const plans = useQuery({
    queryKey: ["plans", role],
    queryFn: () => ApiController.getPlans(role),
    staleTime: 5 * 60 * 1000,
  });

  const orders = useQuery({
    queryKey: ["pay", "orders"],
    queryFn: ApiController.getMyOrders,
  });

  const me = useQuery({ queryKey: ["pay", "me"], queryFn: ApiController.getMyPlan });

  const verify = useMutation({
    mutationFn: ApiController.verifyPayment,
    onSuccess: async (order: Order) => {
      toast.success(`Payment received. Receipt ${order.receipt_no}.`);
      await queryClient.invalidateQueries({ queryKey: ["pay", "orders"] });
    },
    onError: (error: unknown) => {
      // Deliberately not "your payment failed". If the webhook has not landed
      // yet the money may well have moved, and the row will flip to paid on its
      // own within moments.
      toast.info(
        error instanceof ClientError || error instanceof Error
          ? error.message
          : "We could not confirm that payment yet. It will update shortly.",
      );
      queryClient.invalidateQueries({ queryKey: ["pay", "orders"] });
    },
  });

  const pay = async (plan: Plan) => {
    setBusy(plan.code);
    try {
      // Order first, script second. If the server refuses — payments switched
      // off, plan withdrawn — the user is told before a third-party widget
      // appears over the page.
      const intent = await ApiController.createOrder(plan.code);
      await loadRazorpay();

      const Razorpay = window.Razorpay;
      if (!Razorpay) throw new Error("Could not open the payment window.");

      new Razorpay({
        key: intent.key_id,
        amount: intent.amount_paise,
        currency: intent.currency,
        order_id: intent.razorpay_order_id,
        name: plan.name,
        description: plan.description || undefined,
        prefill: {
          name: intent.name || undefined,
          email: intent.email || undefined,
          contact: intent.phone || undefined,
        },
        theme: { color: "#F0682B" },
        handler: (response) => {
          setBusy(null);
          verify.mutate(response);
        },
        modal: {
          // Closing the widget is not an error and must not leave a button
          // spinning for ever. The order stays in `created`, which is the
          // honest record of someone who opened checkout and thought better.
          ondismiss: () => setBusy(null),
        },
      }).open();
    } catch (error) {
      setBusy(null);
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message
          : "Could not start that payment.",
      );
    }
  };

  const rows = orders.data?.results ?? [];
  const current = me.data?.subscribed ? me.data.plan_code : "";

  return (
    <>
      <PageHeader
        title="Payments"
        sub={
          role === "teacher"
            ? "Your plan decides how many people you can connect with. Applying for vacancies is always free."
            : undefined
        }
      />

      {me.data ? <CurrentPlan data={me.data} /> : null}

      <QueryState isLoading={plans.isLoading} error={plans.error}>
        {(plans.data ?? []).length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(plans.data ?? []).map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                current={plan.code === current}
                busy={busy === plan.code}
                disabled={busy !== null || verify.isPending}
                onPay={() => pay(plan)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CreditCardIcon}
            title="Nothing to pay for"
            hint="There is nothing on your account to pay for at the moment. If you were expecting a fee here, call the office."
          />
        )}
      </QueryState>

      <section className="card overflow-hidden">
        <div className="px-5 pt-[18px] pb-3">
          <h2 className="font-sans text-[15.5px] font-bold tracking-normal text-ink-1">Your payments</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-3">
            Every attempt is listed, including ones that did not go through.
            Receipts are emailed as soon as a payment clears.
          </p>
        </div>

        <QueryState isLoading={orders.isLoading} error={orders.error}>
          {rows.length ? (
            <div className="border-t border-line">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Receipt</th>
                    <th>Date</th>
                    <th>Method</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((order) => (
                    <tr key={order.id}>
                      <td className="font-bold text-ink-1">{order.plan_name}</td>
                      <td data-label="Receipt" className="text-ink-3">{order.receipt_no || "No receipt — not paid"}</td>
                      <td data-label="Date" className="tabular-nums">
                        {new Date(order.paid_at ?? order.created_at).toLocaleDateString("en-IN", {
                          day: "numeric", month: "short", year: "numeric",
                        })}
                      </td>
                      <td data-label="Method">{order.method ? order.method.toUpperCase() : "—"}</td>
                      <td data-label="Amount" className="font-bold tabular-nums min-[760px]:text-right">₹{order.amount_rupees}</td>
                      <td data-label="Status"><StatusChip status={order.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              bare
              icon={DocumentTextIcon}
              title="Nothing yet"
              hint="Payments you make will be listed here with their receipt numbers."
            />
          )}
        </QueryState>
      </section>
    </>
  );
}

/** What a plan buys, as the short lines a person compares plans by. */
function features(plan: Plan): string[] {
  const lines: string[] = [];
  if (plan.grants_days) lines.push(`${plan.grants_days} days`);
  if (plan.grants_vacancies) lines.push(`${plan.grants_vacancies} vacancies`);
  if (plan.unlimited_interests) lines.push("Unlimited connections");
  else if (plan.grants_interests) lines.push(`${plan.grants_interests} connections`);
  if (plan.verifies_account) lines.push("Account verified");
  lines.push(plan.interval === "monthly" ? "Every month" : plan.interval === "yearly" ? "Every year" : "One-time");
  return lines;
}

function PlanCard({
  plan, current, busy, disabled, onPay,
}: {
  plan: Plan;
  current: boolean;
  busy: boolean;
  disabled: boolean;
  onPay: () => void;
}) {
  const per = plan.interval === "monthly" ? "a month" : plan.interval === "yearly" ? "a year" : "one-time";
  return (
    <section
      className={cn(
        "relative flex flex-col gap-4 rounded-3xl border p-6",
        current ? "border-transparent bg-deep text-white shadow-[var(--shadow-card)]" : "border-line bg-surface",
      )}
    >
      {current ? (
        <span className="absolute -top-3 right-5 rounded-full bg-accent px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.06em] text-white">
          Your plan
        </span>
      ) : null}
      <h2
        className={cn(
          "font-sans text-[13px] font-bold uppercase tracking-[0.1em]",
          current ? "text-[color-mix(in_oklab,var(--accent)_70%,#fff)]" : "text-ink-3",
        )}
      >
        {plan.name}
      </h2>
      <p className="font-display text-[44px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
        ₹{plan.amount_rupees}
        <small className={cn("ml-1 font-sans text-sm font-semibold tracking-normal", current ? "text-white/60" : "text-ink-3")}>
          {per}
        </small>
      </p>
      {plan.description ? (
        <p className={cn("text-sm", current ? "text-white/80" : "text-ink-2")}>{plan.description}</p>
      ) : null}
      <ul className="grid gap-2.5 text-sm">
        {features(plan).map((line) => (
          <li key={line} className="flex items-start gap-2.5">
            <CheckIcon
              aria-hidden
              className={cn("mt-px h-[18px] w-[18px] shrink-0", current ? "text-[color-mix(in_oklab,var(--accent)_70%,#fff)]" : "text-ok")}
            />
            {line}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onPay} disabled={disabled} className="btn btn-accent mt-auto w-full">
        {busy ? "Opening…" : "Pay now"}
      </button>
    </section>
  );
}

/** One place that decides what each status looks like, so the payer's screen
 *  and the office's cannot disagree about what "refunded" is coloured. */
export function StatusChip({ status }: { status: Order["status"] }) {
  const LABEL: Record<Order["status"], string> = {
    created: "Awaiting payment",
    paid: "Paid",
    failed: "Did not go through",
    refunded: "Refunded",
  };
  return (
    <span
      className={cn(
        "chip chip-dot",
        status === "paid" && "chip-ok",
        status === "failed" && "chip-bad",
        status === "created" && "chip-warn",
      )}
    >
      {LABEL[status]}
    </span>
  );
}


/**
 * What this account has already bought, and what is left of it.
 *
 * Renders nothing at all when `gated` is false. That is the point: with no
 * plan on sale for this audience, nothing is being withheld, and a card
 * announcing "0 connections remaining" would be a paywall we are not actually
 * enforcing — see `payments/access.py`.
 */
function CurrentPlan({ data }: { data: PlanState }) {
  if (!data.gated) return null;

  const left = data.unlimited_interests ? "Unlimited" : data.interests_left ?? 0;
  const expires = data.expires_at
    ? new Date(data.expires_at).toLocaleDateString(undefined, {
      day: "numeric", month: "long", year: "numeric",
    })
    : null;

  return (
    <section
      className={cn(
        "card flex flex-wrap items-center gap-5 p-[22px]",
        data.subscribed && "border-[color-mix(in_oklab,var(--ok)_25%,transparent)] bg-ok-soft",
      )}
    >
      <div className="min-w-0 flex-1 basis-60">
        <p className="section-label">Your plan</p>
        <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight text-ink-1">
          {data.subscribed ? data.plan_name : "No plan yet"}
        </h2>
        <p className="mt-1 text-ink-2">
          {data.subscribed
            ? expires
              ? `Active until ${expires}.`
              : "Active."
            : "Choose one below to start connecting with people here."}
        </p>
        {data.subscribed && data.account_verified ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="chip chip-dot chip-ok">Account verified</span>
            {data.interests_used ? (
              <span className="chip chip-outline tabular-nums">{data.interests_used} used so far</span>
            ) : null}
          </div>
        ) : null}
      </div>
      {data.subscribed ? (
        <div className="text-right">
          <p className="font-display text-[52px] font-semibold leading-none tracking-[-0.03em] text-ink-1 tabular-nums">
            {left}
          </p>
          <p className="mt-1 text-[13px] font-semibold text-ink-3">
            {data.unlimited_interests ? "connections" : "connections left"}
          </p>
        </div>
      ) : null}
    </section>
  );
}
