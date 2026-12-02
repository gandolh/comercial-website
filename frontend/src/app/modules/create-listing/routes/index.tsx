import { lazy } from "react";
import type { ModuleRoute } from "@app/routes/types";
import { signedInOnly } from "@app/routes/RequireSignIn";

export const createListingRoutes: ModuleRoute[] = [
  {
    path: "/adauga-anunt",
    component: lazy(() =>
      import("../pages/CreateListingPage").then((m) => ({
        default: signedInOnly(m.CreateListingPage),
      })),
    ),
  },
  {
    path: "/adauga-anunt/:draftId",
    component: lazy(() =>
      import("../pages/CreateListingPage").then((m) => ({
        default: signedInOnly(m.CreateListingPage),
      })),
    ),
  },
];
