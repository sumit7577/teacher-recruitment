import { ChatBubbleOvalLeftEllipsisIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

import BrandMark from "@/layout/BrandMark";
import type { SiteSettings } from "@/networking/types";

/** A server component — nothing here is interactive, so none of it needs to ship
 *  to the browser. */
export default function SiteFooter({ settings }: { settings: SiteSettings | null }) {
  const brand = settings?.brand_name || "Teacher Recruitment";
  const year = new Date().getFullYear();

  return (
    <footer className="s-footer">
      <div className="s-wrap s-footer-in">
        <div className="s-f-grid">
          <div>
            <Link href="/" className="flex w-fit items-center gap-[11px]" aria-label={`${brand} — home`}>
              {settings?.logo_dark || settings?.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.logo_dark || settings.logo} alt="" className="h-10 w-auto" />
              ) : (
                <BrandMark brand={brand} light />
              )}
              <span className="flex flex-col leading-[1.1]">
                <b className="font-display text-[21px] font-semibold tracking-[-0.02em] text-deep-ink">{brand}</b>
                <small className="mt-1 s-f-brand-sub text-[11.5px] font-medium">Teacher &amp; faculty recruitment</small>
              </span>
            </Link>
            <p className="s-f-about">
              {settings?.tagline ||
                "Teachers for schools, colleges and universities — before the session starts."}
              {settings?.established_year ? ` Placing teachers since ${settings.established_year}.` : null}
            </p>
          </div>

          <div className="s-f-col">
            <h2>For teachers</h2>
            <Link href="/jobs?institution_type=school">School jobs</Link>
            <Link href="/jobs?institution_type=coaching">Coaching jobs</Link>
            <Link href="/tuition">Tuition work</Link>
            <Link href="/register?as=teacher">Register as a teacher</Link>
            <Link href="/login?as=teacher">Sign in</Link>
          </div>

          <div className="s-f-col">
            <h2>For institutions</h2>
            <Link href="/institutions">How it works</Link>
            <Link href="/register?as=school">Register your institution</Link>
            <Link href="/contact?as=institution">Tell us about a vacancy</Link>
            <Link href="/tuition">Find a home tutor</Link>
          </div>

          <div className="s-f-col">
            <h2>Office</h2>
            {settings?.phone ? <a href={`tel:${settings.phone}`}>{settings.phone}</a> : <Link href="/contact">Contact the office</Link>}
            {settings?.email ? <a href={`mailto:${settings.email}`}>{settings.email}</a> : null}
            {settings?.whatsapp ? (
              <a
                href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                className="s-f-wa"
                rel="noopener noreferrer"
                target="_blank"
              >
                <ChatBubbleOvalLeftEllipsisIcon aria-hidden className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            ) : null}
            {settings?.office_hours ? <p className="s-f-hours">{settings.office_hours}</p> : null}
            {settings?.address ? <p className="s-f-hours">{settings.address}</p> : null}
          </div>
        </div>

        <div className="s-f-bottom">
          <span>© {year} {brand}. All rights reserved.</span>
          <span>Every vacancy is verified before it is listed.</span>
        </div>
      </div>
    </footer>
  );
}
