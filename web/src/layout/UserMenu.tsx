"use client";

import {
  ArrowRightStartOnRectangleIcon,
  GlobeAltIcon,
  MoonIcon,
  SunIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import Avatar from "@/components/common/Avatar";
import { useTheme } from "@/context/ThemeContext";
import { useSession, useSignOut, type Role } from "@/Hooks/useSession";
import { cn } from "@/lib/cn";

const PROFILE: Partial<Record<Role, { href: string; label: string }>> = {
  teacher: { href: "/teacher/profile", label: "My profile" },
  school: { href: "/school/profile", label: "Our institution" },
  student: { href: "/student/profile", label: "Our details" },
};

/**
 * The account menu — who you are signed in as, the theme, and Sign out.
 *
 * `placement="up"` opens it above the trigger, for the sidebar's footer.
 * Closes on Escape, on a click outside, and after any choice.
 */
export default function UserMenu({
  role, trigger, placement = "down", className,
}: {
  role: Role;
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  placement?: "down" | "up";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  const session = useSession();
  const signOut = useSignOut();
  const { theme, toggle } = useTheme();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const name = session?.user?.name || "Signed in";
  const profile = PROFILE[role];
  const item = "flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-sm font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink-1";

  return (
    <div ref={box} className={cn("relative", className)}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open ? (
        <div
          role="menu"
          className={cn(
            "absolute z-50 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-pop)]",
            placement === "up" ? "bottom-full left-0 mb-2" : "right-0 top-full mt-2",
          )}
        >
          <div className="mb-1.5 flex items-center gap-3 border-b border-line-2 px-3 pb-3 pt-2">
            <Avatar name={name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink-1">{name}</p>
              {session?.user?.phone ? <p className="text-xs text-ink-3">+91 {session.user.phone}</p> : null}
            </div>
          </div>
          {profile ? (
            <Link role="menuitem" href={profile.href} className={item} onClick={() => setOpen(false)}>
              <UserCircleIcon aria-hidden className="h-4 w-4" /> {profile.label}
            </Link>
          ) : null}
          <button role="menuitem" type="button" className={item} onClick={() => { toggle(); setOpen(false); }}>
            {theme === "dark" ? <SunIcon aria-hidden className="h-4 w-4" /> : <MoonIcon aria-hidden className="h-4 w-4" />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <Link role="menuitem" href="/" className={item} onClick={() => setOpen(false)}>
            <GlobeAltIcon aria-hidden className="h-4 w-4" /> Back to the website
          </Link>
          <div className="my-1.5 h-px bg-line-2" />
          <button
            role="menuitem"
            type="button"
            disabled={busy}
            className={item}
            onClick={async () => {
              setBusy(true);
              try {
                await signOut();
              } finally {
                setBusy(false);
              }
            }}
          >
            <ArrowRightStartOnRectangleIcon aria-hidden className="h-4 w-4" />
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
