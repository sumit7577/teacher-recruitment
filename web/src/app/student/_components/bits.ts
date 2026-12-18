/** "Good morning" / "Good afternoon" / "Good evening", by the clock on the
 *  device — the person reading it is the one whose evening it is. */
export function greeting(now = new Date()): string {
  const hour = now.getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** The first name, for a greeting — "Sunita Gupta" → "Sunita". */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

/** The same list of classes the API accepts, in the order a parent reads them. */
export const CLASSES = [
  ["nursery", "Nursery"], ["lkg", "LKG"], ["ukg", "UKG"],
  ...Array.from({ length: 12 }, (_, i) => [String(i + 1), `Class ${i + 1}`]),
] as const;
