"use client";

import { ArrowRightIcon, MagnifyingGlassIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Facet } from "@/networking/types";

type Mode = "school" | "coaching" | "tuition";

const MODES: { value: Mode; label: string; field: string; placeholder: string; go: string }[] = [
  { value: "school", label: "School & college jobs", field: "Subject or post", placeholder: "Physics, PGT, Principal…", go: "Find jobs" },
  { value: "coaching", label: "Coaching jobs", field: "Subject or post", placeholder: "JEE Physics, NEET Chemistry…", go: "Find jobs" },
  { value: "tuition", label: "Home tuition", field: "Class and subject", placeholder: "Class 10 Maths, Class 12 Physics…", go: "Find tuition work" },
];

/**
 * The hero search. "The search finds a real vacancy and takes you to it."
 *
 * The three tabs are the brief's "Find School Job / Coaching Job / Tuition Job".
 * School and coaching search the board (coaching narrows it to coaching
 * institutes). Tuition goes to sign-in: a tuition requirement carries a child's
 * class and area, so the list is never public.
 *
 * Cities come from the live board rather than a hard-coded list, so the dropdown
 * never offers a city with nothing in it — and the count next to each tells a
 * teacher where the work actually is.
 */
export default function HomeSearch({ cities }: { cities: Facet[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("school");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const current = MODES.find((entry) => entry.value === mode) ?? MODES[0];

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (mode === "tuition") {
      router.push("/login?as=teacher&next=/teacher/tuitions");
      return;
    }
    const params = new URLSearchParams();
    if (mode === "coaching") params.set("institution_type", "coaching");
    if (query.trim()) params.set("q", query.trim());
    if (city) params.set("city", city);
    router.push(`/jobs${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <form onSubmit={submit} className="s-search" autoComplete="off">
      <div className="s-search-tabs overflow-x-auto" role="group" aria-label="What are you looking for">
        {MODES.map((entry) => (
          <button
            key={entry.value}
            type="button"
            aria-pressed={mode === entry.value}
            onClick={() => setMode(entry.value)}
          >
            {entry.label}
          </button>
        ))}
      </div>
      <div className="s-search-body">
        <div className="s-sfield">
          <MagnifyingGlassIcon aria-hidden />
          <label>
            <small>{current.field}</small>
            <input
              name="q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={current.placeholder}
            />
          </label>
        </div>
        <div className="s-sfield">
          <MapPinIcon aria-hidden />
          <label>
            <small>City</small>
            <select name="city" value={city} onChange={(event) => setCity(event.target.value)}>
              <option value="">Any city</option>
              {cities.map((entry) => (
                <option key={entry.value} value={entry.value}>
                  {entry.value} ({entry.count})
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className="btn btn-accent">
          {current.go}
          <ArrowRightIcon aria-hidden className="h-4 w-4" />
        </button>
      </div>
      {mode === "tuition" ? (
        <p className="s-search-note">
          Tuition requirements are shown after you sign in — a child&apos;s class and area are never public.
        </p>
      ) : null}
    </form>
  );
}
