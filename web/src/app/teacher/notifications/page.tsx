"use client";

import { BellIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { differenceInCalendarDays, format, isToday, isYesterday } from "date-fns";
import Link from "next/link";
import { useState } from "react";

import EmptyState from "@/components/common/EmptyState";
import Pager from "@/components/common/Pager";
import PageHeader from "@/components/workspace/PageHeader";
import QueryState from "@/components/workspace/QueryState";
import { cn } from "@/lib/cn";
import ApiController from "@/networking";
import type { NotificationResp } from "@/networking/types";
import { queryClient } from "@/queryClient";

import { notificationHref, notificationLook } from "../_components/notificationKinds";

/** Today, Yesterday, This week, Earlier — the way people say when. */
function dayGroup(at: Date): string {
  if (isToday(at)) return "Today";
  if (isYesterday(at)) return "Yesterday";
  if (differenceInCalendarDays(new Date(), at) < 7) return "This week";
  return "Earlier";
}

const slug = (label: string) => `day-${label.toLowerCase().replace(/\s+/g, "-")}`;

function when(at: Date): string {
  if (isToday(at) || isYesterday(at)) return format(at, "h:mm aaa");
  if (differenceInCalendarDays(new Date(), at) < 7) return format(at, "EEE, h:mm aaa");
  return format(at, "d MMM");
}

/** The inbox. The same rows the Android app shows — written on the server when
 *  anything happens, whether or not the push itself got through. */
export default function TeacherNotifications() {
  const [page, setPage] = useState(1);
  const notifications = useQuery({
    queryKey: ["teacher", "notifications", { page }],
    queryFn: () => ApiController.getNotifications({ page }),
  });

  const markAll = useMutation({
    mutationFn: () => ApiController.markNotificationsSeen(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["teacher", "notifications"] }),
  });

  const unread = notifications.data?.unread ?? 0;
  const rows = notifications.data?.results ?? [];

  // Grouped in the order they arrive — the server sends newest first.
  const groups: { label: string; rows: NotificationResp[] }[] = [];
  for (const row of rows) {
    const label = dayGroup(new Date(row.created_at));
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.rows.push(row);
    else groups.push({ label, rows: [row] });
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        sub={
          notifications.data
            ? unread > 0
              ? `${unread} unread ${unread === 1 ? "notification" : "notifications"}.`
              : "You are all caught up."
            : undefined
        }
        actions={
          unread > 0 ? (
            <button
              type="button"
              onClick={() => markAll.mutate()}
              disabled={markAll.isPending}
              className="btn btn-outline"
            >
              Mark all as read
            </button>
          ) : null
        }
      />

      <QueryState isLoading={notifications.isLoading} error={notifications.error}>
        {rows.length === 0 ? (
          <EmptyState
            icon={BellIcon}
            title="Nothing yet"
            hint="You will hear from us when a vacancy in your subject opens, when a document is checked, and when a demo class is fixed."
          />
        ) : (
          <div className="grid gap-6">
            {groups.map((group) => (
              <section key={group.label} aria-labelledby={slug(group.label)} className="grid gap-2.5">
                <h2 id={slug(group.label)} className="section-label px-1 font-sans tracking-[0.13em]">
                  {group.label}
                </h2>
                <ul className="card overflow-hidden">
                  {group.rows.map((row) => (
                    <NotificationRow key={row.id} row={row} />
                  ))}
                </ul>
              </section>
            ))}
            <Pager page={page} count={notifications.data?.count ?? 0} onChange={setPage} />
          </div>
        )}
      </QueryState>
    </>
  );
}

function NotificationRow({ row }: { row: NotificationResp }) {
  const { Icon, tone } = notificationLook(row.kind);
  const href = notificationHref(row);
  const at = new Date(row.created_at);

  const body = (
    <>
      <span aria-hidden className={cn("grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[11px]", tone)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-bold leading-snug text-ink-1">{row.title}</p>
        {row.body ? <p className="mt-0.5 text-sm text-ink-2">{row.body}</p> : null}
        <p className="mt-1 text-[12.5px] text-ink-3">
          {row.kind_label} · <time dateTime={row.created_at}>{when(at)}</time>
        </p>
      </div>
      {!row.is_read ? (
        <span className="mt-1.5 h-[9px] w-[9px] shrink-0 rounded-full bg-accent">
          <span className="sr-only">Unread</span>
        </span>
      ) : null}
    </>
  );

  const shell = cn(
    "flex items-start gap-3.5 px-5 py-4",
    !row.is_read && "bg-accent-50",
  );

  return (
    <li className="border-t border-line-2 first:border-t-0">
      {href ? (
        <Link href={href} className={cn(shell, "transition-colors hover:bg-paper")}>
          {body}
        </Link>
      ) : (
        <div className={shell}>{body}</div>
      )}
    </li>
  );
}
