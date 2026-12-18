import { cn } from "@/lib/cn";

/**
 * A card with a heading row — title, an optional line under it, and an action
 * on the right ("All 4", "See all"). `flush` drops the body padding for lists
 * whose rows run edge to edge.
 */
export default function Panel({
  title, sub, action, flush = false, className, bodyClassName, children, id, as: Tag = "section",
}: {
  title?: React.ReactNode;
  sub?: React.ReactNode;
  action?: React.ReactNode;
  flush?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
  id?: string;
  as?: "section" | "div";
}) {
  return (
    <Tag id={id} className={cn("card min-w-0", className)}>
      {title || action ? (
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 px-5 pt-[18px]">
          <div className="min-w-0">
            {title ? <h2 className="font-sans text-[15.5px] font-bold leading-snug tracking-normal text-ink-1">{title}</h2> : null}
            {sub ? <p className="mt-0.5 text-[13.5px] text-ink-3">{sub}</p> : null}
          </div>
          {action ? <div className="shrink-0 text-sm font-bold">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn(flush ? (title ? "mt-3" : "") : "px-5 pt-4 pb-5", bodyClassName)}>{children}</div>
    </Tag>
  );
}
