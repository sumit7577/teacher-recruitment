"use client";

import { VideoCameraIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "react-toastify";

import Field from "@/components/common/Field";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import type { TeacherProfileResp } from "@/networking/types";
import { queryClient } from "@/queryClient";

import Panel from "../Panel";

/**
 * Items 8 and 9. Two routes to the same end, because teachers arrive with one
 * or the other: a clip from their phone, or a link to the demo lesson already
 * on their channel. Both are optional and both are shown to a school on the
 * applicant card — this is the teacher presenting themselves, which is the
 * opposite of the contact information the card withholds.
 */
export default function IntroVideo({ profile }: { profile: TeacherProfileResp }) {
  const [link, setLink] = useState(profile.youtube_url ?? "");
  const fileInput = useRef<HTMLInputElement | null>(null);

  const save = useMutation({
    mutationFn: (body: Record<string, unknown> | FormData) =>
      ApiController.updateTeacherProfile(body),
    onSuccess: () => {
      toast.success("Saved.");
      queryClient.invalidateQueries({ queryKey: ["teacher"] });
    },
    onError: (error: unknown) => {
      if (error instanceof ClientError && error.errors) {
        toast.error(Object.values(error.errors)[0] ?? error.message);
        return;
      }
      toast.error(error instanceof Error ? error.message : "That did not save.");
    },
  });

  return (
    <Panel
      title="Introduce yourself"
      sub="Optional, and the fastest way to stand out. A principal choosing between four similar CVs will watch a minute of you teaching."
    >
      <div className="grid gap-[18px]">
        {profile.youtube_embed_url ? (
          <div className="overflow-hidden rounded-[18px] border border-line">
            <iframe
              src={profile.youtube_embed_url}
              title="Your introduction video"
              allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
              className="aspect-video w-full"
            />
          </div>
        ) : profile.intro_video ? (
          <video
            src={profile.intro_video}
            controls
            preload="metadata"
            className="aspect-video w-full rounded-[18px] border border-line bg-deep"
          />
        ) : null}

        <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Field label="A YouTube link" hint="Copy it from the Share button. A Shorts or youtu.be link works too.">
            <input
              id="youtube"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="https://youtu.be/…"
              className="field"
            />
          </Field>
          <button
            type="button"
            disabled={save.isPending}
            onClick={() => save.mutate({ youtube_url: link })}
            className="btn btn-accent"
          >
            {save.isPending ? "Saving…" : link.trim() ? "Save link" : "Remove link"}
          </button>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-bold tracking-[0.12em] text-ink-3 uppercase before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
          or
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".mp4,.mov,.webm,.m4v"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const form = new FormData();
            form.set("intro_video", file);
            save.mutate(form);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={save.isPending}
          className="grid justify-items-center gap-2 rounded-[18px] border-[1.5px] border-dashed border-line bg-paper px-5 py-6 text-center transition-colors hover:border-accent hover:bg-accent-50 disabled:opacity-60"
        >
          <span aria-hidden className="grid h-11 w-11 place-items-center rounded-[14px] bg-surface text-accent-text shadow-[var(--shadow-1)]">
            <VideoCameraIcon className="h-5 w-5" />
          </span>
          <b className="text-[14.5px] font-bold text-ink-1">
            {profile.intro_video ? "Replace the clip" : "Upload a clip instead"}
          </b>
          <small className="text-[12.5px] text-ink-3">MP4, MOV or WebM, up to 50 MB.</small>
        </button>
      </div>
    </Panel>
  );
}
