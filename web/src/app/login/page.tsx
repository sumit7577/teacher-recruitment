import type { Metadata } from "next";

import { authSiteFrom } from "@/components/auth/AuthPanel";
import SignInForm from "@/components/auth/SignInForm";
import { roleFromParam } from "@/Hooks/roleParam";
import type { Role } from "@/Hooks/useSession";
import { serverGetData } from "@/networking/server";
import type { PublicSiteResp } from "@/networking/types";

export const metadata: Metadata = {
  title: "Sign in",
  // Behind a login, so there is nothing here for an index — and robots.ts
  // disallows it too. Both, because one of them is advisory.
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const asParam = one(params.as);
  const role: Role = roleFromParam(asParam);
  // The brand and one real testimonial per side, for the panel beside the
  // form. Public and cached; null costs the quote, not the page.
  const site = await serverGetData<PublicSiteResp>("/v1/public/site/", { revalidate: 300 });
  return <SignInForm initialRole={role} next={one(params.next) || undefined} site={authSiteFrom(site)} />;
}
