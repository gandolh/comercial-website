import { lazy } from "react";
import type { ModuleRoute } from "@app/routes/types";
import { signedInOnly } from "@app/routes/RequireSignIn";

export const ordersRoutes: ModuleRoute[] = [
  {
    path: "/comenzi",
    component: lazy(() =>
      import("../pages/MyOrdersPage").then((m) => ({
        default: signedInOnly(m.MyOrdersPage),
      })),
    ),
  },
  {
    path: "/comenzi/confirmare",
    component: lazy(() =>
      import("../pages/OrderConfirmationPage").then((m) => ({
        default: signedInOnly(m.OrderConfirmationPage),
      })),
    ),
  },
];
