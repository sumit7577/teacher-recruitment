import { ArrowRightIcon, EnvelopeIcon, PhoneIcon } from "@heroicons/react/24/outline";
import type { Metadata } from "next";
import Link from "next/link";

import Avatar from "@/components/common/Avatar";
import Accent from "@/components/site/Accent";
import PageHero from "@/components/site/PageHero";
import StatsBand from "@/components/site/StatsBand";
import { serverGetData } from "@/networking/server";
import type { PublicSiteResp } from "@/networking/types";

export const metadata: Metadata = {
  title: "About",
  description: "Who we are, and the consultants you will actually be dealing with.",
};

export default async function AboutPage() {
  const site = await serverGetData<PublicSiteResp>("/v1/public/site/", { revalidate: 300 });
  const settings = site?.settings;
  const team = (site?.team ?? []).filter((member) => member.is_published !== false);

  return (
    <>
      <PageHero
        crumb="About"
        eyebrow="About us"
        title={<Accent text={settings?.about_heading || "About us"} />}
        lede={
          settings?.about_body ? <p className="whitespace-pre-line">{settings.about_body}</p> : settings?.tagline || null
        }
        actions={
          <>
            <Link href="/jobs" className="btn btn-accent btn-lg">
              See vacancies
              <ArrowRightIcon aria-hidden className="h-4 w-4" />
            </Link>
            <Link href="/contact" className="btn btn-glass btn-lg">Contact us</Link>
          </>
        }
      />

      {settings?.stats?.length ? <StatsBand stats={settings.stats} marquee={false} /> : null}

      {team.length ? (
        <section className="s-section" aria-labelledby="team-heading">
          <div className="s-wrap">
            <div className="s-sec-head">
              <div>
                <span className="eyebrow eyebrow-rule">The team</span>
                <h2 id="team-heading" className="s-display s-h2 text-ink-1">
                  The people you will be <Accent text="dealing with." />
                </h2>
              </div>
              <p className="s-lede max-w-[420px]">A named consultant per account, not a shared inbox.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {team.map((member) => (
                <div key={member.id} className="card flex flex-col gap-3.5 rounded-[22px] p-6">
                  {member.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={member.photo_url}
                      alt={member.name}
                      className="h-16 w-16 rounded-full border border-line object-cover"
                    />
                  ) : (
                    <Avatar name={member.name} size="lg" />
                  )}
                  <div>
                    <p className="font-display text-xl font-semibold leading-tight text-ink-1">{member.name}</p>
                    {member.role ? <p className="mt-0.5 text-sm text-ink-3">{member.role}</p> : null}
                  </div>
                  {member.bio ? <p className="text-[15px] leading-relaxed text-ink-2">{member.bio}</p> : null}
                  {member.phone || member.email ? (
                    <div className="mt-auto flex flex-wrap gap-2 pt-1">
                      {member.phone ? (
                        <a href={`tel:${member.phone}`} className="btn btn-outline btn-sm">
                          <PhoneIcon aria-hidden className="h-4 w-4" />
                          {member.phone}
                        </a>
                      ) : null}
                      {member.email ? (
                        <a href={`mailto:${member.email}`} className="btn btn-ghost btn-sm min-w-0">
                          <EnvelopeIcon aria-hidden className="h-4 w-4" />
                          <span className="truncate">{member.email}</span>
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className={team.length ? "s-wrap" : "s-wrap mt-[clamp(56px,6vw,96px)]"} aria-labelledby="about-cta-heading">
        <div className="s-closer">
          <div className="s-closer-grid">
            <div>
              <h2 id="about-cta-heading" className="s-display mt-0">Looking for a post, or filling one?</h2>
              <p>Either way, the office will call you back.</p>
            </div>
            <div className="s-closer-acts">
              <Link href="/jobs" className="btn btn-lg s-btn-ink">See vacancies</Link>
              <Link href="/contact" className="btn btn-lg s-btn-white">
                Contact us
                <ArrowRightIcon aria-hidden className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
