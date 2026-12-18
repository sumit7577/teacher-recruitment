"use client";

import type { Role } from "@/Hooks/useSession";

/**
 * "One door, two sides of the same hire."
 *
 * Three visible options, not four. Staff is a real audience but it is three people
 * in an office, and putting an "Office" tab beside Teacher and Institution tells
 * every visitor that an admin panel exists and roughly where. The office reaches
 * their sign-in by URL (`/login?as=staff`), which they are given once.
 *
 * A pill segmented control. Tabs rather than pressed buttons, because switching
 * changes the whole page — the promise beside the form and where it leads.
 */
export default function RoleSwitch({
  value, onChange,
}: {
  value: Role;
  onChange: (role: Role) => void;
}) {
  if (value === "staff") return null;

  return (
    <div className="seg flex w-full" role="tablist" aria-label="Who are you?">
      {([
        ["teacher", "I teach"],
        ["school", "I am hiring"],
        ["student", "I need a tutor"],
      ] as [Role, string][]).map(([role, label]) => (
        <button
          key={role}
          type="button"
          role="tab"
          aria-selected={value === role}
          onClick={() => onChange(role)}
          // Three labels in a 350px-wide phone: the padding gives first, so
          // the switch keeps one line and its height.
          className="flex-1 justify-center px-2 sm:px-3"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
