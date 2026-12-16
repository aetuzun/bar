import { currentSourceNames, landingNames, increaseDaily, utcDate } from "../_analytics.js";
const events = new Set([
  "visit", "guest_menu_opened", "bottle_added", "cocktail_saved",
  "custom_cocktail_created", "menu_saved", "menu_published", "backup_restored",
]);

export async function onRequestPost({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const reply = status => new Response(null, {
    status, headers: { "Cache-Control": "no-store" },
  });
  if (url.origin !== "https://thehome.bar" || request.headers.get("Origin") !== url.origin) return reply(403);
  if (request.headers.get("Sec-GPC") === "1" || request.headers.get("DNT") === "1") return reply(204);
  const event = request.headers.get("X-Home-Bar-Event");
  if (url.search || !events.has(event)) return reply(400);
  if (request.body) {
    const reader = request.body.getReader();
    const first = await reader.read();
    if (!first.done) {
      await reader.cancel();
      return reply(400);
    }
  }
  if (!env.BAR_ANALYTICS) return reply(503);
  const sourceValue = request.headers.get("X-Home-Bar-Source");
  const landingValue = request.headers.get("X-Home-Bar-Landing");
  const source = event === "visit" && Object.hasOwn(currentSourceNames, sourceValue) ? sourceValue : "";
  const landing = source && Object.hasOwn(landingNames, landingValue) ? landingValue : "";
  env.BAR_ANALYTICS.writeDataPoint({ blobs: [event, source, landing], doubles: [1] });
  if (env.BAR_ANALYTICS_ARCHIVE) {
    waitUntil(increaseDaily(env.BAR_ANALYTICS_ARCHIVE, utcDate(new Date(), 0), event, source, landing)
      .catch(() => console.error("Could not archive an analytics event")));
  }
  return reply(204);
}
