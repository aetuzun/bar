import { defineConfig } from "vite";
import { publicSite } from "./public-site";
export default defineConfig({
  base: "./",
  plugins: [publicSite(), {
    name: "production-page-policy",
    apply: "build",
    transformIndexHtml() {
      return [
        { tag: "meta", injectTo: "head-prepend", attrs: { name: "referrer", content: "same-origin" } },
        { tag: "meta", injectTo: "head-prepend", attrs: {
          "http-equiv": "Content-Security-Policy",
          content: "default-src 'none'; manifest-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'",
        } },
      ];
    },
  }],
  build: {
    rollupOptions: {
      output: { manualChunks: { validation: ["zod"] } },
      input: { home: "index.html", app: "app.html", about: "about.html", help: "help.html", privacy: "privacy.html", terms: "terms.html" },
    },
  },
});
