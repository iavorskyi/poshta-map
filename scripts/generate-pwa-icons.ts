// Генерує PNG-іконки PWA у public/icons з SVG-розмітки:
// головну іконку застосунку та іконки для швидких дій (shortcuts) у маніфесті.
// Запуск: npx tsx scripts/generate-pwa-icons.ts
// sharp приходить транзитивно разом з next.
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import path from "node:path";

const BRAND = "#FFD200";
const INK = "#0f172a";

// Повний жовтий фон (без прозорості) — підходить і як "any", і як "maskable":
// гліф займає ~50% полотна, тобто в межах безпечної зони маски (80%).
const wrap = (glyph: string) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${BRAND}"/>
  ${glyph}
</svg>`;

const glyphs = {
  // Конверт — головна іконка застосунку.
  app: `
    <rect x="128" y="168" width="256" height="176" rx="22" fill="${INK}"/>
    <path d="M146 190 L256 276 L366 190" fill="none" stroke="${BRAND}" stroke-width="22"
          stroke-linecap="round" stroke-linejoin="round"/>`,
  // Обходи — мітка на карті.
  rounds: `
    <path d="M256 140c-52 0-94 41-94 92 0 70 94 152 94 152s94-82 94-152c0-51-42-92-94-92z" fill="${INK}"/>
    <circle cx="256" cy="232" r="36" fill="${BRAND}"/>`,
  // Дільниця — будинки по вулицях.
  district: `
    <path d="M136 262L204 202L272 262z" fill="${INK}"/>
    <rect x="150" y="258" width="108" height="104" fill="${INK}"/>
    <path d="M232 212L308 144L384 212z" fill="${INK}"/>
    <rect x="248" y="208" width="120" height="154" fill="${INK}"/>
    <rect x="188" y="304" width="32" height="58" rx="4" fill="${BRAND}"/>
    <rect x="280" y="232" width="56" height="40" rx="4" fill="${BRAND}"/>
    <rect x="292" y="298" width="32" height="64" rx="4" fill="${BRAND}"/>`,
  // Пенсіонери — людина.
  pensioners: `
    <circle cx="256" cy="196" r="54" fill="${INK}"/>
    <path d="M156 370c0-70 45-112 100-112s100 42 100 112z" fill="${INK}"/>`,
  // Передплати — газета.
  subscriptions: `
    <rect x="146" y="166" width="220" height="180" rx="16" fill="${INK}"/>
    <rect x="168" y="188" width="176" height="28" rx="6" fill="${BRAND}"/>
    <rect x="168" y="234" width="84" height="14" rx="5" fill="${BRAND}"/>
    <rect x="168" y="262" width="84" height="14" rx="5" fill="${BRAND}"/>
    <rect x="168" y="290" width="84" height="14" rx="5" fill="${BRAND}"/>
    <rect x="268" y="234" width="76" height="70" rx="6" fill="${BRAND}"/>`,
  // Організації — будівля з вікнами.
  organizations: `
    <rect x="176" y="146" width="160" height="224" rx="12" fill="${INK}"/>
    <rect x="202" y="176" width="40" height="32" rx="4" fill="${BRAND}"/>
    <rect x="270" y="176" width="40" height="32" rx="4" fill="${BRAND}"/>
    <rect x="202" y="228" width="40" height="32" rx="4" fill="${BRAND}"/>
    <rect x="270" y="228" width="40" height="32" rx="4" fill="${BRAND}"/>
    <rect x="234" y="300" width="44" height="70" rx="4" fill="${BRAND}"/>`,
};

const outDir = path.join(process.cwd(), "public", "icons");
mkdirSync(outDir, { recursive: true });

const outputs: Array<[keyof typeof glyphs, string, number]> = [
  ["app", "icon-192.png", 192],
  ["app", "icon-512.png", 512],
  ["app", "apple-touch-icon.png", 180],
  ["rounds", "shortcut-rounds.png", 192],
  ["district", "shortcut-district.png", 192],
  ["organizations", "shortcut-organizations.png", 192],
  ["pensioners", "shortcut-pensioners.png", 192],
  ["subscriptions", "shortcut-subscriptions.png", 192],
];

async function main() {
  for (const [glyph, name, size] of outputs) {
    await sharp(Buffer.from(wrap(glyphs[glyph]))).resize(size, size).png().toFile(path.join(outDir, name));
    console.log(`✓ public/icons/${name}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
