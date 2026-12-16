import assert from "node:assert/strict";

const base = new URL(process.argv[2]);
assert.equal(base.protocol, "https:");
for (const path of ["", "about.html", "privacy.html", "terms.html", "help.html", "app.html", "recipes/", "recipes/negroni/", "recipes/dry-martini/", "recipes/old-fashioned/", "recipes/margarita/", "recipes/daiquiri/", "recipes/hugo-spritz/", "missing-page-check"]) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(12000) });
  assert.equal(new URL(response.url).origin, base.origin);
  assert.equal(response.status, path === "missing-page-check" ? 404 : 200, path);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("referrer-policy"), "same-origin");
  const policy = response.headers.get("content-security-policy") ?? "";
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, /script-src 'self'/);
  const html = await response.text();
  assert.match(html, /The Home Bar|The Home · Bar/);
  if (path.startsWith("recipes/")) {
    assert.match(html, /rel="canonical"/);
    if (path !== "recipes/") assert.match(html, /application\/ld\+json/);
  }
  if (path === "" || path === "app.html") {
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)];
    assert.ok(scripts.length);
    for (const [, src] of scripts) {
      const asset = new URL(src, base);
      assert.equal(asset.origin, base.origin);
      const result = await fetch(asset, { signal: AbortSignal.timeout(12000) });
      assert.equal(result.status, 200);
      assert.match(result.headers.get("content-type") ?? "", /javascript/);
      await result.body?.cancel();
    }
  }
  console.log("Passed", response.url);
}

const sitemap = await fetch(new URL("sitemap.xml", base));
assert.equal(sitemap.status, 200);
assert.match(await sitemap.text(), /https:\/\/thehome\.bar\/recipes\/negroni\//);
