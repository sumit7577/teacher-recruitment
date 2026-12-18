import { InboxIcon } from "@heroicons/react/24/outline";

import Column from "./Column";

/** An empty list, said plainly, with what fills it and — where there is one —
 *  the action that does. `bare` drops the card, for use inside one. */
export default function EmptyState({
  title, hint, children, icon: Icon = InboxIcon, bare = false,
}: {
  title: string;
  hint: string;
  children?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  bare?: boolean;
}) {
  return (
    <Column className={bare ? "items-center gap-2.5 px-5 py-10 text-center" : "card items-center gap-2.5 px-6 py-12 text-center"}>
      <span aria-hidden className="mb-1 grid h-14 w-14 place-items-center rounded-[18px] bg-surface-2 text-ink-3">
        <Icon className="h-6 w-6" />
      </span>
      <p className="font-display text-xl font-semibold text-ink-1">{title}</p>
      <p className="max-w-sm text-[14.5px] text-ink-2">{hint}</p>
      {children ? <div className="pt-2">{children}</div> : null}
    </Column>
  );
}
