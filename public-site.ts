import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { families, measure, recipes, recipeArtId, recipeNotes } from "./src/data";
import { copyright, footerLinks } from "./src/site-controls";

const origin = "https://thehome.bar";
const homeUpdated = "2026-12-16";
const firstRecipes = [
  { id: "negroni", slug: "negroni", glass: "Rocks glass", style: "Stirred", minutes: 4,
    description: "Make an equal-parts Negroni with gin, Campari, and sweet vermouth, served over ice with an orange twist.",
    tip: "For a softer drink, stir a little longer with ice and use a large cube in the glass. Replace the gin with bourbon and the drink moves toward a Boulevardier." },
  { id: "martini", slug: "dry-martini", glass: "Chilled martini glass", style: "Stirred", minutes: 4,
    description: "Make a stirred Dry Martini with gin and dry vermouth. Finish with an olive or a lemon twist.",
    tip: "Chill the glass first. Use a lemon twist for a brighter finish or an olive for a savory one. Keep opened dry vermouth refrigerated." },
  { id: "old-fashioned", slug: "old-fashioned", glass: "Rocks glass", style: "Stirred", minutes: 4,
    description: "Stir a classic bourbon Old Fashioned with simple syrup and Angostura bitters, then finish with orange peel.",
    tip: "Try rye for a spicier drink. If your simple syrup is rich (two parts sugar to one part water), start with a smaller pour and adjust to taste." },
  { id: "margarita", slug: "margarita", glass: "Coupe", style: "Shaken", minutes: 5,
    description: "Shake tequila, orange liqueur, and fresh lime juice for a classic Margarita with an optional half-salt rim.",
    tip: "Salt half the rim so each sip can be with or without salt. Blanco tequila tastes brighter here, while reposado adds a rounder oak note." },
  { id: "daiquiri", slug: "daiquiri", glass: "Chilled coupe", style: "Shaken", minutes: 4,
    description: "A classic Daiquiri combines white rum, fresh lime juice, and simple syrup in a chilled coupe.",
    tip: "Taste your lime juice before mixing. If the finished drink is too sharp, add a small splash of syrup and shake briefly again." },
  { id: "hugo", slug: "hugo-spritz", glass: "Wine glass", style: "Built over ice", minutes: 4,
    description: "Make a Hugo Spritz with prosecco, elderflower liqueur, soda, fresh mint, and lime.",
    tip: "Chill the prosecco and soda before pouring. Gently press the mint, then give the drink one short stir to keep the bubbles." },
].map(entry => {
  const recipe = recipes.find(item => item.id === entry.id);
  if (!recipe) throw new Error("Missing public recipe: " + entry.id);
  return { ...entry, recipe };
});

