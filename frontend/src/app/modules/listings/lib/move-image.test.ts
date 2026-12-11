import { describe, expect, it } from "vitest";

import { moveImage } from "./move-image";

interface Image {
  id: string;
  position: number;
}
const images: Image[] = ["a", "b", "c"].map((id, position) => ({ id, position }));
const ids = (list: Image[] | null) => list?.map((image) => image.id);

describe("moveImage", () => {
  it("moves a picture later, then earlier, and renumbers the positions", () => {
    const later = moveImage(images, "a", 1);
    expect(ids(later)).toEqual(["b", "a", "c"]);
    expect(later?.map((image) => image.position)).toEqual([0, 1, 2]);
    expect(ids(moveImage(later ?? [], "a", -1))).toEqual(["a", "b", "c"]);
  });

  it("refuses to move the first picture earlier or the last later", () => {
    expect(moveImage(images, "a", -1)).toBeNull();
    expect(moveImage(images, "c", 1)).toBeNull();
  });

  it("returns null for an unknown picture", () => {
    expect(moveImage(images, "zz", 1)).toBeNull();
  });
});
