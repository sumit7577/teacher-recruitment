import {
  ArrowPathIcon,
  ArrowRightIcon,
  DocumentCheckIcon,
  PresentationChartBarIcon,
  ShieldCheckIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import type { Metadata } from "next";
import Link from "next/link";

import Accent from "@/components/site/Accent";
import InstitutionBand, { Guarantees } from "@/components/site/InstitutionBand";
import StoriesSection from "@/components/site/StoriesSection";
import { serverGetData } from "@/networking/server";
import type { PublicSiteResp } from "@/networking/types";

export const metadata: Metadata = {
  title: "For institutions",
  description:
    "Shortlists with documents already verified, demo classes coordinated, police verification on request, and a replacement within the same session.",
};

/** The icon names in `Service.icon` are Heroicons names the panel can set, so the
 *  client can add a fifth service without a deploy. Resolved here rather than
 *  rendered from a string, because a lookup that cannot fail beats an import that
 *  can. */
const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  UserGroupIcon,
  DocumentCheckIcon,
  PresentationChartBarIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
};

export default async function InstitutionsPage() {
  const site = await serverGetData<PublicSiteResp>("/v1/public/site/", { revalidate: 300 });
  const services = (site?.services ?? []).filter((service) => service.is_published !== false);
  const institutionQuotes = (site?.testimonials ?? []).filter((entry) => entry.side === "institution");

  return (
    <>
      {/* The pitch and the Day-chip timeline, on navy. */}
      <InstitutionBand steps={site?.process ?? []} as="h1" guarantees={false} />

      {services.length ? (
        <section className="s-section" aria-labelledby="services-heading">
          <div className="s-wrap">
            <div className="s-sec-head">
              <div>
                <span className="eyebrow eyebrow-rule">What we do</span>
                <h2 id="services-heading" className="s-display s-h2 text-ink-1">
                  The whole hire, <Accent text="handled." />
                </h2>
              </div>
              <p className="s-lede max-w-[420px]">
                You tell us the post and sit the demo class. Everything between the two is ours.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {services.map((service) => {
                const Icon = ICONS[service.icon] ?? UserGroupIcon;
                return (
                  <div key={service.id} className="card flex flex-col gap-3 rounded-[22px] p-6 sm:p-7">
                    <span aria-hidden className="grid h-12 w-12 place-items-center rounded-[15px] bg-accent-50 text-accent-text">
                      <Icon className="h-6 w-6" />
                    </span>
                    <h3 className="mt-1 font-display text-[1.35rem] font-semibold leading-tight text-ink-1">{service.title}</h3>
                    <p className="text-[15px] leading-relaxed text-ink-2">{service.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      <section className={services.length ? "s-section pt-0" : "s-section"} aria-labelledby="promise-heading">
        <div className="s-wrap">
          <div className="s-sec-head">
            <div>
              <span className="eyebrow eyebrow-rule">What we promise</span>
              <h2 id="promise-heading" className="s-display s-h2 text-ink-1">
                Three things we <Accent text="promise." />
              </h2>
            </div>
          </div>
          <Guarantees light />
        </div>
      </section>

      <StoriesSection stories={[]} testimonials={institutionQuotes.slice(0, 1)} className="pt-0" />

      <section className="s-wrap" aria-labelledby="inst-cta-heading">
        <div className="s-closer">
          <div className="s-closer-grid">
            <div>
              <h2 id="inst-cta-heading" className="s-display mt-0">Have a post to fill?</h2>
              <p>Tell us the subject, the grades and when you need them by. A ten-minute call starts it.</p>
            </div>
            <div className="s-closer-acts">
              <Link href="/contact?as=institution" className="btn btn-lg s-btn-ink">
                Tell us about a vacancy
              </Link>
              <Link href="/register?as=school" className="btn btn-lg s-btn-white">
                Register your institution
                <ArrowRightIcon aria-hidden className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
