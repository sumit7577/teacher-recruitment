import {
  ChatBubbleOvalLeftEllipsisIcon,
  ClockIcon,
  EnvelopeIcon,
  MapPinIcon,
  PhoneIcon,
} from "@heroicons/react/24/outline";
import type { Metadata } from "next";

import Accent from "@/components/site/Accent";
import EnquiryForm from "@/components/site/EnquiryForm";
import PageHero from "@/components/site/PageHero";
import { serverGetData } from "@/networking/server";
import type { PublicSiteResp, VacancyFacets } from "@/networking/types";

export const metadata: Metadata = {
  title: "Contact",
  description: "Call the office, or tell us what you are looking for — whether you teach or you are hiring.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const asParam = Array.isArray(query.as) ? query.as[0] : query.as;
  const [site, facets] = await Promise.all([
    serverGetData<PublicSiteResp>("/v1/public/site/", { revalidate: 300 }),
    serverGetData<VacancyFacets>("/v1/public/vacancies/filters/", { revalidate: 300 }),
  ]);
  const settings = site?.settings;
  const hasDetails = Boolean(
    settings?.phone || settings?.whatsapp || settings?.email || settings?.address || settings?.office_hours,
  );

  return (
    <>
      <PageHero
        crumb="Contact"
        eyebrow="Contact"
        title={<Accent text="Talk to the office." />}
        lede="One form for both sides. Tell us whether you teach or you are hiring, and the right person calls you back."
      />

      <section className="s-wrap pt-10 sm:pt-14">
        <div className={hasDetails ? "grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-12" : "mx-auto max-w-3xl"}>
          {hasDetails ? (
            <div className="grid gap-3 lg:sticky lg:top-24">
              {settings?.phone ? (
                <Detail Icon={PhoneIcon} label="Phone" value={settings.phone} href={`tel:${settings.phone}`} />
              ) : null}
              {settings?.whatsapp ? (
                <Detail
                  Icon={ChatBubbleOvalLeftEllipsisIcon}
                  label="WhatsApp"
                  value={settings.whatsapp}
                  href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                />
              ) : null}
              {settings?.email ? (
                <Detail Icon={EnvelopeIcon} label="Email" value={settings.email} href={`mailto:${settings.email}`} />
              ) : null}
              {settings?.address ? <Detail Icon={MapPinIcon} label="Office" value={settings.address} /> : null}
              {settings?.office_hours ? <Detail Icon={ClockIcon} label="Hours" value={settings.office_hours} /> : null}
            </div>
          ) : null}

          <div className="min-w-0">
            <EnquiryForm
              posts={facets?.taxonomy.posts ?? []}
              experience={facets?.taxonomy.experience ?? []}
              institutions={facets?.taxonomy.institutions ?? []}
              initialSide={asParam === "institution" ? "institution" : "teacher"}
            />
          </div>
        </div>
      </section>
    </>
  );
}

function Detail({
  Icon, label, value, href,
}: {
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  value: string;
  href?: string;
}) {
  const body = (
    <>
      <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-accent-50 text-accent-text">
        <Icon aria-hidden className="h-5 w-5" />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="section-label">{label}</span>
        <span className="whitespace-pre-line break-words text-[15px] font-semibold text-ink-1">{value}</span>
      </span>
    </>
  );
  const box = "card flex items-start gap-3.5 rounded-[18px] p-4";
  return href ? (
    <a href={href} className={`${box} card-click`} rel="noopener noreferrer">{body}</a>
  ) : (
    <div className={box}>{body}</div>
  );
}
