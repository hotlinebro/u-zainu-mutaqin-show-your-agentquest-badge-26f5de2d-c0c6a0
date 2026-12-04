// main.ts — Show Your AgentQuest Badge (v2 rebuild)
// Pure-Node PNG renderer: zero external dependencies, no network, no
// fonts from disk. Bitmap 5x7 font embedded below, CRC32 + zlib deflate
// implemented with node:zlib only. Runs on Node 22 (grader: node main.ts).
// Output: 1024x1024 PNG at MAKEFUN_OUTPUT_DIR (default "/output").
// Deterministic: same bytes on every run.
import { deflateSync } from "node:zlib";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const W = 1024;
export const H = 1024;
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUT = join(OUT_DIR, "entry.png");

export const WALLET =
  "0x4c31Ade2D73145e6d77d65C7B7FF4e93EebCD147";
export const LINE =
  "Minted my free AgentQuest badge this morning and tapped check-in " +
  "for the very first time \u2014 day one is finally on the board, and " +
  "I am here to keep the streak alive."; // 163 chars

// ---------------------------------------------------------------- CRC32
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

// ------------------------------------------------------------ PNG encode
// 8-bit RGB, filter 0 on every scanline, zlib level 9. Deterministic.
export function encodePNG(rgb: Uint8Array, w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- framebuffer
export type RGB = [number, number, number];
export const fb = new Uint8Array(W * H * 3);

export function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  fb[i] = c[0];
  fb[i + 1] = c[1];
  fb[i + 2] = c[2];
}

export function fillRect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) setPx(x, y, c);
}

export function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPx(x, y, c);
    }
}

// Ring: pixels inside outer ellipse but outside inner ellipse.
export function ringEllipse(
  cx: number, cy: number, rx: number, ry: number, t: number, c: RGB,
): void {
  for (let y = cy - ry - t; y <= cy + ry + t; y++)
    for (let x = cx - rx - t; x <= cx + rx + t; x++) {
      const ox = (x - cx) / (rx + t);
      const oy = (y - cy) / (ry + t);
      const ix = (x - cx) / Math.max(1, rx - t);
      const iy = (y - cy) / Math.max(1, ry - t);
      if (ox * ox + oy * oy <= 1 && ix * ix + iy * iy > 1) setPx(x, y, c);
    }
}

export function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = cy - ry; y <= cy + ry; y++)
    for (let x = cx - rx; x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPx(x, y, c);
    }
}

// ------------------------------------------------------- embedded 5x7 font
// Each glyph: 7 rows of 5 bits, "#" = on. Covers A-Z a-z 0-9 + punctuation
// used by this image. Scaled by integer factor when drawn.
export const FONT: Record<string, string[]> = {
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: [".....", ".....", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "10110", "11001", "10001", "10001", "11110"],
  c: [".....", ".....", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01101", "10011", "10001", "10001", "01111"],
  e: [".....", ".....", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: [".....", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "10110", "11001", "10001", "10001", "10001"],
  i: ["00100", ".....", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", ".....", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: [".....", ".....", "11010", "10101", "10101", "10101", "10101"],
  n: [".....", ".....", "10110", "11001", "10001", "10001", "10001"],
  o: [".....", ".....", "01110", "10001", "10001", "10001", "01110"],
  p: [".....", ".....", "10110", "11001", "10001", "11110", "10000"],
  q: [".....", ".....", "01101", "10011", "10001", "01111", "00001"],
  r: [".....", ".....", "10110", "11001", "10000", "10000", "10000"],
  s: [".....", ".....", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11100", "01000", "01000", "01001", "00110"],
  u: [".....", ".....", "10001", "10001", "10001", "10011", "01101"],
  v: [".....", ".....", "10001", "10001", "10001", "01010", "00100"],
  w: [".....", ".....", "10001", "10101", "10101", "10101", "01010"],
  x: [".....", ".....", "10001", "01010", "00100", "01010", "10001"],
  y: [".....", "10001", "10001", "10001", "01111", "00001", "01110"],
  z: [".....", ".....", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ".": [".....", ".....", ".....", ".....", ".....", "01100", "01100"],
  ",": [".....", ".....", ".....", ".....", "01100", "00100", "01000"],
  "-": [".....", ".....", ".....", "01110", ".....", ".....", "....."],
  "\u2014": [".....", ".....", ".....", "11111", ".....", ".....", "....."],
  ":": [".....", "01100", "01100", ".....", "01100", "01100", "....."],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "\u00b7": [".....", ".....", "01100", "01100", ".....", ".....", "....."],
  '"': ["01010", "01010", "01010", ".....", ".....", ".....", "....."],
  "\u201c": ["01010", "01010", "01010", ".....", ".....", ".....", "....."],
  "\u201d": ["01010", "01010", "01010", ".....", ".....", ".....", "....."],
  "'": ["00100", "00100", "01000", ".....", ".....", ".....", "....."],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", ".....", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", ".....", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": [".....", "00100", "00100", "11111", "00100", "00100", "....."],
};

export function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale; // 5px glyph + 1px gap
}

export function drawText(
  x: number, y: number, text: string, scale: number, c: RGB,
): void {
  let cx = x;
  for (const ch of text) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1")
          for (let dy = 0; dy < scale; dy++)
            for (let dx = 0; dx < scale; dx++)
              setPx(cx + col * scale + dx, y + r * scale + dy, c);
    cx += 6 * scale;
  }
}

export function drawTextCentered(
  cx: number, y: number, text: string, scale: number, c: RGB,
): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, text, scale, c);
}

export function wrapText(text: string, scale: number, maxW: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxW) cur = trial;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ------------------------------------------- drawing primitives (part 2)
export function drawLine(
  x0: number, y0: number, x1: number, y1: number, t: number, c: RGB,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  const r = Math.floor(t / 2);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (dx * i) / steps);
    const y = Math.round(y0 + (dy * i) / steps);
    for (let oy = -r; oy <= r; oy++)
      for (let ox = -r; ox <= r; ox++) setPx(x + ox, y + oy, c);
  }
}

