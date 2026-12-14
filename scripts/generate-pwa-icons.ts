/**
 * Renders the GainOS app icons (PWA manifest icons and the Apple touch icon) from one SVG.
 * Run with `npm run icons` after changing the brand mark; the PNGs are committed.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const BRAND = "#1f9a57"; // matches --primary (oklch 0.6 0.15 155)
const FG = "#ffffff";

/** The lucide "trending-up" glyph used by the in-app logo, on a 24x24 grid. */
const GLYPH = `<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>`;

/**
 * @param size output edge in px
 * @param glyphScale share of the edge the glyph occupies (maskable icons keep it inside the 80% safe zone)
 * @param rounded draw a rounded tile on a transparent background instead of a full-bleed square
 */
function svg(size: number, glyphScale: number, rounded: boolean) {
  const glyph = size * glyphScale;
  const offset = (size - glyph) / 2;
  const radius = rounded ? size * 0.22 : 0;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${BRAND}"/>
  <g transform="translate(${offset} ${offset}) scale(${glyph / 24})" fill="none" stroke="${FG}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${GLYPH}</g>
</svg>`);
}

const root = process.cwd(); // npm scripts run from the project root
const outputs = [
  { file: "public/icons/icon-192.png", size: 192, scale: 0.56, rounded: true },
  { file: "public/icons/icon-512.png", size: 512, scale: 0.56, rounded: true },
  { file: "public/icons/maskable-512.png", size: 512, scale: 0.44, rounded: false },
  // Apple applies its own rounded mask, so the touch icon is a full-bleed square.
  { file: "src/app/apple-icon.png", size: 180, scale: 0.52, rounded: false },
];

async function main() {
  await mkdir(path.join(root, "public/icons"), { recursive: true });
  for (const o of outputs) {
    await sharp(svg(o.size, o.scale, o.rounded)).png().toFile(path.join(root, o.file));
    console.log(`wrote ${o.file}`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
