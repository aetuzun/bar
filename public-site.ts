import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { measure, recipes } from "./src/data";

const origin = "https://thehome.bar";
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
type Page = { title: string; description: string; path: string; image?: string; schema?: object };
const home: Page = {
  title: "The Home Bar | Cocktail recipes and a bar you can build",
  description: "Find cocktails you can make with the bottles you have. Browse classic recipes, build your home bar, and share a menu with guests.",
  path: "/",
  image: "/images/cocktails/negroni.svg",
};
const recipeIndex: Page = {
  title: "Classic Cocktail Recipes | The Home Bar",
  description: "Six classic cocktails for your home bar, with measurements, mixing instructions, and practical tips.",
  path: "/recipes/",
  image: "/images/cocktails/negroni.svg",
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
  <meta property="og:type" content="${page.schema ? "article" : "website"}">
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
      <a href="${root}about.html">About</a><a href="${root}help.html">Help</a>
      <a href="${root}privacy.html">Privacy</a><a href="${root}terms.html">Terms</a>
    </nav>
  </footer>`;
}

function artwork(entry: Entry, root: string, lazy = false) {
  return `<div class="art"><img src="${root}images/cocktails/${entry.slug}.svg"
    alt="Illustration of a ${escape(entry.recipe.name)}" width="320" height="320"${lazy ? ' loading="lazy"' : ""}></div>`;
}

function cards(entries: Entry[], root: string) {
  return `<div class="recipe-grid">${entries.map(entry => `<a href="${root}recipes/${entry.slug}/">
    ${artwork(entry, root, true)}<h2>${escape(entry.recipe.name)}</h2>
    <p>${escape(entry.recipe.style)}</p>
  </a>`).join("")}</div>`;
}

function landing() {
  return shell(`<section class="hero">
    <div>
      <h1>Make a drink with what you have.</h1>
      <p class="lead">Keep track of your bottles, find cocktails you can make, and share a menu when friends come over.</p>
      <div class="actions"><a class="primary" href="./app.html#bar">Open your bar</a><a href="./recipes/">Browse cocktail recipes</a></div>
    </div>
    ${artwork(firstRecipes[0], "./")}
  </section>
  <section class="features" aria-label="The Home Bar features">
    <div><h2>Build your bar</h2><p>Keep a list of the bottles you have and what you need to restock.</p></div>
    <div><h2>Find a cocktail</h2><p>See what you can make now and what’s one ingredient away.</p></div>
    <div><h2>Share a guest menu</h2><p>Pick a short list of drinks and send guests a link or QR code.</p></div>
  </section>
  <section class="section"><h2>Classic cocktails</h2>${cards(firstRecipes.slice(0, 3), "./")}
    <div class="actions"><a href="./recipes/">See all six recipes</a></div>
  </section>`, "./", false);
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
    image: `/images/cocktails/${entry.slug}.svg`,
    schema: {
      "@context": "https://schema.org", "@type": "Recipe",
      name: `${recipe.name} Cocktail`, description: entry.description,
      image: `${origin}/images/cocktails/${entry.slug}.svg`,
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
        <p>${escape(entry.tip)}</p>
        <div class="actions"><a class="primary" href="${root}app.html#recipes">Find drinks for your bar</a></div>
      </section>
    </div>
    <section class="section"><h2>More cocktails</h2><ul class="related">${firstRecipes.filter(other => other !== entry)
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
      write(recipeIndex, shell(`<div class="title-group"><h1>Cocktail recipes</h1><p class="lead">Six classics to make at home, with measurements and simple mixing instructions.</p></div>
        ${cards(firstRecipes, "../")}`, "../", true), "../");
      for (const entry of firstRecipes) {
        const {page, content} = recipePage(entry);
        write(page, content, "../../");
        const imageFolder = resolve(output, "images/cocktails");
        mkdirSync(imageFolder, {recursive:true});
        copyFileSync(resolve(source, `src/plates/${entry.id}.svg`), resolve(imageFolder, entry.slug + ".svg"));
      }
      const sitemapPaths = ["/", "/recipes/", ...firstRecipes.map(entry => `/recipes/${entry.slug}/`), "/about", "/help"];
      writeFileSync(resolve(output, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPaths.map(path => `  <url><loc>${origin + path}</loc></url>`).join("\n")}
</urlset>
`);
    },
  };
}
