"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "react-toastify";

import { StatusChip } from "@/components/billing/BillingPage";
import Avatar from "@/components/common/Avatar";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import Field from "@/components/common/Field";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { OrderPanel } from "@/networking/types";

import { SearchField, TableCard, Toolbar } from "../_components/office";

/**
 * The ledger. Every attempt to pay, successful or not.
 *
 * Failed and abandoned rows are shown on purpose and are not noise: when
 * someone telephones to say they paid and it is not showing, the row that
 * answers the question is almost always a `failed` one with the bank's own
 * wording in it. That wording is staff-only — the payer's screen never shows
 * it, which is why this page exists rather than reusing theirs.
 */
type Tab = "" | "paid" | "created" | "failed" | "refunded";

const TABS: { value: Tab; label: string }[] = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "created", label: "Awaiting" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

export default function PanelPayments() {
  const [status, setStatus] = useState<Tab>("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [refunding, setRefunding] = useState<OrderPanel | null>(null);
  const closeRefund = useCallback(() => setRefunding(null), []);

  const payments = useQuery({
    queryKey: ["panel", "payments", { status, q, page }],
    queryFn: () => ApiController.panelPayments({ ...(status ? { status } : {}), ...(q ? { q } : {}), page }),
  });

  const rows = payments.data?.results ?? [];
  const takenPaise = rows
    .filter((row) => row.status === "paid")
    .reduce((sum, row) => sum + row.amount_paise - row.refunded_paise, 0);

  return (
    <>
      <PageHeader title="Payments" sub="Every checkout, whether or not it finished." />

      <div className="flex flex-col gap-4">
        <Segmented
          label="Status"
          options={TABS.map((tab) => ({ ...tab, count: tab.value === status ? payments.data?.count : null }))}
          value={status}
          onChange={(value) => { setStatus(value); setPage(1); }}
        />
        <Toolbar className="justify-between">
          <SearchField
            value={q}
            onChange={(value) => { setQ(value); setPage(1); }}
            placeholder="Receipt number or mobile"
            label="Search payments"
          />
          {/* Net of refunds, and only for the page on screen — this is a reading
              aid for whoever is looking at these rows, not an accounting total.
              The real figure comes out of Razorpay's own settlement report. */}
          {takenPaise > 0 ? (
            <p className="text-sm text-ink-2">
              <b className="font-display text-lg font-semibold text-ink-1 tabular-nums">{rupees(takenPaise)}</b>{" "}
              on this page, after refunds
            </p>
          ) : null}
        </Toolbar>
      </div>

      <QueryState
        isLoading={payments.isLoading}
        error={payments.error}
        isEmpty={rows.length === 0}
        emptyTitle="No payments"
        emptyHint="Nothing matches that. Payments appear here the moment someone opens a checkout, whether or not they finish it."
      >
        <TableCard>
          <table className="tbl">
            <thead>
              <tr>
                <th>Who</th>
                <th>Plan</th>
                <th>Receipt</th>
                <th className="text-right">Amount</th>
                <th>Status</th>
                <th><span className="sr-only">Refund</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => (
                <PaymentRow key={order.id} order={order} onRefund={() => setRefunding(order)} />
              ))}
            </tbody>
          </table>
        </TableCard>
        <Pager page={page} count={payments.data?.count ?? 0} onChange={setPage} />
      </QueryState>

      {refunding ? <RefundDialog order={refunding} onClose={closeRefund} /> : null}
    </>
  );
}

function PaymentRow({ order, onRefund }: { order: OrderPanel; onRefund: () => void }) {
  const left = order.amount_paise - order.refunded_paise;
  const refundable = order.status === "paid" && left > 0;
  const name = order.user_name || "Unnamed";

  return (
    <tr>
      <td>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={name} size="sm" />
          <div className="min-w-0">
            <span className="block font-bold text-ink-1">{name}</span>
            <span className="block text-[12.5px] text-ink-3 tabular-nums">+91 {order.user_phone}</span>
          </div>
        </div>
      </td>
      <td data-label="Plan">{order.plan_name}</td>
      <td data-label="Receipt">
        <span className="min-w-0 text-right min-[760px]:text-left">
          <span className={order.receipt_no ? "block font-semibold text-ink-1 tabular-nums" : "block text-ink-3"}>
            {order.receipt_no || "No receipt"}
          </span>
          <span className="block text-[12.5px] text-ink-3 tabular-nums">
            {order.paid_at
              ? new Date(order.paid_at).toLocaleString("en-IN", {
                  day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
                })
              : `opened ${new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
            {order.method ? ` · ${order.method.toUpperCase()}` : ""}
          </span>
          {/* Razorpay's own words. Staff only — this is the line that answers
              "I definitely paid" on the telephone. */}
          {order.failure_reason ? (
            <span className="block text-[12.5px] font-semibold text-bad">{order.failure_reason}</span>
          ) : null}
          {order.refunded_paise > 0 ? (
            <span className="block text-[12.5px] text-ink-3">
              {rupees(order.refunded_paise)} refunded
              {order.refunded_by_name ? ` by ${order.refunded_by_name}` : ""}
              {order.refund_reason ? ` — ${order.refund_reason}` : ""}
            </span>
          ) : null}
        </span>
      </td>
      <td data-label="Amount" className="min-[760px]:text-right">
        <b className="font-display text-[1.05rem] font-semibold text-ink-1 tabular-nums">₹{order.amount_rupees}</b>
      </td>
      <td data-label="Status">
        <StatusChip status={order.status} />
      </td>
      <td className="min-[760px]:text-right">
        {refundable ? (
          <button type="button" onClick={onRefund} className="btn btn-ghost btn-sm">
            Refund this
          </button>
        ) : null}
      </td>
    </tr>
  );
}

/** A refund cannot be taken back, and it is recorded against the name of the
 *  person who pressed it — so it asks, and it asks why. */
function RefundDialog({ order, onClose }: { order: OrderPanel; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const left = order.amount_paise - order.refunded_paise;

  const refund = useMutation({
    mutationFn: () => ApiController.panelRefund(order.id, { reason }),
    onSuccess: async () => {
      toast.success("Refunded.");
      onClose();
      await queryClient.invalidateQueries({ queryKey: ["panel", "payments"] });
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message
          : "That refund did not go through.",
      ),
  });

  return (
    <ConfirmDialog
      title={`Refund ${rupees(left)}?`}
      body={
        <div className="flex flex-col gap-4">
          <p>
            {order.user_name || "This person"} · {order.plan_name}
            {order.receipt_no ? ` · ${order.receipt_no}` : ""}. The money goes back the way it came,
            and this cannot be undone from here.
          </p>
          <Field label="Why is this being refunded?" hint="Recorded against your name.">
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Paid twice by mistake"
              className="field"
            />
          </Field>
        </div>
      }
      confirmLabel={refund.isPending ? "Refunding…" : `Refund ${rupees(left)}`}
      onConfirm={() => refund.mutate()}
      onCancel={onClose}
      tone="danger"
      busy={refund.isPending}
    />
  );
}
