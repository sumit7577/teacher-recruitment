"use client";

import Column from "@/components/common/Column";
import PageLoader from "@/components/common/PageLoader";
import { useSidebar } from "@/context/SidebarContext";
import { useRequireRole, type Role } from "@/Hooks/useSession";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import BottomNav from "@/layout/BottomNav";
import { cn } from "@/lib/cn";

/**
 * The shell every workspace shares: sidebar, header, scrolling content, and the
 * phone tab bar.
 *
 * It holds the role guard, so no individual screen has to. A screen inside this
 * can assume the session exists and matches — and because the guard renders a
 * loader rather than the children while the answer is unknown, no screen ever
 * mounts with the wrong audience's token and fires a request that 403s.
 *
 * Each screen renders its own PageHeader (or a HelloBand on a dashboard); the
 * `title` here feeds the breadcrumb.
 */
export default function AppLayout({
  role, title, brand = "Jeewan Sir", children,
}: {
  role: Role;
  title: string;
  brand?: string;
  children: React.ReactNode;
}) {
  const guard = useRequireRole(role);
  const { collapsed } = useSidebar();

  if (guard !== "allowed") {
    return <PageLoader label={guard === "checking" ? "Loading" : "Taking you to the right place"} />;
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppSidebar role={role} brand={brand} />
      <Backdrop />
      <div className={cn("transition-[padding] duration-300", collapsed ? "lg:pl-19" : "lg:pl-66")}>
        <AppHeader title={title} role={role} brand={brand} />
        <Column as="main" className="mx-auto w-full max-w-310 gap-6 px-4 pt-2 pb-28 sm:px-6 lg:px-7 lg:pb-14">
          {children}
        </Column>
      </div>
      <BottomNav role={role} />
    </div>
  );
}
