import { describe, expect, it } from "vitest";
import { wardErrorMessage } from "./ward";

describe("wardErrorMessage", () => {
  it("gives a quiet line for a sign-in cancelled at Ward", () => {
    expect(wardErrorMessage("cancelled")).toBe("Autentificarea cu Ward a fost anulată.");
  });

  it("falls back to the generic line for an unknown code", () => {
    expect(wardErrorMessage("something_else")).toBe("Autentificarea cu Ward nu a reușit. Încearcă din nou.");
  });
});
