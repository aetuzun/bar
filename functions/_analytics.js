export const currentSourceNames = {
  google: "Google", bing: "Bing", chatgpt: "ChatGPT", perplexity: "Perplexity",
  pinterest: "Pinterest", instagram: "Instagram", youtube: "YouTube",
  reddit: "Reddit", newsletter: "Newsletter", partner: "Partner",
  other: "Other sites", direct: "Direct / unknown",
};
export const landingNames = {
  home: "Home", app: "Bar app", recipes: "Recipe index", negroni: "Negroni",
  "dry-martini": "Dry Martini", "old-fashioned": "Old Fashioned",
  margarita: "Margarita", daiquiri: "Daiquiri", "hugo-spritz": "Hugo Spritz",
  recipe: "Other recipe pages", info: "Other public pages",
};

export function utcDate(now, offset) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset))
    .toISOString().slice(0, 10);
}

export function increaseDaily(db, day, event, source, landing) {
  return db.prepare(`INSERT INTO analytics_daily (day, event, source, landing, total)
    VALUES (?, ?, ?, ?, 1) ON CONFLICT(day, event, source, landing)
    DO UPDATE SET total = total + 1`).bind(day, event, source, landing).run();
}

export async function archiveCompletedDays(db, rows, before) {
  const writes = rows.filter(row => row.day < before).map(row =>
    db.prepare(`INSERT INTO analytics_daily (day, event, source, landing, total)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT(day, event, source, landing)
      DO UPDATE SET total = excluded.total`)
      .bind(row.day, row.event, row.source ?? "", row.landing ?? "", Number(row.total)));
  for (let i = 0; i < writes.length; i += 60) await db.batch(writes.slice(i, i + 60));
}
