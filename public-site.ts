import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { measure, recipes, recipeArtId, recipeNotes, recipeReferences } from "./src/data";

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
  image: "/images/living-spritz.jpg",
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

function shell(content: string, root: string, recipePage: boolean) {
  return `<a class="skip-link" href="#main-content">Skip to content</a>
  <header>
    <a class="brand" href="${root}" aria-label="The Home Bar">The Home<span class="brand-dot" aria-hidden="true"></span>Bar</a>
    <nav aria-label="Primary">
      <a href="${root}recipes/"${recipePage ? ' aria-current="true"' : ""}>Recipes</a>
      <a href="${root}app.html#bar">Open your bar</a>
    </nav>
  </header>
  <main id="main-content">${content}</main>
  <footer>
    <a class="brand" href="${root}" aria-label="The Home Bar">The Home<span class="brand-dot" aria-hidden="true"></span>Bar</a>
    <nav aria-label="Site information">
      <a href="${root}about.html">About</a><a href="${root}help.html">FAQ</a>
      <a href="${root}privacy.html">Privacy</a><a href="${root}terms.html">Terms</a>
    </nav>
  </footer>`;
}

function artwork(entry: Entry, root: string, lazy = false) {
  const id = recipeArtId(entry.recipe);
  return `<div class="art"><img src="${root}images/cocktails/${id}.svg"
    alt="${id === entry.id ? 'Illustration of a ' + escape(entry.recipe.name) : 'Glassware illustration'}" width="320" height="320"${lazy ? ' loading="lazy"' : ""}></div>`;
}

function cards(entries: Entry[], root: string) {
  return `<div class="catalog-grid">${entries.map(entry => {
    const ingredients = entry.recipe.ingredients.map(([kind]) => kind).join(" · ");
    return `<article class="catalog-card" data-cocktail="${escape(entry.recipe.name + " " + ingredients)}">
      <a class="recipe-open" href="${root}recipes/${entry.slug}/">
        ${artwork(entry, root, true)}<div class="catalog-copy"><h2>${escape(entry.recipe.name)}</h2>
        <p>${escape(entry.recipe.style)}</p><small>${escape(ingredients)}</small></div>
      </a>
    </article>`;
  }).join("")}</div>`;
}

function landing() {
  return `<a class="skip-link" href="#main-content">Skip to content</a>
    <main class="entry-page" id="main-content">
      <section class="entry-poster" aria-label="The Home Bar">
        <div class="entry-art">
          <div class="painting" style="--paint: url('./images/living-spritz.jpg')">
            <img src="./images/living-spritz.jpg" alt="A painted grapefruit spritz amid coral and green brushstrokes" fetchpriority="high" width="1536" height="1024">
            <div class="painting-motion" aria-hidden="true">
              <i class="paint-leaf"></i><i class="paint-peel"></i><i class="paint-ice"></i><i class="paint-glass"></i>
              <i class="bubble"></i><i class="bubble"></i><i class="bubble"></i><i class="bubble"></i>
            </div>
          </div>
        </div>
        <div class="entry-copy">
          <h1 aria-label="The Home Bar">The Home<span class="brand-dot" aria-hidden="true"></span>Bar</h1>
          <p>Make a drink with what you have.</p>
          <a class="entry-open" href="./app.html#bar">Go to your home bar</a>
          <nav class="entry-pills" aria-label="Explore The Home Bar">
            <a href="./recipes/">Cocktail recipes</a><a href="#how-it-works">How it works</a>
          </nav>
        </div>
        <footer class="entry-links">
          <small>© 2026 The Home Bar</small>
          <nav aria-label="Site information"><a href="./about.html">About</a><a href="./help.html">FAQ</a><a href="./privacy.html">Privacy</a><a href="./terms.html">Terms</a><button class="poster-motion" type="button" aria-label="Pause artwork" title="Pause artwork" hidden>Ⅱ</button></nav>
        </footer>
      </section>
      <div class="entry-resources">
        <section class="entry-section" id="how-it-works">
          <h2>What cocktails can I make with what I have?</h2>
          <p>Add the bottles and mixers you have at home. The Home Bar shows which cocktails you can make now and which are one ingredient away.</p>
          <div class="entry-features">
            <div><h3><a href="./app.html#bar">Track your bar</a></h3><p>Keep a list of your bottles and see what needs restocking.</p></div>
            <div><h3><a href="./app.html#recipes">Find a cocktail</a></h3><p>Match recipes to your ingredients and save the drinks you want to make again.</p></div>
            <div><h3><a href="./app.html#menu">Create a guest menu</a></h3><p>Pick the drinks you’ll serve, then give friends a link or QR code.</p></div>
          </div>
        </section>
        <section class="entry-section">
          <h2>Find a cocktail recipe</h2>
          <p>Search 60 cocktails by name or ingredient. Each recipe has measurements and step-by-step mixing instructions.</p>
          <form class="entry-search" action="./recipes/" method="get" role="search">
            <label class="search-label" for="entry-search">Cocktail name or ingredient</label>
            <input type="search" id="entry-search" name="q" placeholder="Try gin, lime, or Negroni" maxlength="80">
            <button type="submit">Search recipes</button>
          </form>
          <nav class="recipe-pills" aria-label="Popular cocktail recipes">${firstRecipes.map(entry =>
            `<a href="./recipes/${entry.slug}/">${escape(entry.recipe.name)}</a>`).join("")}</nav>
          <p>Compare our house recipes with the International Bartenders Association’s
            <a href="${recipeReferences.negroni}">Negroni</a> and <a href="${recipeReferences.martini}">Dry Martini</a>.</p>
        </section>
      </div>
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
    ${recipeNotes[recipe.id] || recipeReferences[recipe.id] ? `<aside class="public-recipe-note" aria-label="Recipe notes">
      ${recipeNotes[recipe.id] ? `<h2>At the bar</h2><p>${escape(recipeNotes[recipe.id])}</p>` : ""}
      ${recipeReferences[recipe.id] ? `<a href="${recipeReferences[recipe.id]}">IBA reference</a>` : ""}
    </aside>` : ""}
    </article>
    <section class="section"><h2>More cocktails</h2><ul class="related">${publicRecipes.filter(other => other !== entry).slice(0, 5)
      .map(other => `<li><a href="../${other.slug}/">${escape(other.recipe.name)}</a></li>`).join("")}</ul></section>`, root, true),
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
</head><body class="public-site">${content}</body></html>`);
      };
      write(recipeIndex, shell(`<div class="title-group"><h1>Cocktail recipes</h1><form class="catalog-find" role="search" hidden><label for="catalog-search">Find a cocktail</label><input type="search" id="catalog-search" placeholder="Name or ingredient" autocomplete="off"></form></div>
        <p class="catalog-empty" role="status" hidden>No cocktails match.</p>
        ${cards(publicRecipes, "../")}
        <p class="catalog-source">House proportions and instructions. IBA references appear on selected classics.</p>
        <dialog class="catalog-sheet" aria-label="Cocktail recipe"><button class="catalog-close" type="button" aria-label="Close recipe">×</button><div class="catalog-sheet-body"></div><a class="catalog-permalink" href="">Open recipe page</a></dialog>`, "../", true), "../");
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
