"use client";

import { ArrowRightIcon, MagnifyingGlassIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { useState } from "react";

import { useBoard } from "@/components/site/BoardContext";
import type { Facet } from "@/networking/types";

/**
 * The board's own search bar — words and a city. It starts from the values in
 * the URL (handed down by the page) and keeps every other filter when it
 * searches. The city here and the City filter are the same URL parameter, so
 * the two never disagree — the page keys this on `q` and `city`, so removing a
 * chip or choosing a city in the filters resets the boxes to match.
 */
export default function BoardSearch({ params, cities }: { params: Record<string, string>; cities: Facet[] }) {
  const { go } = useBoard();
  const [query, setQuery] = useState(params.q ?? "");
  const [city, setCity] = useState(params.city ?? "");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const next = new URLSearchParams(params);
    if (query.trim()) next.set("q", query.trim());
    else next.delete("q");
    if (city) next.set("city", city);
    else next.delete("city");
    next.delete("page");
    go(next);
  }

  const options = cities.some((entry) => entry.value === city) || !city ? cities : [...cities, { value: city, count: 0 }];

  return (
    <form onSubmit={submit} className="s-bsearch" role="search" autoComplete="off">
      <div className="s-sfield">
        <MagnifyingGlassIcon aria-hidden />
        <label>
          <small>Subject, post or institution</small>
          <input
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. Physics, TGT, a school's name"
          />
        </label>
      </div>
      <div className="s-sfield">
        <MapPinIcon aria-hidden />
        <label>
          <small>City</small>
          <select name="city" value={city} onChange={(event) => setCity(event.target.value)}>
            <option value="">Any city</option>
            {options.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.value}
                {entry.count ? ` (${entry.count})` : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button type="submit" className="btn btn-accent">
        Search
        <ArrowRightIcon aria-hidden className="h-4 w-4" />
      </button>
    </form>
  );
}
