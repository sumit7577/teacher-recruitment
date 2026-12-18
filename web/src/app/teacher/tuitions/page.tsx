"use client";

import { LockClosedIcon } from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import HeartButton from "@/components/connect/HeartButton";
import Field from "@/components/common/Field";
import Segmented from "@/components/common/Segmented";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import ApiController from "@/networking";

const DISTANCES = ["5", "10", "25", "50"] as const;
type Km = (typeof DISTANCES)[number];

/** Home-tuition requirements a teacher could take.
 *
 *  Everything shown here is deliberately coarse: a first name, a class and a
 *  district. The family's address, the student's date of birth and their
 *  coordinates are not in this payload at all, and an unconsented minor is not
 *  in it either — both decided server-side.
 */
export default function TuitionsPage() {
  const [klass, setKlass] = useState("");
  const [km, setKm] = useState<Km>("25");

  const list = useQuery({
    queryKey: ["teacher", "tuitions", { klass, km }],
    queryFn: () => ApiController.getOpenTuitions({
      ...(klass ? { klass } : {}), km: Number(km),
    }),
  });

  const rows = list.data?.results ?? [];

  return (
    <>
      <PageHeader
        title="Home tuition"
        sub="Families near you who are looking for a tutor. Tap the heart and they decide whether to talk."
      />

      <div className="flex flex-wrap items-end gap-3">
        <Field label="Class" className="w-44">
          <select value={klass} onChange={(e) => setKlass(e.target.value)} className="field">
            <option value="">Any class</option>
            {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((c) => (
              <option key={c} value={c}>Class {c}</option>
            ))}
          </select>
        </Field>
        <div className="grid">
          <span className="label">Within</span>
          <Segmented<Km>
            label="Within"
            value={km}
            onChange={setKm}
            options={DISTANCES.map((value) => ({ value, label: `${value} km` }))}
          />
        </div>
      </div>

      <QueryState
        isLoading={list.isLoading}
        error={list.error}
        isEmpty={rows.length === 0}
        emptyTitle="Nothing nearby"
        emptyHint="No families are looking for a tutor in that area right now. Make sure 'home tuition' is ticked on your profile."
      >
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((row) => (
            <section key={row.id} className="card grid content-start gap-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 basis-48">
                  <h2 className="font-display text-[21px] font-semibold leading-tight text-ink-1">
                    {row.klass_label}
                    {row.subjects.length ? ` · ${row.subjects.join(", ")}` : ""}
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-3">
                    {row.student.first_name} · {row.student.area || row.city}
                    {row.distance_km !== null ? (
                      <>
                        {" · "}
                        <b className="font-bold tabular-nums text-ink-1">{row.distance_km} km away</b>
                      </>
                    ) : null}
                  </p>
                </div>
                {row.mode_label ? <span className="chip chip-info">{row.mode_label}</span> : null}
              </div>

              {row.days_per_week || row.preferred_time ? (
                <div className="flex flex-wrap gap-2">
                  {row.days_per_week ? (
                    <span className="chip tabular-nums">{row.days_per_week} days a week</span>
                  ) : null}
                  {row.preferred_time ? <span className="chip">{row.preferred_time}</span> : null}
                </div>
              ) : null}

              <p className="text-[15px] font-bold tabular-nums text-ink-1">{row.budget_label}</p>
              {row.description ? <p className="text-sm text-ink-2">{row.description}</p> : null}

              <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-line pt-3">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-3">
                  <LockClosedIcon aria-hidden className="h-3.5 w-3.5" />
                  Address and phone are never shown
                </span>
                <HeartButton
                  toUser={row.student.user_id}
                  context="tuition"
                  contextId={row.id}
                  label="I can teach this"
                />
              </div>
            </section>
          ))}
        </div>
      </QueryState>
    </>
  );
}
