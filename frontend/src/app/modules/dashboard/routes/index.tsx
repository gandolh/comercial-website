import { lazy } from "react";
import type { ModuleRoute } from "@app/routes/types";
import { signedInOnly } from "@app/routes/RequireSignIn";

export const dashboardRoutes: ModuleRoute[] = [
  {
    path: "/cont",
    component: lazy(() =>
      import("../pages/DashboardPage").then((m) => ({
        default: signedInOnly(m.DashboardPage),
      })),
    ),
  },
  {
    path: "/cont/anunturi",
    component: lazy(() =>
      import("../pages/MyListingsPage").then((m) => ({
        default: signedInOnly(m.MyListingsPage),
      })),
    ),
  },
];
