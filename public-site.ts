import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { painting, families, measure, recipes, recipeArtId, recipeNotes } from "./src/data";
import { copyright, footerLinks } from "./src/site-controls";

const origin = "https://thehome.bar";
const homeUpdated = "2026-12-30";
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
    style: /shake/i.test(recipe.steps) ? "Shaken" : recipe.id === "queens-park-swizzle" ? "Swizzled" : /stir.*strain/i.test(recipe.steps) ? "Stirred" : "Built",
    description: recipe.name + " recipe with " + recipe.ingredients.slice(0, 3).map(([kind]) => kind).join(", ") + ".",
    tip: recipeNotes[recipe.id] ?? "",
  })),
];
const coverArt = (entry: Entry) => "/" + (painting(entry.id) ?? "images/cocktails/" + recipeArtId(entry.recipe) + ".svg");
type Page = { title: string; description: string; path: string; image?: string; schema?: object };
const home: Page = {
  title: "The Home Bar | Cocktail Finder, Bar Inventory and Guest Menus",
  description: "Find cocktails you can make with the bottles you have. Track your home bar, browse 100 cocktail recipes, and share a guest menu by link or QR code.",
  path: "/",
  image: "/images/negroni-gouache.webp",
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
  title: "100 Cocktail Recipes | Find Cocktails by Ingredient | The Home Bar",
  description: "Search cocktail recipes by name or ingredient. Get measurements in ounces and millilitres, mixing instructions, and tips for your home bar.",
  path: "/recipes/",
  image: "/images/negroni-gouache.webp",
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
  <meta name="apple-mobile-web-app-title" content="Home Bar">
  <meta name="application-name" content="Home Bar">
  <link rel="manifest" href="${root}home-bar.webmanifest">
  <link rel="icon" type="image/svg+xml" href="${root}favicon.svg?v=4">
  <link rel="apple-touch-icon" href="${root}apple-touch-icon.png?v=4">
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
  return `<div class="art" style="--silhouette:url('${root}${coverArt(entry).slice(1)}')"><img src="${root}${coverArt(entry).slice(1)}"
    alt="${painting(entry.id) || id === entry.id ? 'Illustration of a ' + escape(entry.recipe.name) : 'Glassware illustration'}" width="320" height="320"></div>`;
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
        <div class="drink-art"><img class="glass" src="${root}${coverArt(entry).slice(1)}" alt="" width="320" height="320" loading="lazy" decoding="async"></div>
        <div class="recipe-heading"><h2>${escape(entry.recipe.name)}</h2>
        <p class="flavor">${escape(entry.recipe.style)}</p><p class="composition">${escape(ingredients)}</p></div>
      </a>
    </article>`;
  }).join("")}</div>`;
}

