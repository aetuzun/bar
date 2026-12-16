export const footerLinks = [
  ["About", "about.html", "about"],
  ["FAQ", "help.html", "help"],
  ["Privacy", "privacy.html", "privacy"],
  ["Terms", "terms.html", "terms"],
] as const;

export const copyright = "© 2026 The Home Bar";
export const motionPath = (paused: boolean) => paused ? "M8 5v14l11-7Z" : "M9 5v14m6-14v14";
