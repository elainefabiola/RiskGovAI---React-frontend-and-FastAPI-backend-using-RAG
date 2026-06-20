import {
  BookOpen,
  Globe,
} from "lucide-react";

export type NavItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Compliance",
    items: [
      { id: "normas", label: "Search Norms", icon: <BookOpen size={18} /> },
      { id: "jurisdicoes", label: "Compare Jurisdictions", icon: <Globe size={18} /> },
    ],
  },
];

export function getVisibleNavGroups(): NavGroup[] {
  return NAV_GROUPS;
}
