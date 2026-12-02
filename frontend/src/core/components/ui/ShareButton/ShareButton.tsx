import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "../Toast";

interface ShareMessages {
  copied: string;
  failed: string;
}

async function sharePage({ copied, failed }: ShareMessages) {
  const url = window.location.href;
  if ("share" in navigator) {
    try {
      await navigator.share({ title: document.title, url });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast.success(copied);
  } catch {
    toast.error(failed);
  }
}

interface ShareButtonProps {
  label: string;
  className?: string;
  children: ReactNode;
}

export function ShareButton({ label, className, children }: ShareButtonProps) {
  const { t } = useTranslation();
  const messages = { copied: t("share.copied"), failed: t("share.failed") };
  return (
    <button type="button" className={className} aria-label={label} onClick={() => void sharePage(messages)}>
      {children}
    </button>
  );
}
