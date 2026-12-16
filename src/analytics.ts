const key = "the-home-bar.analytics-off";
type PrivacyNavigator = Navigator & { globalPrivacyControl?: boolean };
export type SavedEvent =
  "bottle_added" | "cocktail_saved" | "custom_cocktail_created" | "menu_saved" | "menu_published";
type EventName = SavedEvent | "visit" | "guest_menu_opened" | "backup_restored";

export function privacySignal() {
  return (navigator as PrivacyNavigator).globalPrivacyControl === true || navigator.doNotTrack === "1";
}

export function analyticsDisabled() {
  try { return localStorage.getItem(key) === "1"; } catch { return true; }
}

export function setAnalyticsDisabled(disabled: boolean) {
  if (disabled) localStorage.setItem(key, "1");
  else localStorage.removeItem(key);
}

const sourceHosts: Record<string, string[]> = {
  google: ["google.com", "google.co.uk", "google.ca", "google.com.au"],
  bing: ["bing.com"],
  chatgpt: ["chatgpt.com"],
  perplexity: ["perplexity.ai"],
  pinterest: ["pinterest.com", "pin.it"],
  instagram: ["instagram.com"],
  youtube: ["youtube.com", "youtu.be"],
  reddit: ["reddit.com", "redd.it"],
};
const taggedSources: Record<string, string> = {
  google: "google", bing: "bing", "chatgpt.com": "chatgpt", chatgpt: "chatgpt",
  perplexity: "perplexity", pinterest: "pinterest", instagram: "instagram",
  youtube: "youtube", reddit: "reddit", newsletter: "newsletter", partner: "partner",
};
const publicRecipes = new Set(["negroni","dry-martini","old-fashioned","margarita","daiquiri","hugo-spritz"]);

function arrival() {
  const referrer = document.referrer ? new URL(document.referrer) : undefined;
  if (referrer?.origin === location.origin) return;
  const tagged = new URLSearchParams(location.search).get("utm_source")?.toLowerCase() ?? "";
  const host = referrer?.hostname ?? "";
  const referring = Object.entries(sourceHosts).find(([, domains]) =>
    domains.some(domain => host === domain || host.endsWith("." + domain)))?.[0];
  const source = Object.hasOwn(taggedSources, tagged) ? taggedSources[tagged] : referring ?? (host ? "other" : "direct");
  const [section, recipe] = location.pathname.split("/").filter(Boolean);
  const landing = section === "recipes"
    ? (publicRecipes.has(recipe) ? recipe : recipe ? "recipe" : "recipes")
    : section === "app" || section === "app.html" || (section === undefined && Boolean(location.hash)) ? "app"
      : section ? "info" : "home";
  return {source, landing};
}

export function track(event: EventName) {
  if (location.origin !== "https://thehome.bar" || privacySignal() || analyticsDisabled()) return;
  const headers: Record<string, string> = {"X-Home-Bar-Event": event};
  if (event === "visit") {
    const entry = arrival();
    if (entry) {
      headers["X-Home-Bar-Source"] = entry.source;
      headers["X-Home-Bar-Landing"] = entry.landing;
    }
  }
  void fetch("/api/event", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    headers,
  }).catch(() => {});
}
