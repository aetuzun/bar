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

const toolbar = document.querySelector<HTMLElement>(".catalog-toolbar");
const search = document.querySelector<HTMLInputElement>("#catalog-search");
const searchForm = search?.form;
const searchButton = searchForm?.querySelector<HTMLButtonElement>("button");
const searchIcon = searchButton?.querySelector("span");
const cards = [...document.querySelectorAll<HTMLElement>("[data-cocktail]")];
const filters = [...document.querySelectorAll<HTMLButtonElement>(".catalog-toolbar .filters button")];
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

const feature = document.querySelector<HTMLElement>(".featured-drink");
const featureLink = feature?.querySelector<HTMLAnchorElement>(".featured-link");
if (feature && featureLink && feature.dataset.selection) {
  const drinks: Array<{ id: string; name: string; href: string }> = JSON.parse(feature.dataset.selection);
  let previous: string | null = null;
  try { previous = sessionStorage.getItem("bar-featured-drink"); } catch { /* Selection works without storage. */ }
  const choices = drinks.filter(drink => drink.id !== previous);
  const requested = new URLSearchParams(window.location.search).get("drink");
  const drink = drinks.find(drink => drink.id === requested) ?? choices[Math.floor(Math.random() * choices.length)];
  const show = (drink: typeof drinks[number]) => {
    feature.dataset.drink = drink.id;
    const art = feature.querySelector<HTMLImageElement>(".featured-art");
    if (art) art.src = "./images/series-01/" + drink.id + ".webp";
    featureLink.textContent = drink.name;
    featureLink.href = drink.href;
    try { sessionStorage.setItem("bar-featured-drink", drink.id); } catch { /* This page only. */ }
  };
  if (drink) show(drink);
  feature.querySelector(".featured-stage")?.addEventListener("click", () => {
    const index = drinks.findIndex(d => d.id === feature.dataset.drink);
    if (drinks.length) show(drinks[(index + 1) % drinks.length]);
  });
}

const shortcuts = document.querySelector(".entry-pills");
const bottleLinks = shortcuts?.querySelector(".entry-bottle-links");
const cocktailLinks = shortcuts?.querySelector(".entry-cocktail-links:not([data-compact])");
if (shortcuts && bottleLinks && cocktailLinks) {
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
    bottleLinks.replaceChildren(...chosen.slice(0, 3));
    cocktailLinks.replaceChildren(...chosen.slice(3));
    const compactCocktails = featuredLinks("#compact-cocktail-shortcuts");
    shortcuts.querySelector(".entry-cocktail-links[data-compact]")?.replaceChildren(...compactCocktails.slice(0, 3));
    shortcuts.classList.add("shortcuts-enter");
  }
}

const homeSearch = document.querySelector<HTMLFormElement>(".entry-search");
const homeInput = homeSearch?.querySelector<HTMLInputElement>("input");
const homeToggle = homeSearch?.querySelector<HTMLButtonElement>(".entry-search-toggle");
const homeSubmit = homeSearch?.querySelector<HTMLButtonElement>(".entry-search-submit");
if (homeSearch && homeInput && homeToggle && homeSubmit) {
  homeSearch.hidden = false;
  const setOpen = (open: boolean, restoreFocus = true) => {
    homeSearch.dataset.open = String(open);
    homeInput.disabled = !open;
    homeSubmit.disabled = !open;
    homeToggle.setAttribute("aria-expanded", String(open));
    homeToggle.setAttribute("aria-label", open ? "Close search" : "Search recipes");
    if (open) homeInput.focus({preventScroll: true});
    else if (restoreFocus) homeToggle.focus({preventScroll: true});
  };
  homeToggle.addEventListener("click", () => setOpen(homeSearch.dataset.open !== "true"));
  homeSearch.addEventListener("keydown", event => {
    if (event.key === "Escape" && homeSearch.dataset.open === "true") {
      event.preventDefault();
      setOpen(false);
    }
  });
  document.addEventListener("click", event => {
    if (homeSearch.dataset.open === "true" && !event.composedPath().includes(homeSearch)) {
      setOpen(false, false);
    }
  });
}

const header = document.querySelector<HTMLElement>(".public-site .site-header");
if (header) {
  const updateHeader = () => { header.dataset.compact = String(window.scrollY > 48); };
  window.addEventListener("scroll", updateHeader, {passive: true});
  updateHeader();
}

// Fade only intentional app entries. Keep native modified clicks and history.
document.querySelectorAll<HTMLAnchorElement>('a[href*="app.html#"]').forEach(link => {
  link.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || link.target || !document.body.animate ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    const fade = document.body.animate([{opacity: 1}, {opacity: 0}], {
      duration: 190, easing: "ease-in-out", fill: "forwards",
    });
    window.addEventListener("pageshow", () => fade.cancel(), {once: true});
    fade.finished.then(() => location.assign(link.href), () => fade.cancel());
    window.setTimeout(() => fade.cancel(), 1200);
  });
});
