"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import Avatar from "@/components/common/Avatar";
import Pager from "@/components/common/Pager";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";
import type { StudentProfileResp } from "@/networking/types";

import { SearchField, TableCard, Toolbar, dayMonth } from "../_components/office";

/**
 * Families looking for home tuition.
 *
 * The queue that matters is "Needs consent": a minor whose profile is
 * invisible to every teacher until a named guardian agrees. The office cannot
 * give that consent — only the family can — but it can see who is stuck and
 * ring them.
 */
type Tab = "" | "needs_consent";

const TABS: { value: Tab; label: string }[] = [
  { value: "", label: "All" },
  { value: "needs_consent", label: "Needs consent" },
];

/** The panel's serializer adds the account holder's name to the family's own
 *  shape. */
type StudentRow = StudentProfileResp & { user_name?: string };

export default function PanelStudents() {
  const [tab, setTab] = useState<Tab>("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const students = useQuery({
    queryKey: ["panel", "students", { tab, query, page }],
    queryFn: () =>
      ApiController.panelStudents({
        ...(tab === "needs_consent" ? { needs_consent: "1" } : {}),
        ...(query ? { q: query } : {}),
        page,
      }),
  });

  const rows = (students.data?.results ?? []) as StudentRow[];

  return (
    <>
      <PageHeader
        title="Students"
        sub="Families looking for home tuition. A minor stays invisible to teachers until a guardian agrees."
      />

      <div className="flex flex-col gap-4">
        <Segmented
          label="Consent"
          options={TABS.map((entry) => ({ ...entry, count: entry.value === tab ? students.data?.count : null }))}
          value={tab}
          onChange={(value) => { setTab(value); setPage(1); }}
        />
        <Toolbar>
          <SearchField
            value={query}
            onChange={(value) => { setQuery(value); setPage(1); }}
            placeholder="Search a name or a mobile"
            label="Search students"
          />
        </Toolbar>
      </div>

      <QueryState
        isLoading={students.isLoading}
        error={students.error}
        isEmpty={rows.length === 0}
        emptyTitle={tab === "needs_consent" ? "Nobody is waiting on consent" : "No students yet"}
        emptyHint={
          tab === "needs_consent"
            ? "Every minor on the platform has a guardian's agreement on record."
            : "Families appear here as they register on the website or the app."
        }
      >
        <TableCard>
          <table className="tbl">
            <thead>
              <tr>
                <th>Student</th>
                <th>Guardian</th>
                <th>City</th>
                <th>Consent</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={row.student_name || "?"} />
                      <div className="min-w-0">
                        <span className="block font-bold text-ink-1">{row.student_name || "Unnamed"}</span>
                        <span className="block text-[12.5px] text-ink-3">
                          {[row.klass_label, row.school_name].filter(Boolean).join(" · ") || "Class not given"}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td data-label="Guardian">
                    <Guardian row={row} />
                  </td>
                  <td data-label="City">
                    <span className={row.city ? "text-ink-1" : "text-ink-3"}>{row.city || "—"}</span>
                  </td>
                  <td data-label="Consent">
                    {!row.is_minor ? (
                      <span className="chip">Adult</span>
                    ) : row.needs_consent ? (
                      <span className="chip chip-warn chip-dot">Needed</span>
                    ) : (
                      <span className="chip chip-ok chip-dot" title={row.guardian_consent_by ? `Given by ${row.guardian_consent_by}` : undefined}>
                        Given
                      </span>
                    )}
                  </td>
                  <td data-label="Joined">
                    <span className="text-[13.5px] text-ink-3 tabular-nums">{dayMonth(row.created_at)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
        <Pager page={page} count={students.data?.count ?? 0} onChange={setPage} />
      </QueryState>
    </>
  );
}

/** The relation is sent as its stored value (`mother`); the choices are the
 *  model's own. */
const RELATION: Record<string, string> = {
  mother: "Mother", father: "Father", guardian: "Guardian", self: "Self", other: "Other",
};
const relation = (value: string) => RELATION[value] ?? value;

/** "Sunita Gupta · Mother · 94150 77310", or "Self" for a student over 18 who
 *  registered themselves. */
function Guardian({ row }: { row: StudentRow }) {
  if (!row.guardian_name) {
    return (
      <span className="min-w-0 text-right min-[760px]:text-left">
        <span className="block text-ink-1">{row.account_holder === "student" ? "Self" : "—"}</span>
        {row.phone ? <span className="block text-[12.5px] text-ink-3 tabular-nums">{row.phone}</span> : null}
      </span>
    );
  }
  return (
    <span className="min-w-0 text-right min-[760px]:text-left">
      <span className="block text-ink-1">
        {row.guardian_name}
        {row.guardian_relation ? <span className="text-ink-3"> · {relation(row.guardian_relation)}</span> : null}
      </span>
      {row.guardian_phone || row.phone ? (
        <span className="block text-[12.5px] text-ink-3 tabular-nums">{row.guardian_phone || row.phone}</span>
      ) : null}
    </span>
  );
}