type Entry = (typeof firstRecipes)[number];
const publicRecipes: Entry[] = [
  ...firstRecipes,
  ...recipes.filter(recipe => !firstRecipes.some(entry => entry.id === recipe.id)).map(recipe => ({
    id: recipe.id, slug: recipe.id, recipe, minutes: 5,
    glass: ({rocks: "Rocks glass", tall: "Tall glass", coupe: "Coupe", martini: "Cocktail glass", flute: "Flute", spritz: "Wine glass"} as Record<string, string>)[recipe.glass] ?? "Cocktail glass",
    style: /shake/i.test(recipe.steps) ? "Shaken" : /stir/i.test(recipe.steps) ? "Stirred" : "Built",
    description: recipe.name + " recipe with " + recipe.ingredients.slice(0, 3).map(([kind]) => kind).join(", ") + ".",
    tip: recipeNotes[recipe.id] ?? "",
  })),
];
const coverArt = (entry: Entry) => "/images/cocktails/" + recipeArtId(entry.recipe) + ".svg";
type Page = { title: string; description: string; path: string; image?: string; schema?: object };
const home: Page = {
  title: "The Home Bar | Cocktail Finder, Bar Inventory and Guest Menus",
  description: "Find cocktails you can make with the bottles you have. Track your home bar, browse 60 cocktail recipes, and share a guest menu by link or QR code.",
  path: "/",
  image: "/images/negroni-poster.jpg",
  schema: {
    "@context": "https://schema.org",
    "@graph": [
      {"@type": "WebSite", name: "The Home Bar", url: origin + "/", dateModified: homeUpdated},
      {"@type": "WebApplication", name: "The Home Bar", url: origin + "/app",
        applicationCategory: "LifestyleApplication", operatingSystem: "Any",
        description: "Find cocktails from the bottles you have, track your bar, and share a guest menu.",
        featureList: ["Home bar inventory", "Cocktail finder", "Shareable guest menus"],
        offers: {"@type": "Offer", price: 0, priceCurrency: "USD"}},
    ],
  },
};
const recipeIndex: Page = {
  title: "60 Cocktail Recipes | Find Cocktails by Ingredient | The Home Bar",
  description: "Search cocktail recipes by name or ingredient. Get measurements in ounces and millilitres, mixing instructions, and tips for your home bar.",
  path: "/recipes/",
  image: "/images/cocktails/negroni.svg",
  schema: {
    "@context": "https://schema.org", "@type": "ItemList",
    name: "The Home Bar cocktail recipes",
    itemListElement: publicRecipes.map((entry, i) => ({
      "@type": "ListItem", position: i + 1, name: entry.recipe.name,
      url: origin + "/recipes/" + entry.slug + "/",
    })),
  },
};

