import type { Role } from "@/Hooks/useSession";

export interface NavItem {
  href: string;
  label: string;
  /** A Heroicons outline name, resolved by AppSidebar's own lookup. */
  icon: string;
  /** Match child routes too — /panel/vacancies/abc should light /panel/vacancies. */
  nested?: boolean;
  /** The sidebar heading this item sits under. Consecutive items share one. */
  group: string;
  /** Shown in the phone tab bar, under this shorter label. Four per workspace. */
  mobile?: string;
}

/**
 * The four workspaces' navigation, in one file.
 *
 * Together rather than in each layout because they have to stay comparable: the
 * same concept should sit in the same place in all of them, and a teacher's
 * "Applications" and a school's "Applicants" are the same screen seen from either
 * end. Keeping them side by side is what makes that visible.
 *
 * Grouped, because eleven flat links is a list nobody reads: the work comes
 * first, then the people you are talking to, then your own account.
 */
export const NAV: Record<Role, NavItem[]> = {
  teacher: [
    { href: "/teacher", label: "Dashboard", icon: "home", group: "Work", mobile: "Home" },
    { href: "/teacher/vacancies", label: "Vacancies", icon: "briefcase", nested: true, group: "Work", mobile: "Vacancies" },
    { href: "/teacher/applications", label: "My applications", icon: "clipboard", nested: true, group: "Work", mobile: "Applied" },
    { href: "/teacher/tuitions", label: "Home tuition", icon: "academic", group: "Work" },
    { href: "/teacher/interests", label: "Interest", icon: "heart", group: "Connect" },
    { href: "/teacher/messages", label: "Messages", icon: "chat", nested: true, group: "Connect", mobile: "Messages" },
    { href: "/teacher/notifications", label: "Notifications", icon: "bell", group: "Connect" },
    { href: "/teacher/profile", label: "My profile", icon: "user", nested: true, group: "You" },
    { href: "/teacher/billing", label: "Payments", icon: "card", group: "You" },
  ],
  student: [
    { href: "/student", label: "Dashboard", icon: "home", group: "Tuition", mobile: "Home" },
    { href: "/student/requirements", label: "What we need", icon: "clipboard", nested: true, group: "Tuition", mobile: "Our needs" },
    { href: "/student/teachers", label: "Find a tutor", icon: "user", nested: true, group: "Tuition", mobile: "Tutors" },
    { href: "/student/interests", label: "Interest", icon: "heart", group: "Connect" },
    { href: "/student/messages", label: "Messages", icon: "chat", nested: true, group: "Connect", mobile: "Messages" },
    { href: "/student/profile", label: "Our details", icon: "building", group: "Account" },
  ],
  school: [
    { href: "/school", label: "Dashboard", icon: "home", group: "Hiring", mobile: "Home" },
    { href: "/school/vacancies", label: "Our vacancies", icon: "briefcase", nested: true, group: "Hiring", mobile: "Vacancies" },
    { href: "/school/applicants", label: "Applicants", icon: "users", nested: true, group: "Hiring", mobile: "Applicants" },
    { href: "/school/teachers", label: "Find teachers", icon: "user", nested: true, group: "Hiring" },
    { href: "/school/interests", label: "Interest", icon: "heart", group: "Connect" },
    { href: "/school/messages", label: "Messages", icon: "chat", nested: true, group: "Connect", mobile: "Messages" },
    { href: "/school/profile", label: "Our institution", icon: "building", group: "Account" },
    { href: "/school/billing", label: "Payments", icon: "card", group: "Account" },
  ],
  staff: [
    { href: "/panel", label: "Dashboard", icon: "home", group: "Recruitment", mobile: "Home" },
    { href: "/panel/vacancies", label: "Vacancies", icon: "briefcase", nested: true, group: "Recruitment", mobile: "Vacancies" },
    { href: "/panel/applications", label: "Applications", icon: "clipboard", nested: true, group: "Recruitment", mobile: "Applications" },
    { href: "/panel/teachers", label: "Teachers", icon: "user", nested: true, group: "Recruitment", mobile: "Teachers" },
    { href: "/panel/schools", label: "Institutions", icon: "building", nested: true, group: "Recruitment" },
    { href: "/panel/students", label: "Students", icon: "users", nested: true, group: "People" },
    { href: "/panel/reports", label: "Reports", icon: "flag", group: "People" },
    { href: "/panel/payments", label: "Payments", icon: "card", nested: true, group: "Money" },
    { href: "/panel/enquiries", label: "Enquiries", icon: "inbox", group: "Website & outreach" },
    { href: "/panel/notifications", label: "Push", icon: "megaphone", group: "Website & outreach" },
    { href: "/panel/site", label: "Website text", icon: "cog", nested: true, group: "Website & outreach" },
  ],
};

export const WORKSPACE_NAME: Record<Role, string> = {
  teacher: "Teacher",
  school: "Institution",
  student: "Student",
  staff: "Office",
};

/** The nav item a path belongs to — the longest href that matches wins. */
export function navItemFor(role: Role, pathname: string): NavItem | undefined {
  return [...NAV[role]]
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

export function isActive(item: NavItem, pathname: string): boolean {
  return item.nested ? pathname === item.href || pathname.startsWith(`${item.href}/`) : pathname === item.href;
}
