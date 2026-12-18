import type { DocumentKind, Stage } from "@/networking/types";

/**
 * Words for the codes the API sends where it does not also send a label.
 *
 * `missing_documents` on the profile is a list of kinds ("id_proof",
 * "graduation") and the vacancy's `application` carries a bare `stage`. Printing
 * those as they come is how "Still to upload: id_proof, graduation" reached a
 * teacher. Where the server does send a label — a held document's `kind_label`,
 * an application's `stage_label`, the kinds list on the documents endpoint —
 * that wins; these are the fallback, and match `be/app/taxonomy.py` and
 * `be/application/models.py` word for word.
 */
const DOCUMENT_LABELS: Record<string, string> = {
  cv: "CV / Resume",
  photo: "Photograph",
  signature: "Signature",
  id_proof: "ID proof",
  marksheet: "Marksheet",
  graduation: "Graduation certificate",
  post_graduation: "Post-graduation certificate",
  bed: "B.Ed certificate",
  deled: "D.El.Ed / NTT certificate",
  ctet: "CTET / TET scorecard",
  net: "NET / SET certificate",
  phd: "PhD certificate",
  rci: "RCI registration",
  experience: "Experience letter",
  salary_slip: "Salary slip",
  police: "Police verification",
  other: "Other",
};

/** A document kind in words — from the server's kinds list when we have it. */
export function documentLabel(kind: string, kinds?: Pick<DocumentKind, "kind" | "label">[]): string {
  return kinds?.find((entry) => entry.kind === kind)?.label ?? DOCUMENT_LABELS[kind] ?? kind.replace(/_/g, " ");
}

const STAGE_LABELS: Record<Stage, string> = {
  applied: "Applied",
  screening: "Documents being checked",
  shortlisted: "Shortlisted",
  demo_scheduled: "Demo class scheduled",
  demo_done: "Demo class done",
  interview: "Interview",
  offered: "Offer made",
  joined: "Joined",
  rejected: "Not selected",
  withdrawn: "Withdrawn by the teacher",
};

export function stageLabel(stage: Stage, fromServer?: string): string {
  return fromServer || STAGE_LABELS[stage] || stage;
}

/** Endings, not steps — nothing more will happen to these. */
export const CLOSED_STAGES: Stage[] = ["joined", "rejected", "withdrawn"];

/** "Rohit Mishra" → "Rohit". */
export function firstName(name: string): string {
  return name.replace(/\b(Dr|Mr|Mrs|Ms|Prof)\.?\s+/gi, "").trim().split(/\s+/)[0] ?? "";
}

/** "9123400001" → "+91 91234 00001". Anything that is not ten digits is shown
 *  as it came. */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  return digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}
