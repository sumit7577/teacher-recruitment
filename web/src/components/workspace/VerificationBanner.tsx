import Link from "next/link";

import Banner from "@/components/common/Banner";
import type { SchoolResp } from "@/networking/types";

/**
 * What stands between a school and its vacancies going live. Hidden once the
 * school is verified and nothing is outstanding.
 */
export default function VerificationBanner({ school }: { school: SchoolResp }) {
  if (school.is_verified && !school.outstanding.length) return null;
  const rejected = school.status === "rejected";

  return (
    <Banner
      tone={rejected ? "bad" : "warn"}
      title={
        rejected
          ? "We need something more from you"
          : school.is_verified
            ? "Your profile is missing a few things"
            : "Your institution is being verified"
      }
      action={
        <Link href="/school/profile" className="btn btn-outline btn-sm">
          Open our profile
        </Link>
      }
    >
      {rejected && school.rejection_reason
        ? school.rejection_reason
        : school.outstanding.length
          ? `Still outstanding: ${school.outstanding.join(", ")}.`
          : "Our office is checking your details — usually within a day. You can post vacancies in the meantime; they go live once we confirm."}
    </Banner>
  );
}
