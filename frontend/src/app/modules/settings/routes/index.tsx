import { lazy } from "react";
import type { ModuleRoute } from "@app/routes/types";
import { signedInOnly } from "@app/routes/RequireSignIn";

export const settingsRoutes: ModuleRoute[] = [
  {
    path: "/cont/setari",
    component: lazy(() =>
      import("../pages/SettingsPage").then((m) => ({
        default: signedInOnly(m.SettingsPage),
      })),
    ),
  },
];
