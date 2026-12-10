// Генерує PNG-іконки PWA у public/icons з однієї SVG-розмітки.
// Запуск: npx tsx scripts/generate-pwa-icons.ts
// sharp приходить транзитивно разом з next.
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import path from "node:path";

const BRAND = "#FFD200";
const INK = "#0f172a";

// Повний жовтий фон (без прозорості) — підходить і як "any", і як "maskable":
// конверт займає ~50% полотна, тобто в межах безпечної зони маски (80%).
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${BRAND}"/>
  <rect x="128" y="168" width="256" height="176" rx="22" fill="${INK}"/>
  <path d="M146 190 L256 276 L366 190" fill="none" stroke="${BRAND}" stroke-width="22"
        stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const outDir = path.join(process.cwd(), "public", "icons");
mkdirSync(outDir, { recursive: true });

const sizes: Array<[string, number]> = [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
];

async function main() {
  for (const [name, size] of sizes) {
    await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(outDir, name));
    console.log(`✓ public/icons/${name}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
