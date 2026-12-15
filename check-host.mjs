import assert from "node:assert/strict";

const base = new URL(process.argv[2]);
assert.equal(base.protocol, "https:");
for (const path of ["", "about.html", "privacy.html", "terms.html", "help.html", "missing-page-check"]) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(12000) });
  assert.equal(new URL(response.url).origin, base.origin);
  assert.equal(response.status, path === "missing-page-check" ? 404 : 200, path);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  const policy = response.headers.get("content-security-policy") ?? "";
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, /script-src 'self'/);
  const html = await response.text();
  assert.match(html, /The Home Bar|The Home · Bar/);
  if (path === "") {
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
