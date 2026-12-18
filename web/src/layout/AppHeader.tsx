"use client";

import { Bars3Icon, BellIcon, ChevronRightIcon, MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { useEffect, useState } from "react";

import Avatar from "@/components/common/Avatar";
import { useSidebar } from "@/context/SidebarContext";
import { useTheme } from "@/context/ThemeContext";
import { HOME_FOR, useSession, type Role } from "@/Hooks/useSession";
import BrandMark from "@/layout/BrandMark";
import { WORKSPACE_NAME } from "@/layout/nav";
import UserMenu from "@/layout/UserMenu";
import { cn } from "@/lib/cn";

/**
 * The workspace header. The page's own title lives in the page (a large
 * Fraunces heading, see PageHeader); this bar carries where you are, the theme,
 * notifications, and the account menu — and on a phone, the brand and the menu
 * button, because the sidebar is off-canvas there.
 */
export default function AppHeader({ title, role, brand }: { title: string; role: Role; brand: string }) {
  const { setOpen } = useSidebar();
  const { theme, toggle } = useTheme();
  const session = useSession();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-20 border-b bg-paper/85 backdrop-blur-md transition-colors",
        scrolled ? "border-line" : "border-transparent",
      )}
    >
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-7">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="icon-btn lg:hidden">
          <Bars3Icon className="h-5 w-5" />
        </button>
        <Link href={HOME_FOR[role]} className="flex min-w-0 items-center gap-2.5 lg:hidden">
          <BrandMark brand={brand} size="sm" />
          <span className="truncate font-display text-[17px] font-semibold text-ink-1">{brand}</span>
        </Link>

        <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-[13.5px] font-semibold text-ink-3 lg:flex">
          <Link href={HOME_FOR[role]} className="hover:text-ink-1">{WORKSPACE_NAME[role]}</Link>
          <ChevronRightIcon aria-hidden className="h-3.5 w-3.5" />
          <span className="truncate text-ink-1" aria-current="page">{title}</span>
        </nav>

        <div className="flex-1" />

        <button
          type="button"
          onClick={toggle}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="icon-btn"
        >
          {theme === "dark" ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
        </button>
        {role === "teacher" ? (
          <Link href="/teacher/notifications" aria-label="Notifications" className="icon-btn">
            <BellIcon className="h-5 w-5" />
          </Link>
        ) : null}
        <UserMenu
          role={role}
          trigger={({ toggle: toggleMenu, open }) => (
            <button
              type="button"
              onClick={toggleMenu}
              aria-label="Account"
              aria-expanded={open}
              className="grid place-items-center rounded-full p-0.5 hover:ring-4 hover:ring-surface-2"
            >
              <Avatar name={session?.user?.name || WORKSPACE_NAME[role]} size="sm" />
            </button>
          )}
        />
      </div>
    </header>
  );
}
