"use client";

import { ArrowDownTrayIcon, ArrowPathIcon, CheckIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { useState } from "react";
import { toast } from "react-toastify";

import ApiController from "@/networking";
import type { TeacherProfileResp } from "@/networking/types";
import { queryClient } from "@/queryClient";

import Panel from "../Panel";

/**
 * Item 7. The teacher has already answered everything a CV asks; this renders
 * those answers rather than asking them to upload a Word file from 2019 with a
 * different phone number on it. Their own upload still wins where it exists.
 */
export default function GeneratedCv({ profile }: { profile: TeacherProfileResp }) {
  const [working, setWorking] = useState(false);

  const download = async () => {
    setWorking(true);
    try {
      const blob = await ApiController.downloadTeacherCv();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${(profile.name || "teacher").replace(/\s+/g, "-").toLowerCase()}-cv.pdf`;
      anchor.click();
      // Revoked on the next tick — revoking synchronously races the click in
      // Safari and downloads a zero-byte file.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error("That CV could not be built. Try again in a moment.");
    } finally {
      setWorking(false);
    }
  };

  const rebuild = useMutation({
    mutationFn: () => ApiController.rebuildTeacherCv(),
    onSuccess: () => {
      toast.success("Rebuilt from your profile as it stands now.");
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
    },
    onError: () => toast.error("That did not rebuild."),
  });

  const verified = profile.documents.filter((document) => document.status === "verified");

  return (
    <Panel title="Your CV">
      <div className="grid items-center gap-6 md:grid-cols-2">
        {/* A sketch of the page, from this profile — what it holds, not a
            render of the PDF itself. */}
        <div
          aria-hidden
          className="mx-auto grid w-full max-w-[300px] content-start gap-2.5 rounded-[14px] border border-line bg-surface p-[22px] shadow-[var(--shadow-card)] [aspect-ratio:1/1.3]"
        >
          <b className="font-display text-xl leading-none font-semibold text-ink-1">{profile.name}</b>
          <small className="text-[11px] text-ink-3">
            {[profile.post_label, profile.city].filter(Boolean).join(" · ")}
          </small>
          <span className="my-1 h-0.5 w-10 bg-accent" />
          {["Profile", "Experience", "Qualifications", "Verified documents"].map((heading, i) => (
            <div key={heading} className="grid gap-1.5">
              <b className="mt-1.5 text-[10px] font-bold tracking-[0.12em] text-ink-3 uppercase">{heading}</b>
              {Array.from({ length: i === 3 ? 2 : 3 }, (_, n) => (
                <i key={n} className="block h-[5px] rounded-full bg-surface-3" style={{ width: `${100 - n * 14}%` }} />
              ))}
            </div>
          ))}
          {verified.length ? (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {verified.slice(0, 4).map((document) => (
                <span key={document.id} className="inline-flex items-center gap-1 rounded-[5px] bg-ok-soft px-1.5 py-0.5 text-[9px] font-bold text-ok">
                  <CheckIcon className="h-2.5 w-2.5 stroke-[3]" />
                  {document.kind_label}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="grid gap-3.5">
          <p className="text-ink-2">
            Built from this profile, with the documents we have verified listed on it.
            It updates whenever you edit anything.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={download} disabled={working} className="btn btn-accent">
              <ArrowDownTrayIcon aria-hidden className="h-4 w-4" />
              {working ? "Preparing…" : "Download my CV"}
            </button>
            <button
              type="button"
              onClick={() => rebuild.mutate()}
              disabled={rebuild.isPending}
              className="btn btn-outline"
            >
              <ArrowPathIcon aria-hidden className="h-4 w-4" />
              {rebuild.isPending ? "Rebuilding…" : "Rebuild it"}
            </button>
          </div>
          {profile.generated_cv_at ? (
            <p className="text-[13px] text-ink-3">
              Last built {format(new Date(profile.generated_cv_at), "d MMM yyyy, h:mm aaa")}.
            </p>
          ) : null}
          <p className="text-[13px] text-ink-3">
            Add a signature in your documents and it will be printed at the foot of the page.
          </p>
        </div>
      </div>
    </Panel>
  );
}