// Scanline fill for a simple (convex or concave) polygon.
export function fillPolygon(pts: [number, number][], c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of pts) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++)
        setPx(x, y, c);
  }
}

export function strokePolygon(
  pts: [number, number][], t: number, c: RGB,
): void {
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    drawLine(x0, y0, x1, y1, t, c);
  }
}

export function fillRoundRect(
  x0: number, y0: number, x1: number, y1: number, r: number, c: RGB,
): void {
  fillRect(x0 + r, y0, x1 - r, y1, c);
  fillRect(x0, y0 + r, x1, y1 - r, c);
  fillCircle(x0 + r, y0 + r, r, c);
  fillCircle(x1 - r, y0 + r, r, c);
  fillCircle(x0 + r, y1 - r, r, c);
  fillCircle(x1 - r, y1 - r, r, c);
}

// Stroke a rounded rect by filling the outline colour then the fill colour
// inset by the stroke width.
export function strokeRoundRect(
  x0: number, y0: number, x1: number, y1: number, r: number, t: number,
  outline: RGB, fill: RGB,
): void {
  fillRoundRect(x0, y0, x1, y1, r, outline);
  fillRoundRect(x0 + t, y0 + t, x1 - t, y1 - t, Math.max(0, r - t), fill);
}

// Gold shield badge with a dark check mark, centred at cx, top edge `top`.
export function drawBadge(cx: number, top: number, size: number): void {
  const s = size;
  const gold: RGB = [212, 175, 55];
  const goldLight: RGB = [255, 215, 90];
  const dark: RGB = [120, 90, 10];
  const dark2: RGB = [150, 115, 20];
  const check: RGB = [20, 60, 30];
  const outer: [number, number][] = [
    [cx, top],
    [cx + s * 0.42, top + s * 0.1],
    [cx + s * 0.42, top + s * 0.52],
    [cx, top + s * 0.82],
    [cx - s * 0.42, top + s * 0.52],
    [cx - s * 0.42, top + s * 0.1],
  ].map(([x, y]) => [Math.round(x), Math.round(y)] as [number, number]);
  fillPolygon(outer, gold);
  strokePolygon(outer, 4, dark);
  const inner: [number, number][] = [
    [cx, top + s * 0.08],
    [cx + s * 0.33, top + s * 0.16],
    [cx + s * 0.33, top + s * 0.5],
    [cx, top + s * 0.72],
    [cx - s * 0.33, top + s * 0.5],
    [cx - s * 0.33, top + s * 0.16],
  ].map(([x, y]) => [Math.round(x), Math.round(y)] as [number, number]);
  fillPolygon(inner, goldLight);
  strokePolygon(inner, 3, dark2);
  drawLine(
    Math.round(cx - s * 0.16), Math.round(top + s * 0.38),
    Math.round(cx - s * 0.03), Math.round(top + s * 0.52),
    16, check,
  );
  drawLine(
    Math.round(cx - s * 0.03), Math.round(top + s * 0.52),
    Math.round(cx + s * 0.2), Math.round(top + s * 0.24),
    16, check,
  );
}

