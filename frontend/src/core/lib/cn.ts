import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      font: ["cap", "headline", "body", "label"],
      shadow: ["ambient", "band", "bar", "card", "focus", "focus-error", "popup", "search"],
      radius: ["control"],
      text: ["hero", "title", "price", "body", "card-title", "control", "label"],
    },
    classGroups: {
      z: [{ z: ["nav", "overlay", "popup", "toast"] }],
    },
  },
  override: {
    conflictingClassGroups: { "font-size": [] },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
