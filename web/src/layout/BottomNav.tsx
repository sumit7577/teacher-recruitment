"use client";

import { Bars3Icon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useSidebar } from "@/context/SidebarContext";
import type { Role } from "@/Hooks/useSession";
import { NAV, isActive } from "@/layout/nav";
import { NAV_ICONS } from "@/layout/navIcons";
import { cn } from "@/lib/cn";

/**
 * The phone tab bar: the four screens each audience opens every day, plus More
 * for the sidebar. Most teachers use this on a phone, and a hamburger is the
 * slowest way to reach the screen you came for.
 */
export default function BottomNav({ role }: { role: Role }) {
  const pathname = usePathname() ?? "";
  const { setOpen } = useSidebar();
  const items = NAV[role].filter((item) => item.mobile);
  const cell = "relative grid justify-items-center gap-1 py-1.5 text-[10.5px] font-bold text-ink-3";

  return (
    <nav
      aria-label="Quick"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/90 px-1.5 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
    >
      {items.map((item) => {
        const Icon = NAV_ICONS[item.icon] ?? NAV_ICONS.home;
        const active = isActive(item, pathname);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn(cell, active && "text-accent")}>
            <Icon className={cn("h-5 w-5", active && "text-accent")} />
            {item.mobile}
          </Link>
        );
      })}
      <button type="button" onClick={() => setOpen(true)} className={cell}>
        <Bars3Icon className="h-5 w-5" />
        More
      </button>
    </nav>
  );
}
