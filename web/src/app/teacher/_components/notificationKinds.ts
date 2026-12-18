import {
  BellIcon,
  BriefcaseIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentListIcon,
  DocumentCheckIcon,
  HeartIcon,
  MegaphoneIcon,
  SparklesIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";

import type { NotificationResp } from "@/networking/types";

type Icon = typeof BellIcon;

/** How each kind of notification looks — its icon, and the tint of the tile
 *  it sits on. Kinds are the server's (`notifications.models.KIND_CHOICES`). */
const KIND: Record<string, { Icon: Icon; tone: string }> = {
  vacancy: { Icon: BriefcaseIcon, tone: "bg-info-soft text-info" },
  application: { Icon: ClipboardDocumentListIcon, tone: "bg-accent-100 text-accent-text" },
  demo_class: { Icon: CalendarDaysIcon, tone: "bg-accent-100 text-accent-text" },
  document: { Icon: DocumentCheckIcon, tone: "bg-ok-soft text-ok" },
  offer: { Icon: SparklesIcon, tone: "bg-ok-soft text-ok" },
  interest: { Icon: HeartIcon, tone: "bg-accent-100 text-accent-text" },
  message: { Icon: ChatBubbleLeftRightIcon, tone: "bg-info-soft text-info" },
  broadcast: { Icon: MegaphoneIcon, tone: "bg-surface-2 text-ink-2" },
  account: { Icon: UserCircleIcon, tone: "bg-surface-2 text-ink-2" },
};

export function notificationLook(kind: string): { Icon: Icon; tone: string } {
  return KIND[kind] ?? { Icon: BellIcon, tone: "bg-surface-2 text-ink-2" };
}

/**
 * Where tapping a notification should take a teacher, when its kind makes that
 * obvious. A broadcast from the office or an account notice is about nothing
 * in particular, so it is not a link at all rather than a link to the
 * dashboard.
 */
export function notificationHref(row: NotificationResp): string | null {
  switch (row.kind) {
    case "vacancy":
      // The deep link names the vacancy when there is one.
      return row.data?.screen === "vacancy" && row.data.id
        ? `/teacher/vacancies/${row.data.id}`
        : "/teacher/vacancies";
    case "application":
    case "demo_class":
    case "offer":
      return "/teacher/applications";
    case "document":
      return "/teacher/profile?focus=documents";
    case "interest":
      return "/teacher/interests";
    case "message":
      return "/teacher/messages";
    default:
      return null;
  }
}
