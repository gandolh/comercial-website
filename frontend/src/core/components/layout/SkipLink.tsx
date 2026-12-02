import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";

function focusMain(event: MouseEvent<HTMLAnchorElement>) {
  const main = document.querySelector("main");
  if (!main) return;
  event.preventDefault();
  main.setAttribute("tabindex", "-1");
  main.focus();
}

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      onClick={focusMain}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-toast focus:rounded-control focus:bg-surface-container-lowest focus:px-4 focus:py-3 focus:text-body focus:font-semibold focus:text-on-surface focus:shadow-popup focus:outline-2 focus:outline-offset-2 focus:outline-on-nav-band-variant"
    >
      {t("nav.skipToContent")}
    </a>
  );
}
