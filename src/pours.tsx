import type { Item } from "./data";
export const pourStyles = [
  "Whisky",
  "Red wine",
  "White wine",
  "Rosé",
  "Sparkling wine",
  "Wine",
] as const;
export type Pour = { name: string; style: (typeof pourStyles)[number]; whiskyType?: string };
export const eligible = (item: Item) =>
  item.group === "Whiskies" || item.group === "Wine & sparkling";
export const inStock = (item: Item) =>
  eligible(item) && (item.status === "Available" || item.status === "Low");
export function describe(item: Item): Pour {
  if (item.group === "Whiskies") {
    const whiskyType = item.kind.trim().slice(0, 80);
    return { name: item.name, style: "Whisky", whiskyType: whiskyType || undefined };
  }
  const explicit = pourStyles.find(style => style === item.kind && style !== "Whisky");
  if (item.group === "Wine & sparkling" && explicit) return { name: item.name, style: explicit };
  const text = (item.kind + " " + item.name).toLowerCase();
  const style =
    /prosecco|sparkling|champagne|cava|crémant/.test(text)
        ? "Sparkling wine"
        : /rosé|\brose\b/.test(text)
          ? "Rosé"
          : /\bred\b|pinot noir|cabernet|merlot|syrah/.test(text)
            ? "Red wine"
            : /\bwhite\b|chardonnay|sauvignon blanc|riesling/.test(text)
              ? "White wine"
              : "Wine";
  return { name: item.name, style };
}

// Keep a bottle's silhouette consistent across the host and shared menus.
export function pourGlass({ style, name, whiskyType }: Pour) {
  const label = [name, whiskyType].join(" ");
  if (style === "Whisky") {
    if (/scotch|malt|japanese|islay|speyside/i.test(label)) return "tulip";
    if (/rye|irish|canadian/i.test(label)) return "crystal";
    return "rocks";
  }
  if (style === "Sparkling wine") return /champagne|crémant/i.test(label) ? "coupe" : "flute";
  if (style === "Rosé") return "rose";
  if (style === "White wine") return "white";
  if (style === "Red wine") return /pinot|burgund|bourgogne|gamay|beaujolais|nebbiolo/i.test(label) ? "burgundy" : "bordeaux";
  if (/port\b|rioja|malbec|shiraz|sangiovese|zinfandel|barolo/i.test(label)) return "bordeaux";
  return "white";
}

export function PourRow({ pour }: { pour: Pour }) {
  return (
    <>
      <div className="drink-art">
        <img className="glass painted" alt="" src={`images/pours/${pourGlass(pour)}.webp?v=3`} loading="lazy" />
      </div>
      <div>
        <h2>{pour.name}</h2>
        <p className="flavor">{pour.whiskyType || pour.style}</p>
      </div>
    </>
  );
}
