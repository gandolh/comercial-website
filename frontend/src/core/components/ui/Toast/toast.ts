import { Toast } from "@base-ui/react/toast";
import type { ReactNode } from "react";

export interface ToastData {
  render?: () => ReactNode;
}

export const toastManager = Toast.createToastManager<ToastData>();

interface ToastOptions {
  description?: ReactNode;
  timeout?: number;
}

type Variant = "info" | "success" | "error" | "warning";

const DEFAULT_TIMEOUT = 4000;

function show(type: Variant, message: ReactNode, { description, timeout }: ToastOptions = {}): string {
  return toastManager.add({
    title: message,
    description,
    type,
    timeout: timeout ?? (type === "error" ? 0 : DEFAULT_TIMEOUT),
    priority: type === "error" ? "high" : "low",
  });
}

export const toast = Object.assign((message: ReactNode, options?: ToastOptions) => show("info", message, options), {
  success: (message: ReactNode, options?: ToastOptions) => show("success", message, options),
  error: (message: ReactNode, options?: ToastOptions) => show("error", message, options),
  info: (message: ReactNode, options?: ToastOptions) => show("info", message, options),
  warning: (message: ReactNode, options?: ToastOptions) => show("warning", message, options),
  custom: (render: () => ReactNode, options?: Pick<ToastOptions, "timeout">) =>
    toastManager.add({
      type: "custom",
      data: { render },
      timeout: options?.timeout ?? DEFAULT_TIMEOUT,
    }),
  dismiss: (id?: string) => {
    toastManager.close(id);
  },
});
