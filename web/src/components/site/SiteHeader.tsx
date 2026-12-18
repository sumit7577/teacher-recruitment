"use client";

import { ArrowRightIcon, Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";

import { AnnounceText } from "@/components/site/SessionClock";
import BrandMark from "@/layout/BrandMark";
import { serverSessionSnapshot, sessionSnapshot, subscribeSession } from "@/networking/interceptor";
import type { SiteSettings } from "@/networking/types";

const LINKS = [
  { href: "/jobs?institution_type=school", label: "School Jobs" },
  { href: "/jobs?institution_type=coaching", label: "Coaching Jobs" },
  { href: "/tuition", label: "Tuition" },
  { href: "/institutions", label: "For Institutions" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

/** Where a signed-in person's own workspace is. */
const HOME_FOR: Record<string, string> = {
  teacher: "/teacher",
  school: "/school",
  staff: "/panel",
};

/** Whether a nav link is the page being shown. The two jobs links differ only
 *  in their query, so `type` (the board's institution_type) decides those. */
function isActive(href: string, pathname: string, type: string | null): boolean {
  const [path, query] = href.split("?");
  if (query) {
    const wanted = new URLSearchParams(query).get("institution_type");
    return pathname === path && type !== null && type === wanted;
  }
  return pathname === path || pathname.startsWith(`${path}/`);
}

/** The header goes solid once the page moves. An external store (the window's
 *  scroll position) rather than state set from an effect. */
function subscribeScroll(onChange: () => void): () => void {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}
const scrolledSnapshot = () => window.scrollY > 8;
const scrolledServer = () => false;

export default function SiteHeader({ settings }: { settings: SiteSettings | null }) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const scrolled = useSyncExternalStore(subscribeScroll, scrolledSnapshot, scrolledServer);

  // The session lives in localStorage, which is an external store — subscribing
  // to it is both correct and what keeps this component out of the
  // "setState inside an effect" pattern. The server snapshot is null, so the
  // header renders its signed-out state in the static HTML and swaps on hydrate.
  const session = useSyncExternalStore(subscribeSession, sessionSnapshot, serverSessionSnapshot);

  const brand = settings?.brand_name || "Teacher Recruitment";
  const workspace = session ? HOME_FOR[session.role] : null;

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div className="s-announce">
        <div className="s-wrap s-announce-in">
          <span className="s-live-dot" aria-hidden />
          <span>
            <AnnounceText />
          </span>
          <Link href="/jobs">See vacancies</Link>
        </div>
      </div>

      <header className="s-header" data-solid={scrolled || open ? "true" : "false"}>
        <div className="s-wrap s-header-in">
          <Link href="/" className="flex min-w-0 items-center gap-[11px]" aria-label={`${brand} — home`}>
            {settings?.logo ? (
              // Not next/image: the logo comes from the client's own uploads at a
              // host that is not known at build time, and adding it to
              // `images.remotePatterns` would mean a deploy every time they change
              // where media is served from.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.logo} alt="" className="h-10 w-auto" />
            ) : (
              <BrandMark brand={brand} />
            )}
            <span className="flex min-w-0 flex-col leading-[1.1]">
              <b className="truncate font-display text-[20px] font-semibold tracking-[-0.02em] text-ink-1 sm:text-[21px]">{brand}</b>
              <small className="mt-1 hidden text-[11.5px] font-medium text-ink-3 min-[480px]:block">
                Teacher &amp; faculty recruitment
              </small>
            </span>
          </Link>

          <nav className="s-nav" aria-label="Main">
            <Suspense fallback={<NavLinks pathname={pathname} type={null} />}>
              <NavLinksWithQuery pathname={pathname} />
            </Suspense>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            {workspace ? (
              <Link href={workspace} className="btn btn-accent btn-sm">
                My dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm hidden text-ink-1 sm:inline-flex">
                  Sign in
                </Link>
                <Link href="/register" className="btn btn-accent btn-sm">
                  Register
                </Link>
              </>
            )}
            <button
              type="button"
              className="s-menu-btn"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <XMarkIcon aria-hidden className="h-5 w-5" /> : <Bars3Icon aria-hidden className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open ? (
          <nav id="site-menu" className="s-mnav" aria-label="Menu">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(link.href, pathname, null) ? "page" : undefined}
              >
                {link.label}
                <ArrowRightIcon aria-hidden className="h-4 w-4 text-ink-3" />
              </Link>
            ))}
            <div className="s-mnav-row">
              {workspace ? (
                <Link href={workspace} onClick={() => setOpen(false)} className="btn btn-accent col-span-2">
                  My dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" onClick={() => setOpen(false)} className="btn btn-outline">
                    Sign in
                  </Link>
                  <Link href="/register" onClick={() => setOpen(false)} className="btn btn-accent">
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}

/**
 * The pill nav reads the board's `institution_type` to light up "School Jobs"
 * or "Coaching Jobs". That needs `useSearchParams`, which would opt every static
 * page out of prerendering — so it sits behind a Suspense boundary whose
 * fallback is the same links with no query-based highlight. The links are in
 * the served HTML either way.
 */
function NavLinksWithQuery({ pathname }: { pathname: string }) {
  const search = useSearchParams();
  return <NavLinks pathname={pathname} type={search?.get("institution_type") ?? null} />;
}

function NavLinks({ pathname, type }: { pathname: string; type: string | null }) {
  return (
    <>
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(link.href, pathname, type) ? "page" : undefined}
        >
          {link.label}
        </Link>
      ))}
    </>
  );
}
