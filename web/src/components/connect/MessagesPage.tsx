"use client";

import {
  ArrowLeftIcon,
  ChatBubbleLeftRightIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "react-toastify";

import Avatar from "@/components/common/Avatar";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import { ClientError } from "@/networking/error-type";
import { queryClient } from "@/queryClient";
import type { Counterparty, MessageResp, ThreadResp } from "@/networking/types";

/** The width at which the list and the conversation sit side by side. Below it
 *  they are two screens — 390px cannot hold both and a squeezed thread is
 *  unusable. Matches the `lg:` classes below. */
const SIDE_BY_SIDE = "(min-width: 1024px)";

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(SIDE_BY_SIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const ROLE_LABEL: Record<string, string> = {
  teacher: "Teacher",
  school: "Institution",
  student: "Student or parent",
  staff: "The office",
};

/**
 * The inbox and one conversation, side by side on a laptop and one-at-a-time
 * on a phone.
 *
 * Polling, not websockets. The brief asks for "text messaging, chat history and
 * new-message notifications" — not live typing indicators — and a websocket
 * means an ASGI server, a channel layer and Redis, which is real infrastructure
 * to run and keep up for a feature that two people use a handful of times
 * before they swap numbers. A ten-second poll while the tab is open delivers
 * what was asked for; push notifications already cover the case where it is
 * not open.
 *
 * Opening a thread marks the other side's messages read server-side, so the
 * unread badge clears as a side effect of reading rather than a second call.
 * Which is why a phone does NOT land on the newest conversation the way a
 * laptop does: there it would be opened — and marked read — behind a list the
 * person is still looking at.
 */
export default function MessagesPage() {
  const params = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(params?.get("thread") ?? null);
  const [landed, setLanded] = useState(false);
  const [search, setSearch] = useState("");
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(SIDE_BY_SIDE).matches, () => false);

  const threads = useQuery({
    queryKey: ["connect", "threads"],
    queryFn: ApiController.getThreads,
    refetchInterval: 15_000,
  });

  const rows = threads.data?.results ?? [];
  const needle = search.trim().toLowerCase();
  const shown = needle ? rows.filter((thread) => thread.person.name.toLowerCase().includes(needle)) : rows;

  // Land on the newest conversation rather than an empty panel, but never
  // override a thread the person arrived with in the URL. Once only: a reply
  // arriving in another thread re-sorts the list, and the open conversation
  // must not jump to it.
  if (!landed && !openId && rows.length && wide) {
    setLanded(true);
    setOpenId(rows[0].id);
  }

  return (
    <>
      <PageHeader
        title="Messages"
        sub="Conversations open once an interest is accepted. Your phone number is never shown here."
      />

      <QueryState isLoading={threads.isLoading} error={threads.error}>
        {rows.length === 0 ? (
          <EmptyState
            icon={ChatBubbleLeftRightIcon}
            title="No conversations"
            hint="A conversation opens when an interest request is accepted — by you, or by them."
          />
        ) : (
          <div className="card grid min-h-0 grid-cols-1 overflow-hidden lg:h-[calc(100dvh-14.5rem)] lg:min-h-[520px] lg:grid-cols-[320px_minmax(0,1fr)]">
            <div className={cn("min-h-0 flex-col lg:flex lg:border-r lg:border-line", openId ? "hidden" : "flex")}>
              <div className="p-3.5">
                <label className="flex h-[42px] items-center gap-2.5 rounded-full border border-line bg-surface px-3.5 focus-within:border-accent">
                  <MagnifyingGlassIcon aria-hidden className="h-4 w-4 shrink-0 text-ink-3" />
                  <span className="sr-only">Search conversations</span>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search conversations"
                    className="w-full min-w-0 bg-transparent text-[14.5px] font-medium text-ink-1 outline-none placeholder:font-normal placeholder:text-ink-3"
                  />
                </label>
              </div>
              <ul className="min-h-0 flex-1 overflow-y-auto pb-2">
                {shown.map((thread) => (
                  <li key={thread.id}>
                    <ThreadRow thread={thread} active={thread.id === openId} onOpen={() => setOpenId(thread.id)} />
                  </li>
                ))}
                {shown.length === 0 ? (
                  <li className="px-5 py-6 text-center text-sm text-ink-3">Nobody by that name.</li>
                ) : null}
              </ul>
            </div>

            {openId ? (
              <Conversation key={openId} threadId={openId} onBack={() => setOpenId(null)} />
            ) : (
              <div className="hidden flex-col items-center justify-center gap-2 bg-paper p-8 text-center lg:flex">
                <ChatBubbleLeftRightIcon aria-hidden className="h-8 w-8 text-ink-3" />
                <p className="text-sm text-ink-3">Pick a conversation.</p>
              </div>
            )}
          </div>
        )}
      </QueryState>
    </>
  );
}

function roleOf(person: Counterparty): string {
  const role = person.roles.find((value) => ROLE_LABEL[value]);
  return role ? ROLE_LABEL[role] : "";
}

/** "9:13 am" today, "12 Dec" before that. */
function when(iso: string): string {
  const date = new Date(iso);
  if (date.toDateString() === new Date().toDateString()) {
    return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  }
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function ThreadRow({
  thread, active, onOpen,
}: {
  thread: ThreadResp; active: boolean; onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={active ? "true" : undefined}
      className={cn(
        "flex w-full items-start gap-3 border-l-[3px] px-4 py-3 text-left transition-colors",
        active ? "border-l-accent bg-accent-50" : "border-l-transparent hover:bg-paper",
      )}
    >
      <Avatar name={thread.person.name} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-bold text-ink-1">{thread.person.name}</span>
          {thread.last_message ? (
            <time className="shrink-0 text-xs font-semibold text-ink-3 tabular-nums">{when(thread.last_message.at)}</time>
          ) : null}
        </span>
        <span className="mt-0.5 block truncate text-[13px] text-ink-3">
          {thread.last_message
            ? `${thread.last_message.mine ? "You: " : ""}${thread.last_message.body}`
            : "No messages yet — say hello."}
        </span>
      </span>
      {thread.unread > 0 ? (
        <span className="grid h-5 min-w-5 shrink-0 place-items-center self-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white tabular-nums">
          {thread.unread}
          <span className="sr-only"> unread</span>
        </span>
      ) : null}
    </button>
  );
}

/** "Today", "Yesterday", or "12 Dec". */
function dayLabel(date: Date): string {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function Conversation({ threadId, onBack }: { threadId: string; onBack: () => void }) {
  const [draft, setDraft] = useState("");
  const foot = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const composer = useRef<HTMLFormElement>(null);

  const chat = useQuery({
    queryKey: ["connect", "messages", threadId],
    queryFn: () => ApiController.getMessages(threadId),
    refetchInterval: 10_000,
  });

  const send = useMutation({
    mutationFn: () => ApiController.sendMessage(threadId, draft),
    onSuccess: async () => {
      setDraft("");
      await queryClient.invalidateQueries({ queryKey: ["connect", "messages", threadId] });
      await queryClient.invalidateQueries({ queryKey: ["connect", "threads"] });
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof ClientError || error instanceof Error
          ? error.message
          // The most likely cause is a block put up since the thread opened,
          // which the server re-checks on every send.
          : "That message did not send.",
      ),
  });

  const messages = chat.data?.messages ?? [];
  // The newest message into view — inside the list on a laptop, and on a phone,
  // where the page itself scrolls, far enough that the composer clears the tab
  // bar (its scroll margin).
  useEffect(() => {
    foot.current?.scrollIntoView({ block: "nearest" });
    composer.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  // The box grows with what is typed, up to its max height, then scrolls.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  const submit = () => {
    if (draft.trim() && !send.isPending) send.mutate();
  };

  const person = chat.data?.person;

  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <div className="flex items-center gap-3 border-b border-line px-3 py-3 sm:px-[18px]">
        <button type="button" onClick={onBack} aria-label="Back to conversations" className="icon-btn lg:hidden">
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        {person ? <Avatar name={person.name} /> : null}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-ink-1">{person?.name ?? "Conversation"}</p>
          {person && roleOf(person) ? <p className="text-[12.5px] text-ink-3">{roleOf(person)}</p> : null}
        </div>
      </div>

      <div
        role="log"
        aria-label="Conversation"
        className="flex min-h-[50vh] flex-1 flex-col gap-2 overflow-y-auto bg-paper p-4 sm:p-5 lg:min-h-0"
      >
        <p className="flex max-w-[420px] items-start gap-1.5 self-center rounded-xl bg-surface-2 px-3.5 py-2 text-center text-[12.5px] text-ink-3">
          <LockClosedIcon aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            This conversation opened when an interest was accepted. Phone numbers and email
            addresses are never shown here.
          </span>
        </p>

        {chat.isLoading ? (
          <p className="self-center py-6 text-sm text-ink-3">Loading the conversation…</p>
        ) : messages.length === 0 ? (
          <p className="self-center py-6 text-sm text-ink-3">No messages yet — say hello.</p>
        ) : null}

        {messages.map((message, index) => {
          const at = new Date(message.created_at);
          const previous: MessageResp | undefined = messages[index - 1];
          const newDay = !previous || new Date(previous.created_at).toDateString() !== at.toDateString();
          return (
            <Fragment key={message.id}>
              {newDay ? (
                <p className="my-2 self-center rounded-full bg-surface px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3">
                  {dayLabel(at)}
                </p>
              ) : null}
              <div
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap break-words rounded-[18px] px-3.5 py-2.5 text-[14.5px] leading-[1.45] sm:max-w-[72%]",
                  message.mine
                    ? "self-end rounded-br-md bg-deep text-white dark:bg-[color-mix(in_oklab,var(--accent)_35%,var(--surface))]"
                    : "self-start rounded-bl-md border border-line-2 bg-surface text-ink-1",
                )}
              >
                {message.body}
                <time className="mt-1 block text-[11px] tabular-nums opacity-60">
                  {at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
                </time>
              </div>
            </Fragment>
          );
        })}
        <div ref={foot} />
      </div>

      <form
        ref={composer}
        className="flex scroll-mb-28 items-end gap-2 border-t border-line bg-surface p-3 lg:scroll-mb-0"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <textarea
          ref={box}
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends, as the single-line box always did; Shift+Enter is a new line.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Write a message"
          aria-label="Message"
          className="max-h-36 min-h-11 min-w-0 flex-1 resize-none rounded-[22px] border border-line bg-paper px-4 py-[11px] text-[14.5px] font-medium leading-[1.4] text-ink-1 outline-none placeholder:font-normal placeholder:text-ink-3 focus:border-accent"
        />
        <button
          type="submit"
          disabled={send.isPending || !draft.trim()}
          aria-label="Send"
          className="btn btn-accent h-11 w-11 shrink-0 p-0"
        >
          <PaperAirplaneIcon aria-hidden className={cn("h-5 w-5", send.isPending && "animate-pulse")} />
        </button>
      </form>
    </div>
  );
}
