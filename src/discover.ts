import { measure } from "./measure";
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

// Keep the texture mask from fetching offscreen images before lazy loading.
document.querySelectorAll<HTMLImageElement>(".catalog-card .drink-art > img").forEach(image => {
  const paint = () => image.parentElement?.style.setProperty("--silhouette", `url("${image.currentSrc || image.src}")`);
  if (image.complete && image.naturalWidth) paint();
  else image.addEventListener("load", paint, {once: true});
});

const feature = document.querySelector<HTMLElement>(".featured-drink");
const caption = feature?.querySelector<HTMLAnchorElement>(".featured-link");
const hero = feature?.querySelector<HTMLImageElement>(".featured-art");
if (feature?.dataset.drinks && hero && caption) {
  const drinks: {name: string; src: string; href: string}[] = JSON.parse(feature.dataset.drinks);
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const reload = navigation?.type === "reload";
  let index = 0;
  try {
    const previous = Number(sessionStorage.getItem("home-bar-feature")) || 0;
    index = (previous + Number(reload)) % drinks.length;
    sessionStorage.setItem("home-bar-feature", String(index));
  } catch {
    if (reload) index = 1 + Math.floor(Math.random() * (drinks.length - 1));
  }
  const drink = drinks[index];
  if (index && drink) {
    hero.src = drink.src;
    hero.alt = "Watercolor of " + drink.name;
    caption.textContent = drink.name;
    caption.href = drink.href;
  }
}

const browse = document.querySelector<HTMLButtonElement>(".browse-button");
const dialog = document.querySelector<HTMLDialogElement>("#browse-dialog");
if (browse && dialog) {
  browse.hidden = false;
  browse.addEventListener("click", () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.querySelector("button")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  window.addEventListener("pagehide", () => dialog.close());
  const footer = document.querySelector(".site-foot");
  if (footer) new IntersectionObserver(([entry]) => {
    browse.style.setProperty("--foot", entry.isIntersecting ? footer.clientHeight + 12 + "px" : "0px");
  }).observe(footer);
}

const portions = document.querySelector(".portions");
if (portions) {
  const [less, more] = portions.querySelectorAll("button");
  const label = portions.querySelector("span")!;
  const quantities = document.querySelectorAll<HTMLElement>("[data-amount]");
  const garnish = document.querySelector("[data-garnish]");
  const batch = document.querySelector<HTMLElement>(".batch-note")!;
  let count = 1;
  function resizeRecipe(delta: number) {
    count = Math.min(99, Math.max(1, count + delta));
    label.textContent = "Serves " + count;
    less.disabled = count === 1;
    more.disabled = count === 99;
    quantities.forEach(row => {
      const unit = row.dataset.unit as Parameters<typeof measure>[1];
      row.textContent = measure(Number((Number(row.dataset.amount) * count).toPrecision(12)), unit);
    });
    batch.hidden = count === 1;
    if (garnish) garnish.textContent = count === 1 ? "Garnish" : "Per glass";
  }
  less.hidden = more.hidden = false;
  less.addEventListener("click", () => resizeRecipe(-1));
  more.addEventListener("click", () => resizeRecipe(1));
}
