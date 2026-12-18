/**
 * The words the site puts beside the taxonomy — what a level covers and the
 * qualification that decides it. Static on purpose: they describe the Indian
 * school system, not this firm's data, and they do not change week to week.
 * Every COUNT shown beside them comes from the live facets.
 */

export const LEVEL: Record<string, { name: string; grades: string; req: string }> = {
  pre_primary: { name: "Pre-primary", grades: "Nursery – UKG", req: "NTT / Montessori" },
  prt: { name: "PRT", grades: "Classes I – V", req: "D.El.Ed or B.Ed + CTET" },
  tgt: { name: "TGT", grades: "Classes VI – X", req: "Graduate + B.Ed + CTET" },
  pgt: { name: "PGT", grades: "Classes XI – XII", req: "Post-graduate + B.Ed" },
  faculty: { name: "College faculty", grades: "UG & PG", req: "NET / SET or PhD" },
  leadership: { name: "Leadership", grades: "Whole school", req: "M.Ed + 6 yrs experience" },
};

/** "PGT — Post Graduate Teacher" → "PGT". The taxonomy label is written for a
 *  form; on a chip or a rung the part before the dash is the whole point. */
export function shortPost(label: string): string {
  return label.split("—")[0].trim();
}

/** The board's institution-type tabs, plural, as the prototype words them. */
export const TYPE_TAB: Record<string, string> = {
  pre_school: "Pre-schools",
  school: "Schools",
  college: "Colleges",
  university: "Universities",
  coaching: "Coaching",
};

/** The board's heading when one type is chosen. */
export const TYPE_TITLE: Record<string, string> = {
  pre_school: "Pre-school jobs",
  school: "School jobs",
  college: "College jobs",
  university: "University jobs",
  coaching: "Coaching jobs",
};

/** "1,200+" → ["1,200", "+"], so the suffix can sit as a small accent mark. */
export function splitStat(value: string): [string, string] {
  const match = /^(.*?)([+%])$/.exec(value.trim());
  return match ? [match[1], match[2]] : [value, ""];
}
