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

export function track(event: EventName) {
  if (location.origin !== "https://thehome.bar" || privacySignal() || analyticsDisabled()) return;
  void fetch("/api/event", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    headers: { "X-Home-Bar-Event": event },
  }).catch(() => {});
}
