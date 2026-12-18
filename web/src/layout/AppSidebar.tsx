"use client";

import { ChevronLeftIcon, EllipsisHorizontalIcon, GlobeAltIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { usePathname } from "next/navigation";

import Avatar from "@/components/common/Avatar";
import { useSidebar } from "@/context/SidebarContext";
import { useSession, type Role } from "@/Hooks/useSession";
import BrandMark from "@/layout/BrandMark";
import { NAV, WORKSPACE_NAME, isActive } from "@/layout/nav";
import { NAV_ICONS } from "@/layout/navIcons";
import UserMenu from "@/layout/UserMenu";
import { cn } from "@/lib/cn";

/**
 * The workspace sidebar: navy, in the brand's deep colour, so the signed-in app
 * reads as the same product as the public site's footer and institution band.
 *
 * Off-canvas on a phone (the tab bar carries the four everyday screens there),
 * always present from `lg`, and collapsible to an icon rail on a laptop.
 */
export default function AppSidebar({ role, brand }: { role: Role; brand: string }) {
  const pathname = usePathname() ?? "";
  const { collapsed, toggleCollapsed, open, setOpen } = useSidebar();
  const session = useSession();
  const items = NAV[role];

  return (
    <aside
      aria-label={`${WORKSPACE_NAME[role]} workspace`}
      style={{ background: "var(--side-bg)" }}
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col text-white/75 transition-[width,transform] duration-300",
        collapsed ? "w-19" : "w-66",
        open ? "translate-x-0 shadow-[30px_0_80px_-30px_rgb(0_0_0/0.5)]" : "-translate-x-full lg:translate-x-0",
      )}
    >
      <div className={cn("flex items-center gap-3 px-[18px] pb-4 pt-5", collapsed && "justify-center px-0")}>
        <Link href="/" className="flex min-w-0 items-center gap-3" title="Back to the website">
          <BrandMark brand={brand} light />
          {!collapsed ? (
            <span className="min-w-0 leading-none">
              <span className="block truncate font-display text-[19px] font-semibold text-white">{brand}</span>
              <span className="mt-1.5 block text-[10.5px] font-bold uppercase tracking-[0.12em] text-[color-mix(in_oklab,var(--accent)_65%,#fff)]">
                {WORKSPACE_NAME[role]} workspace
              </span>
            </span>
          ) : null}
        </Link>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-color:rgb(255_255_255/0.15)_transparent] [scrollbar-width:thin]">
        {items.map((item, index) => {
          const Icon = NAV_ICONS[item.icon] ?? NAV_ICONS.home;
          const active = isActive(item, pathname);
          const heading = index === 0 || items[index - 1].group !== item.group;
          return (
            <div key={item.href}>
              {heading && !collapsed ? (
                <p className="mx-3 mb-2 mt-4 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/40">{item.group}</p>
              ) : heading && index > 0 ? (
                <div className="mx-3 my-3 h-px bg-white/10" />
              ) : null}
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
                  active ? "bg-white/10 text-white" : "hover:bg-white/[0.06] hover:text-white",
                  collapsed && "justify-center px-0",
                )}
              >
                {active ? <span aria-hidden className="absolute -left-3 top-2.5 bottom-2.5 w-[3px] rounded-r bg-accent" /> : null}
                <Icon
                  className={cn("h-5 w-5 shrink-0", active && "text-[color-mix(in_oklab,var(--accent)_75%,#fff)]")}
                />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            </div>
          );
        })}
        {!collapsed ? (
          <>
            <p className="mx-3 mb-2 mt-4 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/40">Elsewhere</p>
            <Link href="/" className="flex h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-semibold hover:bg-white/[0.06] hover:text-white">
              <GlobeAltIcon className="h-5 w-5 shrink-0" />
              Back to the website
            </Link>
          </>
        ) : null}
      </nav>

      <div className="grid gap-2 border-t border-white/[0.08] p-3">
        <UserMenu
          role={role}
          placement="up"
          trigger={({ toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-label="Account"
              className={cn("flex w-full items-center gap-2.5 rounded-[14px] p-2 text-left hover:bg-white/[0.06]", collapsed && "justify-center")}
            >
              <Avatar name={session?.user?.name || WORKSPACE_NAME[role]} size="sm" />
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-bold text-white">{session?.user?.name || "Signed in"}</span>
                    {session?.user?.phone ? <span className="block truncate text-xs text-white/55">+91 {session.user.phone}</span> : null}
                  </span>
                  <EllipsisHorizontalIcon className="h-4 w-4 shrink-0" />
                </>
              ) : null}
            </button>
          )}
        />
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand menu" : "Collapse menu"}
          className="hidden h-8 items-center justify-center gap-2 rounded-lg text-xs font-semibold text-white/45 hover:bg-white/[0.06] hover:text-white lg:flex"
        >
          <ChevronLeftIcon className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          {!collapsed ? "Collapse" : null}
        </button>
      </div>
    </aside>
  );
}
