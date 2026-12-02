import { describe, it, expect } from "vitest";
import { inflateSync } from "node:zlib";
import { placeholderPng, PLACEHOLDER_HEIGHT, PLACEHOLDER_WIDTH } from "./placeholder-png.js";

describe("placeholderPng", () => {
  const png = placeholderPng("Pachet de iconițe", "#9a2617");

  it("is a PNG of 640 by 400", () => {
    expect(png.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    expect(png.readUInt32BE(16)).toBe(640);
    expect(png.readUInt32BE(20)).toBe(400);
  });

  it("decodes to one palette index per pixel", () => {
    const at = png.indexOf("IDAT") + 4;
    const length = png.readUInt32BE(at - 8);
    const pixels = inflateSync(png.subarray(at, at + length));
    expect(pixels.length).toBe((PLACEHOLDER_WIDTH + 1) * PLACEHOLDER_HEIGHT);
  });

  it("stays under 2 KB for any title", () => {
    for (const title of ["a", "Ebook: Ghid Complet de Marketing Digital", "Șablon de prezentare — 20 de diapozitive"]) {
      expect(placeholderPng(title, "#2d6a4f").length).toBeLessThan(2048);
    }
    expect(png.length).toBeLessThan(2048);
  });

  it("gives the same bytes for the same title and colour, and others for another title", () => {
    expect(placeholderPng("Pachet de iconițe", "#9a2617").equals(png)).toBe(true);
    expect(placeholderPng("Alt titlu", "#9a2617").equals(png)).toBe(false);
  });
});