function landing() {
  const rotation = ["negroni", "martini", "paloma", "daiquiri", "moscow-mule", "aperol-spritz", "espresso-martini"].map(id => {
    const entry = publicRecipes.find(e => e.id === id);
    if (!entry || !painting(id)) throw new Error("Missing featured drink " + id);
    return { name: entry.recipe.name, href: "./recipes/" + entry.slug + "/", src: "./" + painting(id) };
  });
  const bottles = bottleShortcuts.map(([name]) => `<a href="./recipes/?q=${encodeURIComponent(name)}">${escape(name)}</a>`);
  const cocktailLink = ({recipe, slug}: Entry) => `<a href="./recipes/${slug}/">${escape(recipe.name)}</a>`;
  const cocktails = publicRecipes.map(cocktailLink);
  const compactCocktails = publicRecipes.filter(({recipe}) => recipe.name.length <= 8).map(cocktailLink);
  return `<a class="skip-link" href="#main-content">Skip to content</a>
    <main class="entry-page" id="main-content">
      <section class="entry-poster" aria-label="The Home Bar">
        <div class="entry-copy">
          <h1 aria-label="The Home Bar">The Home<span class="brand-dot" aria-hidden="true"></span>Bar</h1>
          <p>Make a drink with what you have.<br>Share it with friends.</p>
          <a class="entry-open" href="./app.html#bar">Go to your home bar</a>
        </div>
        <figure class="featured-drink" data-drinks="${escape(JSON.stringify(rotation))}">
          <div class="featured-stage"><img class="featured-art" alt="Watercolor Negroni with a twist of orange over a single ice cube" width="900" height="900" fetchpriority="high" src="./${painting("negroni")}"></div>
          <figcaption><a class="featured-link" href="./recipes/negroni/">Negroni</a></figcaption>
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
    name: ingredientName(kind, unit), amount: measure(amount, unit), quantity: amount, unit,
  }));
  const steps = method(entry);
  const note = recipeNotes[recipe.id] || entry.tip;
  const kinds = new Set(recipe.ingredients.map(([kind]) => kind));
  const related = publicRecipes.filter(other => other !== entry).map(other => ({
    other,
    score: other.recipe.ingredients.filter(([kind]) => kinds.has(kind)).length
      + Number(families[other.id] === families[entry.id])
      + Number(other.recipe.ingredients[0]?.[0] === recipe.ingredients[0]?.[0]),
  })).sort((a, b) => b.score - a.score).slice(0, 3).map(item => item.other);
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
      recipeIngredient: [...ingredients.map(item => `${item.amount} ${item.name}`), ...(entry.id === "kir" ? [] : ["Ice"]), ...(garnish ? [garnish + " (garnish)"] : [])],
      recipeInstructions: steps.map(step => ({"@type": "HowToStep", text: step})),
    },
  };
  return {
    page,
    content: shell(`<a class="back" href="../">All cocktails</a>
    <article data-recipe-detail>
    <section class="recipe-lead">
      ${artwork(entry, root)}
      <div><h1>${escape(recipe.name)}</h1><p class="lead">${escape(recipe.style)}</p>
        <ul class="recipe-meta"><li>${entry.style}</li><li>${entry.glass}</li><li>${entry.minutes} min</li></ul>
      </div>
    </section>
    <div class="recipe-body">
      <section>
        <div class="ingredient-title">
          <h2>Ingredients</h2>
          <div class="portions" role="group" aria-label="Adjust servings">
            <button type="button" hidden disabled aria-label="Fewer servings">−</button>
            <span aria-live="polite" aria-atomic="true">Serves 1</span>
            <button type="button" hidden aria-label="More servings">+</button>
          </div>
        </div>
        <ul class="ingredients">${ingredients.map(item => `<li><span>${escape(item.name)}</span><small data-amount="${item.quantity}" data-unit="${item.unit}">${escape(item.amount)}</small></li>`).join("")}
          ${entry.id === "kir" ? "" : "<li><span>Ice</span><small>As needed</small></li>"}
          ${garnish ? `<li><span>${escape(garnish)}</span><small data-garnish>Garnish</small></li>` : ""}</ul>
      </section>
      <section><h2>How to make it</h2>
        <ol class="method">${steps.map(step => `<li>${escape(step)}</li>`).join("")}</ol>
        ${note ? `<aside class="public-recipe-note" aria-label="Recipe notes">
          <h3>At the bar</h3><p>${escape(note)}</p>
        </aside>` : ""}
        <div class="actions"><a class="primary" href="${root}app.html#bar">Find drinks for your bar</a></div>
      </section>
    </div>
    </article>
    <h2 class="browse-heading">Browse recipes</h2>
    ${collectionLinks("../../", "", entry)}
    <section class="more-cocktails"><h2>More cocktails</h2><ul class="related">${related
      .map(other => `<li><a href="../${other.slug}/">${escape(other.recipe.name)}</a></li>`).join("")}</ul></section>`, root),
  };
}

function guide(slug: string, name: string, intro: string, advice: string, matches: (e: Entry) => boolean) {
  const entries = publicRecipes.filter(matches);
  if (!entries.length) throw new Error("Empty guide " + slug);
  return { slug, name, intro, advice, entries };
}
const withKinds = (...kinds: string[]) => (e: Entry) =>
  kinds.every(k => e.recipe.ingredients.some(([kind]) => kind === k));
const picks = (...ids: string[]) => (e: Entry) => ids.includes(e.id);
const occasions = [
  ["vinyl-night", "Vinyl night",
    "Ask everyone to bring one record. Play a side all the way through while you pass around bowls of smoked almonds.",
    "Start with a Scotch Highball for a long drink or an Old Fashioned for a slow sip. Set out orange peels and large cubes before the first track.",
    "old-fashioned highball manhattan boulevardier rob-roy rusty-nail godfather bobby-burns toronto vieux-carre sazerac old-pal boulevardier-blanc rum-old-fashioned"],
  ["rooftop-aperitivo", "Rooftop aperitivo",
    "Start an hour before sunset with olives, potato chips and warm focaccia. Put a few small plates at each end of the table.",
    "Offer a Negroni and a lighter, sparkling Americano from the same bottles of Campari and sweet vermouth. Add soda at the last moment.",
    "negroni white-negroni americano aperol-spritz hugo bicicletta negroni-sbagliato campari-soda garibaldi kir"],
  ["bagel-brunch", "Sunday bagel brunch",
    "Set out sliced bagels, labneh, smoked salmon and a plate of cucumber, radish and dill. Let guests assemble their own.",
    "Pair a peppery Bloody Mary with the smoked salmon or a peach Bellini with a toasted bagel and soft cheese. Chill the juice and sparkling wine separately.",
    "bloody-mary bellini mimosa screwdriver greyhound garibaldi madras gin-fizz"],
  ["martini-hour", "Martini & oyster night",
    "Set up a small garnish bar with lemon twists, olives and cocktail onions. Serve oysters or a plate of salty potato chips with crème fraîche.",
    "Try a Dry Martini with lemon for a clean finish or a Gibson with a pickled onion. Chill the glasses before guests arrive.",
    "martini dirty-martini vodka-martini gibson vesper bijou hanky-panky gin-and-tonic"],
  ["taco-night", "Taco night",
    "Put a stack of warm tortillas in the middle of the table and serve two contrasting salsas, one roasted and one fresh.",
    "Try a grapefruit Paloma with the roasted salsa or a Mezcal Margarita with grilled mushrooms. Salt only half the rim so guests can choose.",
    "paloma margarita mezcal-margarita ranch-water mexican-mule el-diablo tequila-sunrise oaxaca-old-fashioned naked-and-famous"],
  ["garden-party", "Garden picnic",
    "Pack a blanket, cucumber sandwiches and a bowl of strawberries. Keep mint in a small jar of water until you are ready to serve.",
    "Choose a tall Tom Collins for a citrusy pour or a Bramble with the berries. Pack the soda separately to keep its fizz.",
    "tom-collins gin-rickey gin-buck mojito mint-julep bees-knees southside clover-club bramble hugo gin-fizz gimlet bennett gin-and-tonic"],
  ["island-supper", "Island supper",
    "Bring grilled pineapple, lime wedges and a big platter of jerk chicken or charred sweet potatoes to the table.",
    "A tart Daiquiri cuts through the sweet glaze. For something more bitter, pair the pineapple with a Jungle Bird. Make crushed ice ahead.",
    "daiquiri hemingway-daiquiri daiquiri-no-2 dark-n-stormy mai-tai jungle-bird mary-pickford hurricane hotel-nacional planters-punch queens-park-swizzle cuba-libre caipirinha bay-breeze sea-breeze"],
  ["dessert-club", "Dessert club",
    "Ask each guest to bring a dessert to slice and share. Set out small plates and serve the least sweet desserts first.",
    "Pair chocolate cake with an Espresso Martini or buttery shortbread with Irish Coffee. For a creamy dessert, try a White Russian in its place.",
    "espresso-martini irish-coffee black-russian white-russian french-connection godfather"],
  ["midnight-toast", "Midnight toast",
    "Have guests write a wish on the back of a postcard. Collect the cards in a bowl and read a few aloud before the toast.",
    "Pick a Kir Royale for a touch of blackcurrant or a French 75 for bright lemon. Line up the glasses and add sparkling wine just before serving.",
    "kir-royale french-75 champagne-cocktail bellini kir negroni-sbagliato"],
  ["film-noir", "Film noir night",
    "Turn the lights down for a black-and-white double feature. Set out popcorn with black pepper and parmesan.",
    "Try a citrusy Sidecar or a floral Aviation before the opening credits. Save the shaker for intermission.",
    "sidecar aviation casino corpse-reviver-no-2 last-word white-lady paper-plane martini vesper pisco-sour new-york-sour"],
  ["card-night", "Card night",
    "Deal a few hands around a small table with pretzels and toasted nuts. Give each player a distinct coaster to keep drinks straight.",
    "Choose a Moscow Mule or Kentucky Mule to share the same ginger beer and lime setup. For a shorter drink, shake a Gold Rush between rounds.",
    "moscow-mule kentucky-mule gold-rush whiskey-sour brown-derby new-york-sour highball vodka-soda cape-codder cosmopolitan kamikaze"],
] as const;
const eventGuides = occasions.map(([slug, name, intro, advice, ids]) =>
  guide(slug, name, intro, advice, picks(...ids.split(" "))));
const collections = [
  ...eventGuides,
  guide("what-can-i-make", "What cocktails can I make with what I have?",
    "With a spirit and a citrus fruit, start with a sour. With soda, try a highball. With vermouth, look for a stirred drink.",
    "Open your home bar, add your bottles and mixers, then choose Ready now under Recipes. Missing 1 shows what one more ingredient would unlock. These short recipes are a good starting point.",
    e => e.recipe.ingredients.length <= 3),
  guide("gin-and-lime", "Cocktails with gin and lime",
    "For a dry, sparkling drink, choose a Gin Rickey. For a shorter drink with a touch of sugar, shake a Bennett. For equal parts gin, lime and two liqueurs, try a Last Word.",
    "For a longer drink, fill the glass with ice before adding soda. For the shaken drinks, chill the coupe while you measure.", withKinds("Gin", "Lime")),
  guide("three-ingredient-cocktails", "Three-ingredient cocktails",
    "A Negroni uses equal parts gin, Campari and sweet vermouth. A Daiquiri starts with rum and balances fresh lime with syrup.",
    "Each drink below uses three measured ingredients, excluding ice and garnish. Stir spirit-forward drinks and shake fresh citrus with ice.", e => e.recipe.ingredients.length === 3),
  guide("home-bar-essentials", "Essential bottles for a home bar",
    "Start with a drink you already like. Gin, Campari and sweet vermouth make a Negroni. Add bourbon for a Boulevardier or soda for an Americano.",
    "If you prefer fresh citrus, start with white rum, limes and syrup for a Daiquiri. Mint and soda turn that shopping list into a Mojito kit.",
    picks("negroni","americano","boulevardier","daiquiri","mojito","gin-rickey")),
  guide("dinner-party-cocktails", "Cocktails for a dinner party",
    "Offer a sparkling aperitif and a stirred drink. A spritz is quick to build in the glass, while a Negroni can be measured ahead.",
    "For four Negronis, mix 120 ml each of gin, Campari and sweet vermouth. Chill the mixture, then stir each 90 ml serving with ice. Add bubbles to spritzes only as guests arrive.",
    picks("negroni","aperol-spritz","bicicletta","americano","hugo","negroni-sbagliato")),
  guide("cocktail-substitutions", "Cocktail ingredient substitutions",
    "Out of gin for a Negroni? Use bourbon for a Boulevardier or prosecco for a Sbagliato. If you have dry vermouth and rye, make an Old Pal.",
    "Keep the bitter component steady and change one ingredient at a time. Stir the whiskey versions with ice. Pour sparkling wine last to preserve its bubbles.",
    picks("negroni","boulevardier","old-pal","negroni-sbagliato")),
  guide("cocktail-techniques", "Cocktail techniques and glassware",
    "Stir a Martini with ice and strain into a chilled stemmed glass. Shake a Daiquiri to aerate the juice and strain into a coupe.",
    "A rocks glass leaves room for one large cube. A tall highball holds ice and a carbonated mixer. Add the mixer after shaking or stirring the other ingredients.",
    picks("martini","daiquiri","old-fashioned","highball","tom-collins")),
  guide("cocktails-by-ingredient", "Cocktails by ingredient",
    "Pick a base spirit, then check what else is on the shelf. A single mixer can be enough for a tall drink.",
    "Browse the ingredient links below or search All recipes for any bottle, mixer or citrus fruit.", e => e.recipe.ingredients.length === 2),
  ...[
    ["Gin","Choose a Martini for a short, dry drink or a Collins for a long drink with lemon and soda."],
    ["Tequila","Pair tequila with lime and soda for Ranch Water or add orange liqueur for a Margarita."],
    ["Bourbon","Try a stirred Old Fashioned, a honeyed Gold Rush or a ginger-forward Kentucky Mule."],
    ["Vodka","Use grapefruit for a Greyhound, cranberry for a Cape Codder or both for a Sea Breeze."],
    ["White rum","A Daiquiri balances white rum, lime and sugar. For a longer drink add mint and soda."],
    ["Campari","For a light, bubbly drink add soda. For deeper flavor, add sweet vermouth and gin."],
  ].map(([kind, intro]) => guide(kind.toLowerCase().replaceAll(" ", "-") + "-cocktails",
    kind + " cocktails", intro, "Every recipe here uses " + kind.toLowerCase() + ". Choose a drink to see quantities in ounces and millilitres.", withKinds(kind))),
];
function browseOptions() {
  const groups = [
    ["By occasion", occasions.map(([slug, name]) => [slug, name] as const)],
    ["By ingredient", [
      ["gin-cocktails","Gin"], ["tequila-cocktails","Tequila"], ["bourbon-cocktails","Bourbon"],
      ["vodka-cocktails","Vodka"], ["white-rum-cocktails","White rum"], ["campari-cocktails","Campari"],
      ["gin-and-lime","Gin and lime"], ["cocktails-by-ingredient","More ingredients"],
    ]],
    ["Recipe collections", [
      ["dinner-party-cocktails","Dinner party"], ["three-ingredient-cocktails","Three ingredients"],
      ["what-can-i-make","What can I make?"],
    ]],
    ["Home bar guides", [
      ["home-bar-essentials","Essential bottles"], ["cocktail-substitutions","Substitutions"],
      ["cocktail-techniques","Techniques and glassware"],
    ]],
  ] as const;
  return groups.map(([title, options]) => `<section><h3>${title}</h3>${options.map(([slug, label]) => {
    if (!collections.some(group => group.slug === slug)) throw new Error("Unknown guide " + slug);
    return `<a href="../guides/${slug}/">${escape(label)}</a>`;
  }).join("")}</section>`).join("");
}

function collectionLinks(root: string, omit = "", entry?: Entry) {
  if (entry) {
    const options = eventGuides.filter(g => g.entries.includes(entry))
      .map(g => [g.name, "guides/" + g.slug + "/"]);
    const base = entry.recipe.ingredients[0][0];
    const byBase = collections.find(g => g.name === base + " cocktails");
    options.push([base, byBase ? "guides/" + byBase.slug + "/" : "recipes/?q=" + encodeURIComponent(base)],
      [families[entry.id], "recipes/?family=" + encodeURIComponent(families[entry.id])]);
    const distinct = options.filter(([name], i) => options.findIndex(([other]) => name === other) === i);
    if (distinct.length < 3) distinct.push(["All recipes", "recipes/"]);
    return `<nav class="collection-links" aria-label="Browse recipes">${distinct.slice(0, 3).map(([label, path]) =>
      `<a href="${root}${path}">${escape(label)}</a>`).join("")}</nav>`;
  }
  const links = collections.filter(g => g.slug !== omit);
  return links.length ? `<nav class="collection-links" aria-label="Cocktail guides">${links.map(g =>
    `<a href="${root}guides/${g.slug}/">${escape(g.name)}</a>`).join("")}</nav>` : "";
}

const responsePolicy = "default-src 'none'; manifest-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'";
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
        <button class="browse-button" hidden type="button" aria-haspopup="dialog" aria-controls="browse-dialog">
          <svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 4h3m3 0h10M2 10h3m3 0h10M2 16h3m3 0h10"/></svg>Browse
        </button>
        <dialog id="browse-dialog" aria-labelledby="browse-title">
          <div class="browse-head"><h2 id="browse-title">Browse recipes</h2>
            <button type="button" aria-label="Close"><span class="search-close"></span></button>
          </div>
          ${browseOptions()}
        </dialog>
        <noscript>${collectionLinks("../")}</noscript>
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
        ${cards(publicRecipes, "../")}
        `, "../"), "../");
      for (const entry of publicRecipes) {
        const {page, content} = recipePage(entry);
        write(page, content, "../../");
        const imageFolder = resolve(output, "images/cocktails");
        mkdirSync(imageFolder, {recursive:true});
        const id = recipeArtId(entry.recipe);
        copyFileSync(resolve(source, `src/plates/${id}.svg`), resolve(imageFolder, id + ".svg"));
      }
      for (const group of collections) {
        const list = group.entries;
        const page = { path: "/guides/" + group.slug + "/", title: group.name + " | The Home Bar",
          description: group.intro, image: coverArt(list[0]),
          schema: { "@context": "https://schema.org", "@type": "ItemList", name: group.name,
            itemListElement: list.map((e, i) => ({"@type":"ListItem", position:i+1, name:e.recipe.name, url:origin+"/recipes/"+e.slug+"/"})) } };
        write(page, shell(`<a class="back" href="../../recipes/">All recipes</a>
          <div class="pagehead"><h1 class="collection-title">${escape(group.name)}</h1></div>
          <p class="collection-copy">${escape(group.intro)}</p>
          <p class="collection-copy">${escape(group.advice)}</p>
          ${cards(list, "../../")}<div class="actions"><a href="../../recipes/">Browse all recipes</a></div>`, "../../"), "../../");
      }
      const sitemapPaths = [...collections.map(g => "/guides/" + g.slug + "/"),"/", "/recipes/", ...publicRecipes.map(entry => `/recipes/${entry.slug}/`), "/about", "/help"];
      writeFileSync(resolve(output, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPaths.map(path => `  <url><loc>${origin + path}</loc>${path === "/" ? `<lastmod>${homeUpdated}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`);
    },
  };
}
