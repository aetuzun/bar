import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  plugins: [{
    name: "production-page-policy",
    apply: "build",
    transformIndexHtml() {
      return [
        { tag: "meta", injectTo: "head-prepend", attrs: { name: "referrer", content: "no-referrer" } },
        { tag: "meta", injectTo: "head-prepend", attrs: {
          "http-equiv": "Content-Security-Policy",
          content: "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'",
        } },
      ];
    },
  }],
  build: {
    rollupOptions: {
      output: { manualChunks: { validation: ["zod"] } },
      input: { app: "index.html", about: "about.html", help: "help.html", privacy: "privacy.html", terms: "terms.html" },
    },
  },
});
