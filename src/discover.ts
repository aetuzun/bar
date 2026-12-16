import "./public.css";
import {track} from "./analytics";
import {motionPath} from "./site-controls";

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

const toolbar = document.querySelector<HTMLElement>(".catalog-toolbar");
const search = document.querySelector<HTMLInputElement>("#catalog-search");
const searchForm = search?.form;
const searchButton = searchForm?.querySelector<HTMLButtonElement>("button");
const searchIcon = searchButton?.querySelector("span");
const cards = [...document.querySelectorAll<HTMLElement>("[data-cocktail]")];
const filters = [...document.querySelectorAll<HTMLButtonElement>(".catalog-filters button")];
const noResults = document.querySelector<HTMLElement>(".catalog-empty");

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}|['’]/gu, "").toLowerCase();
}

if (toolbar && search && searchForm && searchButton && searchIcon) {
  toolbar.hidden = false;
  const params = new URLSearchParams(location.search);
  let family = filters.find(button => button.dataset.family === params.get("family"))?.dataset.family ?? "All";
  const searchable = cards.map(card => normalize(card.dataset.cocktail ?? ""));
  search.value = params.get("q")?.slice(0, 80) ?? "";

  const showSearch = (open: boolean) => {
    searchForm.dataset.open = String(open);
    search.tabIndex = open ? 0 : -1;
    search.setAttribute("aria-hidden", String(!open));
    searchButton.setAttribute("aria-expanded", String(open));
    searchButton.setAttribute("aria-label", open ? "Close search" : "Search recipes");
    searchIcon.className = open ? "search-close" : "search-icon";
  };

  const render = () => {
    const query = search.value.trim();
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    let matches = 0;
    cards.forEach((card, index) => {
      card.hidden = (family !== "All" && card.dataset.family !== family) ||
        !terms.every(term => searchable[index].includes(term));
      if (!card.hidden) matches++;
    });
    for (const filter of filters) filter.setAttribute("aria-pressed", String(filter.dataset.family === family));
    if (noResults) noResults.hidden = matches > 0;
    if (query) params.set("q", query);
    else params.delete("q");
    if (family !== "All") params.set("family", family);
    else params.delete("family");
    const queryString = params.toString();
    history.replaceState(history.state, "", location.pathname + (queryString ? "?" + queryString : "") + location.hash);
  };

  searchButton.addEventListener("pointerdown", event => {
    if (searchForm.dataset.open === "true") event.preventDefault();
  });
  searchButton.addEventListener("click", () => {
    const open = searchForm.dataset.open === "true";
    if (open) {
      search.value = "";
      render();
    }
    showSearch(!open);
    (open ? searchButton : search).focus();
  });
  searchForm.addEventListener("submit", event => event.preventDefault());
  searchForm.addEventListener("keydown", event => {
    if (event.key === "Escape" && searchForm.dataset.open === "true") {
      event.preventDefault();
      searchButton.click();
    }
  });
  searchForm.addEventListener("focusout", event => {
    if (!search.value && !(event.relatedTarget instanceof Node && searchForm.contains(event.relatedTarget))) showSearch(false);
  });
  search.addEventListener("input", render);
  for (const button of filters) button.addEventListener("click", () => {
    family = button.dataset.family ?? "All";
    render();
  });

  showSearch(Boolean(search.value));
  render();
}

const shortcuts = document.querySelector(".entry-pills");
const allRecipes = shortcuts?.querySelector(".all-recipes");
if (shortcuts && allRecipes) {
  const featuredLinks = (id: string) => {
    const template = document.querySelector<HTMLTemplateElement>(id);
    const links = [...(template?.content.querySelectorAll("a") ?? [])];
    for (let end = links.length - 1; end > 0; end--) {
      const choice = Math.floor(Math.random() * (end + 1));
      [links[end], links[choice]] = [links[choice], links[end]];
    }
    return links;
  };
  const bottles = featuredLinks("#bottle-shortcuts");
  const cocktails = featuredLinks("#cocktail-shortcuts");
  const chosen = [...bottles.slice(0, 3), ...cocktails.slice(0, 3)];
  if (chosen.length === 6) {
    const signature = chosen.map(link => link.href).sort().join("|");
    try {
      if (sessionStorage.getItem("bar-shortcuts") === signature && cocktails[3]) chosen[5] = cocktails[3];
      sessionStorage.setItem("bar-shortcuts", chosen.map(link => link.href).sort().join("|"));
    } catch { /* The random selection still works without storage. */ }
    shortcuts.querySelectorAll("a:not(.all-recipes)").forEach(link => link.remove());
    allRecipes.before(...chosen);
    shortcuts.classList.add("shortcuts-enter");
  }
}

const header = document.querySelector<HTMLElement>(".public-site .site-header");
if (header) {
  const updateHeader = () => { header.dataset.compact = String(window.scrollY > 48); };
  window.addEventListener("scroll", updateHeader, {passive: true});
  updateHeader();
}

const painting = document.querySelector<HTMLElement>(".entry-poster");
const motion = document.querySelector<HTMLButtonElement>(".poster-motion");
if (painting && motion) {
  let paused = false;
  try { paused = sessionStorage.getItem("bar-motion-paused") === "true"; } catch { /* This page only. */ }
  const updateMotion = () => {
    painting.toggleAttribute("data-motion-paused", paused);
    motion.setAttribute("aria-pressed", String(paused));
    motion.title = paused ? "Resume animations" : "Pause animations";
    motion.setAttribute("aria-label", motion.title);
    motion.querySelector("path")?.setAttribute("d", motionPath(paused));
  };
  updateMotion();
  motion.hidden = false;
  motion.addEventListener("click", () => {
    paused = !paused;
    updateMotion();
    try { sessionStorage.setItem("bar-motion-paused", String(paused)); } catch { /* This page only. */ }
  });
}
