// vite-plugin-pwa options. The API is never cached by the service worker (no runtimeCaching).
export default {
  registerType: "autoUpdate",
  injectRegister: false,
  includeAssets: [],
  manifest: {
    name: "Bombus",
    short_name: "Bombus",
    lang: "pt-BR",
    display: "standalone",
    start_url: "/",
    background_color: "#f7f1e5",
    theme_color: "#f7f1e5",
    icons: [],
  },
  workbox: {
    globPatterns: ["**/*.{js,css,html,woff2,svg}"],
    globIgnores: ["**/farm-basemap.png"],
    navigateFallback: "index.html",
    cleanupOutdatedCaches: true,
  },
  devOptions: { enabled: false },
};
