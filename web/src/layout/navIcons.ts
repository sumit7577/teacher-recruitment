import {
  AcademicCapIcon,
  BellIcon,
  BriefcaseIcon,
  BuildingOffice2Icon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  CreditCardIcon,
  FlagIcon,
  HeartIcon,
  HomeIcon,
  InboxIcon,
  MegaphoneIcon,
  UserCircleIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";

/** A name → component lookup rather than dynamic imports: the set is fixed, and a
 *  lookup that cannot fail beats an import that can. Shared by the sidebar and
 *  the phone tab bar so an item looks the same in both. */
export const NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  home: HomeIcon,
  briefcase: BriefcaseIcon,
  clipboard: ClipboardDocumentListIcon,
  user: UserCircleIcon,
  users: UsersIcon,
  building: BuildingOffice2Icon,
  bell: BellIcon,
  inbox: InboxIcon,
  cog: Cog6ToothIcon,
  card: CreditCardIcon,
  heart: HeartIcon,
  chat: ChatBubbleLeftRightIcon,
  flag: FlagIcon,
  academic: AcademicCapIcon,
  megaphone: MegaphoneIcon,
};
