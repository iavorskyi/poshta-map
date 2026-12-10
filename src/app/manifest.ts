import type { MetadataRoute } from "next";

// Швидкі дії при довгому натисканні на іконку встановленого застосунку (Android).
// Порядок важливий: деякі лаунчери показують лише перші 4.
const shortcuts: Array<{ name: string; url: string; icon: string }> = [
  { name: "Обходи", url: "/rounds", icon: "rounds" },
  { name: "Дільниця", url: "/district", icon: "district" },
  { name: "Організації", url: "/organizations", icon: "organizations" },
  { name: "Пенсіонери", url: "/pensioners", icon: "pensioners" },
  { name: "Передплати", url: "/subscriptions", icon: "subscriptions" },
];

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Поштар — облік пенсіонерів і виплат",
    short_name: "Поштар",
    description: "Сервіс для рутинних задач листоноші",
    lang: "uk",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#FFD200",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: shortcuts.map((s) => ({
      name: s.name,
      short_name: s.name,
      url: s.url,
      icons: [{ src: `/icons/shortcut-${s.icon}.png`, sizes: "192x192", type: "image/png" }],
    })),
  };
}