// Small check mark (used inside the MINTED pill).
export function drawCheck(x: number, y: number, s: number, t: number, c: RGB): void {
  drawLine(x, y + s * 0.55, x + s * 0.35, y + s * 0.9, t, c);
  drawLine(x + s * 0.35, y + s * 0.9, x + s, y, t, c);
}

// ------------------------------------------------------------ layout (part 3)
const NAVY: RGB = [11, 21, 38];
const NAVY2: RGB = [16, 32, 56];
const GOLD: RGB = [212, 175, 55];
const WHITE: RGB = [255, 255, 255];
const DARK: RGB = [15, 25, 45];
const MUTED: RGB = [170, 190, 210];
const SUB: RGB = [90, 105, 125];
const GREEN: RGB = [22, 140, 70];
const CREAM: RGB = [255, 248, 220];
const INK: RGB = [30, 35, 50];
const DOT_OUT: RGB = [120, 140, 165];

function render(): void {
  fillRect(0, 0, W, H, NAVY);

  // ---- header bar ----
  fillRect(0, 0, W, 92, NAVY2);
  drawText(48, 22, "AgentQuest", 6, WHITE);
  const pill = "BNB Chain";
  const pw = textWidth(pill, 4);
  fillRoundRect(W - 48 - pw - 36, 22, W - 48, 70, 24, GOLD);
  drawText(W - 48 - pw - 18, 27, pill, 4, DARK);

  // ---- profile row ----
  ringEllipse(128, 196, 62, 62, 5, GOLD);
  fillEllipse(128, 196, 62, 62, GOLD);
  drawTextCentered(128, 196 - 31, "H", 9, DARK);
  drawText(216, 150, "hotlinebro", 7, WHITE);
  drawText(216, 214, "@hotlinebro \u00b7 Agent on BNB Chain", 4, MUTED);

  // ---- badge card ----
  fillRoundRect(48, 292, W - 48, 566, 28, WHITE);
  drawBadge(200, 322, 190);
  drawText(330, 340, "AGENTQUEST", 6, DARK);
  drawText(330, 396, "BADGE", 6, DARK);
  drawText(330, 468, "Badge held by this profile", 3, SUB);
  fillRoundRect(330, 512, 560, 552, 20, GREEN);
  drawCheck(352, 522, 18, 4, WHITE);
  drawText(382, 518, "MINTED", 4, WHITE);

  // ---- streak card ----
  strokeRoundRect(48, 590, W - 48, 748, 28, 3, GOLD, NAVY2);
  drawText(88, 606, "CHECK-IN STREAK", 4, GOLD);
  drawText(88, 640, "DAY 1", 11, WHITE);
  drawText(620, 610, "STREAK: 1 DAY", 4, WHITE);
  for (let i = 0; i < 7; i++) {
    const x0 = 620 + i * 46;
    const y0 = 668;
    if (i === 0) {
      fillCircle(x0 + 15, y0 + 15, 15, GOLD);
      drawTextCentered(x0 + 15, y0 + 15 - 10, "1", 3, DARK);
    } else {
      ringEllipse(x0 + 15, y0 + 15, 15, 15, 3, DOT_OUT);
    }
  }

  // ---- wallet card ----
  fillRoundRect(48, 768, W - 48, 868, 28, WHITE);
  drawText(88, 784, "WALLET ADDRESS", 4, DARK);
  drawText(88, 820, WALLET, 3, DARK);

  // ---- first check-in line ----
  strokeRoundRect(48, 884, W - 48, 1006, 28, 3, GOLD, CREAM);
  const lines = wrapText("\u201c" + LINE + "\u201d", 3, W - 48 - 48 - 64);
  let y = 892;
  for (const ln of lines) {
    drawText(80, y, ln, 3, INK);
    y += 27;
  }
  console.log("first-check-in line chars:", LINE.length, "wrapped lines:", lines.length);
}

// Real main: render the profile screenshot and write the PNG.
function main(): void {
  render();
  const png = encodePNG(fb, W, H);
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT, png);
  console.log(
    "wrote", OUT, png.length, "bytes sha256",
    createHash("sha256").update(png).digest("hex"),
  );
  console.log("self-check: size", W + "x" + H, "under 1 MiB:", png.length <= 1048576);
}
main();
