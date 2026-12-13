import {
  BarChart3,
  BookHeart,
  Bot,
  Dumbbell,
  LayoutDashboard,
  NotebookPen,
  Salad,
  Scale,
  Settings,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/nutrition", label: "Nutrition", icon: Salad },
  { href: "/diary", label: "Food Diary", icon: NotebookPen },
  { href: "/weight", label: "Weight Progress", icon: Scale },
  { href: "/workouts", label: "Workouts", icon: Dumbbell },
  { href: "/budget", label: "Budget Tracker", icon: Wallet },
  { href: "/journal", label: "Food Journal", icon: BookHeart },
  { href: "/coach", label: "AI Coach", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const BRAND_ICON = BarChart3;
