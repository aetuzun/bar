import type { Recipe } from "./data";

// The source recipes use millilitres. Display approximate bar measures at 30 ml per oz.
export function measure(
  amount: number,
  unit: Recipe["ingredients"][number][2],
) {
  return unit === "ml"
    ? Number((amount / 30).toFixed(2)) + " oz / " + amount + " ml"
    : amount + " " + (amount === 1
        ? { dashes: "dash", leaves: "leaf", wedge: "wedge" }[unit]
        : unit === "wedge" ? "wedges" : unit);
}
