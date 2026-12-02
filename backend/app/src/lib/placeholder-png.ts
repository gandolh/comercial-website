import { crc32, deflateSync } from "node:zlib";

export const PLACEHOLDER_WIDTH = 640;
export const PLACEHOLDER_HEIGHT = 400;

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

type Rgb = readonly [number, number, number];

function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}

function seedFrom(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ (ch.codePointAt(0) ?? 0), 16777619) >>> 0;
  return h;
}

function mix(a: Rgb, b: Rgb, amount: number): Rgb {
  return [0, 1, 2].map((i) => Math.round((a[i] ?? 0) * (1 - amount) + (b[i] ?? 0) * amount)) as unknown as Rgb;
}

export function parseHexColour(colour: string): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(colour);
  if (!m?.[1]) throw new Error(`not a #rrggbb colour: ${colour}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function placeholderPng(title: string, colour: string): Buffer {
  const base = parseHexColour(colour);
  const palette: Rgb[] = [
    base,
    mix(base, [255, 255, 255], 0.28),
    mix(base, [0, 0, 0], 0.22),
    mix(base, [255, 255, 255], 0.5),
  ];
  const seed = seedFrom(title);
  const circles = [0, 1].map((i) => {
    const s = (seed >>> (i * 11)) & 0x7ff;
    return {
      cx: 90 + ((s * 7) % 460),
      cy: 80 + ((s * 13) % 240),
      r: 70 + ((s >> 3) % 90),
    };
  });
  const [a, b] = circles as [(typeof circles)[number], (typeof circles)[number]];
  const inside = (c: typeof a, x: number, y: number) => (x - c.cx) ** 2 + (y - c.cy) ** 2 <= c.r ** 2;

  const stride = PLACEHOLDER_WIDTH + 1;
  const raw = Buffer.alloc(stride * PLACEHOLDER_HEIGHT);
  for (let y = 0; y < PLACEHOLDER_HEIGHT; y++) {
    const row = y * stride;
    raw[row] = 0;
    for (let x = 0; x < PLACEHOLDER_WIDTH; x++) {
      const inA = inside(a, x, y);
      const inB = inside(b, x, y);
      raw[row + 1 + x] = inA && inB ? 3 : inA ? 1 : inB ? 2 : 0;
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(PLACEHOLDER_WIDTH, 0);
  header.writeUInt32BE(PLACEHOLDER_HEIGHT, 4);
  header[8] = 8;
  header[9] = 3;
  return Buffer.concat([
    SIGNATURE,
    chunk("IHDR", header),
    chunk("PLTE", Buffer.from(palette.flat())),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
