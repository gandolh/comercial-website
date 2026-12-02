import { lazy } from "react";
import type { ModuleRoute } from "@app/routes/types";
import { signedInOnly } from "@app/routes/RequireSignIn";

export const favoritesRoutes: ModuleRoute[] = [
  {
    path: "/favorite",
    component: lazy(() =>
      import("../pages/FavoritesPage").then((m) => ({
        default: signedInOnly(m.FavoritesPage),
      })),
    ),
  },
];
