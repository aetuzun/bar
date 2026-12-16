import "./public.css";
import {track} from "./analytics";

const hash = location.hash;
const oldBarLink = document.body.dataset.page === "home" &&
  (/^#(?:bar|recipes|menu|guest)$/.test(hash) || hash.startsWith("#guest/") || hash.startsWith("#qr/"));
if (oldBarLink) {
  document.body.className = "";
  const root = document.createElement("div");
  root.id = "root";
  const status = document.createElement("p");
  status.textContent = "Opening The Home Bar…";
  root.append(status);
  document.body.replaceChildren(root);
  void import("./main").catch(() => {
    status.textContent = "The bar couldn’t open. Reload the page to try again.";
  });
} else {
  track("visit");
}

const search = document.querySelector<HTMLInputElement>("#catalog-search");
const searchForm = search?.form;
const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-cocktail]"));
const noResults = document.querySelector<HTMLElement>(".catalog-empty");
if (search && searchForm) {
  searchForm.hidden = false;
  searchForm.addEventListener("submit", event => event.preventDefault());
  const filter = () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const card of cards) {
      const words = card.dataset.cocktail?.toLowerCase() ?? "";
      card.hidden = !terms.every(term => words.includes(term));
      if (!card.hidden) matches++;
    }
    if (noResults) noResults.hidden = matches !== 0;
  };
  search.addEventListener("input", filter);
  const query = new URLSearchParams(location.search).get("q");
  if (query) {
    search.value = query.slice(0, 80);
    filter();
  }
}

const sheet = document.querySelector<HTMLDialogElement>(".catalog-sheet");
const sheetBody = sheet?.querySelector(".catalog-sheet-body");
const permalink = sheet?.querySelector<HTMLAnchorElement>(".catalog-permalink");
const grid = document.querySelector(".catalog-grid");
let activeRecipe: HTMLAnchorElement | undefined;
if (sheet && sheetBody && permalink && grid) {
  grid.addEventListener("click", async event => {
    if (!(event instanceof MouseEvent) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a.recipe-open") : null;
    if (!link || sheet.open || sheet.dataset.loading) return;
    event.preventDefault();
    sheet.dataset.loading = "true";
    try {
      const response = await fetch(link.href);
      if (!response.ok) throw Error("Recipe could not load");
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      const article = page.querySelector("[data-recipe-detail]");
      if (!article) throw Error("Recipe content unavailable");
      for (const asset of article.querySelectorAll<HTMLElement>("[src], [href]")) {
        for (const attribute of ["src", "href"]) {
          const value = asset.getAttribute(attribute);
          if (value) asset.setAttribute(attribute, new URL(value, response.url).href);
        }
      }
      activeRecipe = link;
      sheetBody.replaceChildren(document.importNode(article, true));
      sheet.setAttribute("aria-label", article.querySelector("h1")?.textContent ?? "Cocktail recipe");
      permalink.href = link.href;
      sheet.scrollTop = 0;
      sheet.showModal();
    } catch {
      location.assign(link.href);
    } finally {
      delete sheet.dataset.loading;
    }
  });
  sheet.querySelector(".catalog-close")?.addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", event => { if (event.target === sheet) sheet.close(); });
  sheet.addEventListener("close", () => activeRecipe?.focus());
}

const painting = document.querySelector<HTMLElement>(".entry-poster");
const motion = document.querySelector<HTMLButtonElement>(".poster-motion");
if (painting && motion) {
  motion.hidden = false;
  motion.addEventListener("click", () => {
    const paused = painting.toggleAttribute("data-motion-paused");
    motion.textContent = paused ? "▶" : "Ⅱ";
    motion.title = paused ? "Play artwork" : "Pause artwork";
    motion.setAttribute("aria-label", motion.title);
  });
}
