import { useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@core/components/ui/Button";
import { Link } from "@core/lib/router";

const STORAGE_KEY = "cookie_consent";

export function CookieConsent() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(() => !localStorage.getItem(STORAGE_KEY));

  const bannerRef = useRef<HTMLDivElement>(null);
  const cameFrom = useRef<Element | null>(null);
  const restoreFocus = useRef(false);

  useLayoutEffect(() => {
    if (visible || !restoreFocus.current) return;
    restoreFocus.current = false;
    const back = cameFrom.current;
    const usable = back instanceof HTMLElement && back.isConnected && !back.closest("a[href='#main']");
    if (usable) {
      back.focus();
      return;
    }
    const main = document.querySelector("main");
    if (!main) return;
    main.setAttribute("tabindex", "-1");
    main.focus();
  }, [visible]);

  function close() {
    restoreFocus.current = !!bannerRef.current?.contains(document.activeElement);
    setVisible(false);
  }

  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    const from = event.relatedTarget;
    if (from instanceof Element && !event.currentTarget.contains(from)) cameFrom.current = from;
  }

  function handleAccept() {
    localStorage.setItem(STORAGE_KEY, "accepted");
    close();
  }

  function handleReject() {
    localStorage.setItem(STORAGE_KEY, "rejected");
    close();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") close();
  }

  if (!visible) return null;

  return (
    <div
      ref={bannerRef}
      role="dialog"
      aria-modal="false"
      aria-label={t("cookies.bannerLabel")}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      className="fixed right-0 bottom-0 left-0 z-overlay border-t border-outline-variant bg-surface shadow-popup max-md:bottom-[calc(4rem+env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto flex max-w-310 flex-col items-start gap-4 px-4 py-4 sm:flex-row sm:items-center sm:px-8 sm:py-5">
        <div className="flex-1 text-sm text-on-surface-variant">
          <p>
            {t("cookies.bannerText")}{" "}
            <Link
              to="/confidentialitate"
              className="text-primary underline underline-offset-2 hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {t("cookies.policyLink")}
            </Link>
            .
          </p>
        </div>

        <div className="flex shrink-0 flex-row gap-3">
          <Button variant="secondary" size="sm" onClick={handleReject} aria-label={t("cookies.rejectAll")}>
            {t("cookies.rejectAll")}
          </Button>
          <Button variant="primary" size="sm" onClick={handleAccept} aria-label={t("cookies.acceptAll")}>
            {t("cookies.acceptAll")}
          </Button>
        </div>
      </div>
    </div>
  );
}
