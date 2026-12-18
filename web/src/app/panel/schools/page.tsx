"use client";

import { DocumentTextIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import Banner from "@/components/common/Banner";
import Drawer from "@/components/common/Drawer";
import Field from "@/components/common/Field";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";
import { queryClient } from "@/queryClient";
import type { SchoolPanelResp, StaffMember } from "@/networking/types";

import { SearchField, TableCard, Toolbar, VerificationChip, plural, useOfficeCounts } from "../_components/office";

/**
 * "Verifying an institution before its posts go live."
 *
 * Verifying also publishes whatever the school posted while it waited — a school
 * that registered, posted three vacancies and then sat in this queue should not have
 * to go back and publish each one by hand. The count is in the answer.
 */
type Tab = "" | "pending" | "verified" | "rejected";

const TABS: { value: Tab; label: string }[] = [
  { value: "", label: "All" },
  { value: "pending", label: "To verify" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

export default function PanelSchools() {
  const search = useSearchParams();
  const params = useMemo(() => new URLSearchParams(search?.toString() ?? ""), [search]);
  const [status, setStatus] = useState<Tab>((params.get("status") ?? "") as Tab);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const counts = useOfficeCounts();
  const close = useCallback(() => setOpenId(null), []);

  const schools = useQuery({
    queryKey: ["panel", "schools", { status, query, page }],
    queryFn: () =>
      ApiController.panelSchools({ ...(status ? { status } : {}), ...(query ? { q: query } : {}), page }),
  });
  const detail = useQuery({
    queryKey: ["panel", "school", openId],
    queryFn: () => ApiController.panelSchool(openId as string),
    enabled: Boolean(openId),
  });
  const staff = useQuery({
    queryKey: ["panel", "staff"],
    queryFn: ApiController.getStaff,
    staleTime: 5 * 60 * 1000,
  });

  const known: Partial<Record<Tab, number | undefined>> = { pending: counts?.schools_unverified };
  const rows = schools.data?.results ?? [];

  return (
    <>
      <PageHeader title="Institutions" sub="Every institution is verified before its posts go live." />

      <div className="flex flex-col gap-4">
        <Segmented
          label="Verification"
          options={TABS.map((tab) => ({
            ...tab,
            count: tab.value === status ? schools.data?.count : known[tab.value],
          }))}
          value={status}
          onChange={(value) => { setStatus(value); setPage(1); }}
        />
        <Toolbar>
          <SearchField
            value={query}
            onChange={(value) => { setQuery(value); setPage(1); }}
            placeholder="Search a name, a city or a contact"
            label="Search institutions"
          />
        </Toolbar>
      </div>

      <QueryState
        isLoading={schools.isLoading}
        error={schools.error}
        isEmpty={rows.length === 0}
        emptyTitle="No institutions here"
        emptyHint="Institutions appear as they register, and the office verifies them before their posts go live."
      >
        <TableCard>
          <table className="tbl">
            <thead>
              <tr>
                <th>Institution</th>
                <th>Contact</th>
                <th>Posts</th>
                <th>Outstanding</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="row-click" onClick={() => setOpenId(row.id)}>
                  <td>
                    <div className="flex min-w-0 items-center gap-3">
                      <Logo school={row} />
                      <div className="min-w-0">
                        <button type="button" className="block text-left font-bold text-ink-1 hover:underline">
                          {row.name}
                        </button>
                        <span className="block text-[12.5px] text-ink-3">
                          {[row.type_label, row.city, row.board_label].filter(Boolean).join(" · ")}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td data-label="Contact">
                    <span className="min-w-0 text-right min-[760px]:text-left">
                      <span className={row.contact_person ? "block text-ink-1" : "block text-ink-3"}>
                        {row.contact_person || "No contact person"}
                      </span>
                      <span className="block text-[12.5px] text-ink-3 tabular-nums">{row.login_phone}</span>
                    </span>
                  </td>
                  <td data-label="Posts">
                    <span className="tabular-nums">
                      <b className="font-display text-[1.05rem] font-semibold text-ink-1">{row.live_vacancies}</b>{" "}
                      <span className="text-[13px] text-ink-3">live of {row.vacancies_count}</span>
                    </span>
                  </td>
                  <td data-label="Outstanding">
                    {row.outstanding.length ? (
                      <span className="chip chip-warn tabular-nums" title={row.outstanding.join(", ")}>
                        {row.outstanding.length} outstanding
                      </span>
                    ) : (
                      <span className="text-ink-3">—</span>
                    )}
                  </td>
                  <td data-label="Status">
                    <VerificationChip status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
        <Pager page={page} count={schools.data?.count ?? 0} onChange={setPage} />
      </QueryState>

      {openId && detail.data ? (
        <SchoolDrawer school={detail.data} staff={staff.data ?? []} onClose={close} />
      ) : null}
    </>
  );
}

function Logo({ school, size = "md" }: { school: SchoolPanelResp; size?: "md" | "lg" }) {
  if (school.logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={school.logo}
        alt=""
        className={size === "lg" ? "h-14 w-14 shrink-0 rounded-2xl border border-line object-contain" : "h-10 w-10 shrink-0 rounded-xl border border-line object-contain"}
      />
    );
  }
  return <Avatar name={school.name} initials={school.initials} size={size} square />;
}

function SchoolDrawer({
  school, staff, onClose,
}: {
  school: SchoolPanelResp;
  staff: StaffMember[];
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState(school.internal_note);

  const verify = useMutation({
    mutationFn: (status: string) => ApiController.panelVerifySchool(school.id, status, reason),
    onSuccess: (updated, status) => {
      toast.success(
        status === "verified"
          ? "Verified. Anything they had waiting is now live."
          : "Saved. They have been told.",
      );
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["panel"] });
      void updated;
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "That did not work."),
  });

  const update = useMutation({
    mutationFn: (body: { internal_note?: string; consultant?: string | null }) =>
      ApiController.panelUpdateSchool(school.id, body),
    onSuccess: () => {
      toast.success("Saved.");
      queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
  });

  const facts: [string, string][] = [
    ["Contact", [school.contact_person, school.designation].filter(Boolean).join(" · ") || "—"],
    ["Login phone", school.login_phone ? `+91 ${school.login_phone}` : "—"],
    ["Office", school.office_phone || "—"],
    ["Established", school.established_year ? String(school.established_year) : "—"],
  ];

  return (
    <Drawer
      title={school.name}
      crumb={`Institutions / ${school.name}`}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/panel/vacancies?q=${encodeURIComponent(school.name)}`}
            className="btn btn-outline"
          >
            Their vacancies
          </Link>
          <span className="hidden flex-1 sm:block" />
          <button
            type="button"
            onClick={() => verify.mutate("rejected")}
            disabled={verify.isPending || !reason.trim()}
            title="A reason is required — the institution is shown it"
            className="btn btn-ghost"
          >
            Not yet
          </button>
          <button
            type="button"
            onClick={() => verify.mutate("verified")}
            disabled={verify.isPending || school.status === "verified"}
            className="btn btn-accent"
          >
            {verify.isPending ? "Saving…" : "Verify, and publish what is waiting"}
          </button>
        </div>
      }
    >
      <div className="flex items-start gap-4">
        <Logo school={school} size="lg" />
        <div className="min-w-0 pt-0.5">
          <p className="text-[15px] text-ink-2">
            {[school.type_label, school.city, school.board_label].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <VerificationChip status={school.status} />
          </div>
        </div>
      </div>

      <dl className="kv">
        {facts.map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-1.5">
        <span className="chip tabular-nums">{school.live_vacancies} live</span>
        <span className="chip tabular-nums">{school.vacancies_count} posted in all</span>
        {school.student_count ? (
          <span className="chip tabular-nums">{plural(school.student_count, "student")}</span>
        ) : null}
      </div>

      {school.about ? <p className="text-sm leading-relaxed text-ink-2">{school.about}</p> : null}

      <section className="flex flex-col gap-2.5">
        <h3 className="font-sans section-label">Affiliation certificate</h3>
        {school.affiliation_certificate ? (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2">
              <DocumentTextIcon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1 text-sm font-bold text-ink-1">Affiliation certificate</span>
            <a
              href={school.affiliation_certificate}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-bold text-accent hover:underline"
            >
              Open it
            </a>
          </div>
        ) : (
          <Banner tone="warn" icon={ExclamationTriangleIcon} title="Not uploaded">
            Ask them for it before verifying.
          </Banner>
        )}
        {school.outstanding.length ? (
          <p className="text-[13px] text-ink-3">Outstanding: {school.outstanding.join(", ")}.</p>
        ) : null}
        {school.rejection_reason ? (
          <p className="text-[13px] font-semibold text-bad">Last told: {school.rejection_reason}</p>
        ) : null}
      </section>

      <section className="card flex flex-col gap-4 p-5">
        <Field label="A reason, if you are not verifying them" hint="The institution is shown this.">
          <input value={reason} onChange={(event) => setReason(event.target.value)} className="field" />
        </Field>

        <Field label="Account manager">
          <select
            value={school.consultant ?? ""}
            onChange={(event) => update.mutate({ consultant: event.target.value || null })}
            className="field"
          >
            <option value="">Unassigned</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>{member.name}</option>
            ))}
          </select>
        </Field>

        <Field label="The office's note" hint="Never shown to the institution.">
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            className="field resize-y"
          />
        </Field>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => update.mutate({ internal_note: note })}
            disabled={update.isPending}
            className="btn btn-outline btn-sm"
          >
            Save the note
          </button>
        </div>
      </section>
    </Drawer>
  );
}
