const page = { "#help": "help.html", "#privacy": "privacy.html" }[location.hash] || "about.html";
location.replace(new URL(page, location.href));
