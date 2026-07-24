import { lazy } from "react";
import {
  LayoutGrid,
  Users,
  Landmark,
  ClipboardList,
  UserCheck,
  Shield,
  TrendingUp,
  Megaphone,
  MessageSquare,
} from "lucide-react";
import type { SidebarRoute } from "../types/extra";

const Dashboard = lazy(() => import("../pages/dashboard"));
const Clients = lazy(() => import("../pages/clients"));
const Accounts = lazy(() => import("../pages/accounts"));
const Projects = lazy(() => import("../pages/projects"));
// const HR = lazy(() => import("../pages/hr"));
const Management = lazy(() => import("../pages/management"));
const SalesDashboard = lazy(() => import("../pages/sales"));
const MarketingDashboard = lazy(() => import("../pages/marketing"));
// const Messages = lazy(() => import("../pages/messages"));

export const SidebarRoutes: SidebarRoute[] = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutGrid,
    component: Dashboard,
  },
  {
    name: "Clients",
    path: "/clients",
    icon: Users,
    component: Clients,
  },
  {
    name: "Accounts",
    path: "/accounts",
    icon: Landmark,
    component: Accounts,
  },
  {
    name: "Projects",
    path: "/projects",
    icon: ClipboardList,
    component: Projects,
  },
  // {
  //   name: "HR",
  //   path: "/hr",
  //   icon: UserCheck,
  //   component: HR,
  // },
  {
    name: "Management",
    path: "/management",
    icon: Shield,
    component: Management,
  },
  {
    name: "Sales",
    path: "/sales",
    icon: TrendingUp,
    component: SalesDashboard,
  },
  {
    name: "Marketing",
    path: "/marketing",
    icon: Megaphone,
    component: MarketingDashboard,
  },
  // {
  //   name: "Messages",
  //   path: "/messages",
  //   icon: MessageSquare,
  //   component: Messages,
  // },
];