function escape(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function meta(page: Page, root: string) {
  const canonical = origin + page.path;
  const schema = page.schema
    ? `<script type="application/ld+json">${JSON.stringify(page.schema).replaceAll("<", "\u003c")}</script>`
    : "";
  return `<title>${escape(page.title)}</title>
  <meta name="description" content="${escape(page.description)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:site_name" content="The Home Bar">
  <meta property="og:type" content="${page.path.startsWith("/recipes/") && page.path !== "/recipes/" ? "article" : "website"}">
  <meta property="og:title" content="${escape(page.title)}">
  <meta property="og:description" content="${escape(page.description)}">
  <meta property="og:url" content="${canonical}">
  ${page.image ? `<meta property="og:image" content="${origin + page.image}">` : ""}
  <link rel="icon" type="image/svg+xml" href="${root}favicon.svg?v=2">
  <link rel="apple-touch-icon" href="${root}apple-touch-icon.png?v=2">
  ${schema}`;
}

function footer(root: string) {
  return `<footer class="site-foot"><div class="site-foot-inner">
    <small>${copyright}</small>
    <nav aria-label="Site information">
      ${footerLinks.map(([label, path]) => `<a href="${root + path}">${label}</a>`).join("")}
    </nav></div></footer>`;
}

function shell(content: string, root: string) {
  return `<a class="skip-link" href="#main-content">Skip to content</a>
  <header class="site-header"><div class="header-inner">
    <a class="brand" href="${root}" aria-label="The Home Bar">
      <span class="brand-letters" aria-hidden="true">T<span class="brand-fold"><span>he&nbsp;</span></span>H<span class="brand-fold"><span>ome</span></span><span class="brand-dot"></span>B<span class="brand-fold"><span>ar</span></span></span>
    </a>
    <nav aria-label="Primary">
      <a class="entry-open" href="${root}app.html#bar">Go to your home bar</a>
    </nav>
  </div></header>
  <main id="main-content">${content}</main>
  ${footer(root)}`;
}

function artwork(entry: Entry, root: string) {
  const id = recipeArtId(entry.recipe);
  return `<div class="art"><img src="${root}images/cocktails/${id}.svg"
    alt="${id === entry.id ? 'Illustration of a ' + escape(entry.recipe.name) : 'Glassware illustration'}" width="320" height="320"></div>`;
}

const bottleShortcuts = [
  ["Campari", "Campari"], ["Aperol", "Aperol"], ["Bombay Sapphire", "Gin"],
  ["Cointreau", "Orange liqueur"], ["Four Roses", "Bourbon"], ["Bacardí", "White rum"],
  ["Espolòn", "Tequila"], ["Tito’s", "Vodka"],
  ["Martini Rosso", "Sweet vermouth"], ["Noilly Prat", "Dry vermouth"],
] as const;

function cards(entries: Entry[], root: string) {
  return `<div class="app-recipe-grid">${entries.map(entry => {
    const kinds = entry.recipe.ingredients.map(([kind]) => kind);
    const ingredients = kinds.join(" · ");
    const aliases = bottleShortcuts.filter(([, kind]) => kinds.includes(kind)).map(([name]) => name);
    return `<article class="catalog-card" data-family="${escape(families[entry.id] ?? "")}"
      data-cocktail="${escape([entry.recipe.name, ingredients, ...aliases].join(" "))}">
      <a class="recipe-preview recipe-open" href="${root}recipes/${entry.slug}/" aria-label="View ${escape(entry.recipe.name)} recipe">
        <div class="drink-art"><img class="glass" src="${root}images/cocktails/${recipeArtId(entry.recipe)}.svg" alt="" width="320" height="320" loading="lazy"></div>
        <div class="recipe-heading"><h2>${escape(entry.recipe.name)}</h2>
        <p class="flavor">${escape(entry.recipe.style)}</p><p class="composition">${escape(ingredients)}</p></div>
      </a>
    </article>`;
  }).join("")}</div>`;
}

function landing() {
  const featured = ["negroni", "martini", "highball", "daiquiri", "moscow-mule"].map(id => {
    const entry = publicRecipes.find(recipe => recipe.id === id);
    if (!entry) throw new Error("Missing featured cocktail: " + id);
    return { id, name: entry.recipe.name, href: `./recipes/${entry.slug}/` };
  });
  const first = featured[0];
  const bottles = bottleShortcuts.map(([name]) => `<a href="./recipes/?q=${encodeURIComponent(name)}">${escape(name)}</a>`);
  const cocktailLink = ({recipe, slug}: Entry) => `<a href="./recipes/${slug}/">${escape(recipe.name)}</a>`;
  const cocktails = publicRecipes.map(cocktailLink);
  const compactCocktails = publicRecipes.filter(({recipe}) => recipe.name.length <= 8).map(cocktailLink);
  return `<a class="skip-link" href="#main-content">Skip to content</a>
    <main class="entry-page" id="main-content">
      <section class="entry-poster" aria-label="The Home Bar">
        <div class="entry-copy">
          <h1 aria-label="The Home Bar">The Home<span class="brand-dot" aria-hidden="true"></span>Bar</h1>
          <p>Make a drink with what you have.</p>
          <a class="entry-open" href="./app.html#bar">Go to your home bar</a>
        </div>
        <figure class="featured-drink" data-drink="${first.id}" data-selection="${escape(JSON.stringify(featured))}">
          <div class="featured-stage" aria-hidden="true"><div class="featured-art"></div></div>
          <figcaption><a class="featured-link" href="${first.href}">${escape(first.name)}</a></figcaption>
        </figure>
          <nav class="entry-pills" aria-label="Recipe shortcuts">
            <div class="entry-pill-row">
              <form class="entry-search" data-open="false" action="./recipes/" method="get" role="search" hidden>
                <button type="button" class="entry-search-toggle" aria-label="Search recipes" aria-controls="entry-search" aria-expanded="false">
                  <span class="search-icon" aria-hidden="true"></span>
                  <span class="search-close" aria-hidden="true"></span>
                </button>
                <label class="search-label" for="entry-search">Search cocktails or ingredients</label>
                <input type="search" id="entry-search" name="q" placeholder="Cocktail or ingredient" maxlength="80" enterkeyhint="search" disabled>
                <button type="submit" class="entry-search-submit" aria-label="Submit search" disabled><span class="search-icon" aria-hidden="true"></span></button>
              </form>
              <div class="entry-shortcut-track">
                <div class="entry-bottle-links">${bottles.slice(0, 3).join("")}</div>
                <div class="entry-cocktail-links">${cocktails.slice(0, 3).join("")}</div>
                <div class="entry-cocktail-links" data-compact>${compactCocktails.slice(0, 3).join("")}</div>
              </div>
              <a class="all-recipes" href="./recipes/">All recipes</a>
            </div>
          </nav>
          <template id="bottle-shortcuts">${bottles.join("")}</template>
          <template id="cocktail-shortcuts">${cocktails.join("")}</template>
          <template id="compact-cocktail-shortcuts">${compactCocktails.join("")}</template>
        ${footer("./")}
      </section>
    </main>`;
}

function ingredientName(kind: string, unit: string) {
  return unit === "ml" && (kind === "Lime" || kind === "Lemon") ? "Fresh " + kind.toLowerCase() + " juice" : kind;
}

function method(entry: Entry) {
  return entry.recipe.steps.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map(line => line.trim()) ?? [entry.recipe.steps];
}

function recipePage(entry: Entry) {
  const root = "../../";
  const {recipe} = entry;
  const ingredients = recipe.ingredients.map(([kind, amount, unit]) => ({
    name: ingredientName(kind, unit), amount: measure(amount, unit),
  }));
  const steps = method(entry);
  const note = recipeNotes[recipe.id] || entry.tip;
  const kinds = new Set(recipe.ingredients.map(([kind]) => kind));
  const related = publicRecipes.filter(other => other !== entry).map(other => ({
    other,
    score: other.recipe.ingredients.filter(([kind]) => kinds.has(kind)).length
      + Number(families[other.id] === families[entry.id])
      + Number(other.recipe.ingredients[0]?.[0] === recipe.ingredients[0]?.[0]),
  })).sort((a, b) => b.score - a.score).slice(0, 5).map(item => item.other);
  const garnish = recipe.garnish !== "None" ? recipe.garnish : "";
  const page: Page = {
    title: `${recipe.name} Recipe | The Home Bar`,
    description: entry.description,
    path: `/recipes/${entry.slug}/`,
    image: coverArt(entry),
    schema: {
      "@context": "https://schema.org", "@type": "Recipe",
      name: `${recipe.name} Cocktail`, description: entry.description,
      image: origin + coverArt(entry),
      author: {"@type": "Organization", name: "The Home Bar"},
      prepTime: `PT${entry.minutes}M`, totalTime: `PT${entry.minutes}M`,
      recipeYield: "1 cocktail", recipeCategory: "Cocktail",
      recipeIngredient: [...ingredients.map(item => `${item.amount} ${item.name}`), "Ice", ...(garnish ? [garnish + " (garnish)"] : [])],
      recipeInstructions: steps.map(step => ({"@type": "HowToStep", text: step})),
    },
  };
  return {
    page,
    content: shell(`<a class="back" href="../">All cocktails</a>
    <article data-recipe-detail>
    <section class="recipe-lead">
      <div><h1>${escape(recipe.name)}</h1><p class="lead">${escape(entry.description)}</p>
      <dl class="recipe-meta"><div><dt>Makes</dt><dd>1 drink</dd></div><div><dt>Method</dt><dd>${entry.style}</dd></div>
      <div><dt>Glass</dt><dd>${entry.glass}</dd></div><div><dt>Time</dt><dd>About ${entry.minutes} min</dd></div></dl>
      </div>${artwork(entry, root)}
    </section>
    <div class="recipe-body">
      <section><h2>Ingredients</h2>
        <ul class="ingredients">${ingredients.map(item => `<li><span>${escape(item.name)}</span><small>${escape(item.amount)}</small></li>`).join("")}
        <li><span>Ice</span></li>${garnish ? `<li><span>${escape(garnish)}</span><small>Garnish</small></li>` : ""}</ul>
      </section>
      <section><h2>How to make it</h2>
        <ol class="method">${steps.map(step => `<li>${escape(step)}</li>`).join("")}</ol>
        <div class="actions"><a class="primary" href="${root}app.html#recipes">Find drinks for your bar</a></div>
      </section>
    </div>
    ${note ? `<aside class="public-recipe-note" aria-label="Recipe notes">
      <h2>At the bar</h2><p>${escape(note)}</p>
    </aside>` : ""}
    </article>
    <section class="section"><h2>More cocktails</h2><ul class="related">${related
      .map(other => `<li><a href="../${other.slug}/">${escape(other.recipe.name)}</a></li>`).join("")}</ul></section>`, root),
  };
}

const responsePolicy = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'";
export function publicSite(): Plugin {
  let output: string;
  let source: string;
  return {
    name: "home-bar-public-pages",
    configResolved(config) {
      output = resolve(config.root, config.build.outDir);
      source = config.root;
    },
    transformIndexHtml(html) {
      if (!html.includes("<!-- public-content -->")) return;
      return html.replace("<!-- public-head -->", meta(home, "./"))
        .replace("<!-- public-content -->", landing())
        .replace('<body class="public-site">', '<body class="public-site" data-page="home">');
    },
    closeBundle() {
      const built = readFileSync(resolve(output, "index.html"), "utf8");
      const assets = built.match(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>|<link\b[^>]*\brel="(?:stylesheet|modulepreload)"[^>]*>/g) ?? [];
      if (!assets.some(asset => asset.startsWith("<script"))) throw new Error("Public page entry was not built");
      const write = (page: Page, content: string, root: string) => {
        const folder = resolve(output, page.path.slice(1));
        mkdirSync(folder, {recursive:true});
        writeFileSync(resolve(folder, "index.html"), `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="same-origin">
<meta http-equiv="Content-Security-Policy" content="${responsePolicy}">
${meta(page, root)}
${assets.map(tag => tag.replace(/(href|src)="\.\//g, '$1="' + root)).join("\n")}
</head><body class="public-site${page === recipeIndex ? " recipe-library" : ""}">${content}</body></html>`);
      };
      write(recipeIndex, shell(`<div class="pagehead"><h1>Recipes</h1></div>
        <div class="filter-bar catalog-toolbar stock-filter-bar" hidden>
          <div class="filters" role="group" aria-label="Cocktail families">
            ${["All", ...new Set(Object.values(families))].map(family =>
              `<button type="button" data-family="${escape(family)}" aria-pressed="${family === "All"}">${escape(family)}</button>`).join("")}
          </div>
          <form class="stock-search-control" data-open="false" role="search">
            <input type="search" class="stock-search" id="catalog-search" aria-label="Search recipes" aria-hidden="true" tabindex="-1" placeholder="Name or ingredient" maxlength="80" autocomplete="off" enterkeyhint="search">
            <button type="button" aria-label="Search recipes" aria-controls="catalog-search" aria-expanded="false">
              <span class="search-icon" aria-hidden="true"></span>
            </button>
          </form>
        </div>
        <p class="catalog-empty" role="status" hidden>No cocktails match.</p>
        ${cards(publicRecipes, "../")}`, "../"), "../");
      for (const entry of publicRecipes) {
        const {page, content} = recipePage(entry);
        write(page, content, "../../");
        const imageFolder = resolve(output, "images/cocktails");
        mkdirSync(imageFolder, {recursive:true});
        const id = recipeArtId(entry.recipe);
        copyFileSync(resolve(source, `src/plates/${id}.svg`), resolve(imageFolder, id + ".svg"));
      }
      const sitemapPaths = ["/", "/recipes/", ...publicRecipes.map(entry => `/recipes/${entry.slug}/`), "/about", "/help"];
      writeFileSync(resolve(output, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPaths.map(path => `  <url><loc>${origin + path}</loc>${path === "/" ? `<lastmod>${homeUpdated}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`);
    },
  };
}
