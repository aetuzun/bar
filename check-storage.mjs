import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const { openBar, backupText, restoreBackup, publishSnapshot, guestUrl, guestMenu } =
    await server.ssrLoadModule("/src/store.ts");
  const { recipes, families, seed, kindGroup, availability } = await server.ssrLoadModule("/src/data.ts");
  assert.equal(new Set(recipes.map(recipe => recipe.id)).size, recipes.length);
  assert.equal(new Set(seed.map(item => item.id)).size, seed.length);
  assert.equal(kindGroup("constructor"), "Mixers");
  for (const recipe of recipes) {
    assert.ok(families[recipe.id], recipe.name);
    assert.ok(recipe.ingredients.length && recipe.steps.trim(), recipe.name);
    assert.ok(recipe.ingredients.every(([kind, amount]) => kind.trim() && amount > 0), recipe.name);
  }
  let stored = null;
  globalThis.localStorage = {
    getItem: () => stored,
    setItem: (_, value) => { stored = value; },
  };
  globalThis.location = new URL("https://example.org/#menu");
  const bar = openBar();
  const starter = publishSnapshot(bar.state);
  assert.equal(starter.ids.length, bar.state.draft.length);
  for (const recipe of recipes.filter(recipe => starter.ids.includes(recipe.id))) {
    assert.equal(availability(recipe, seed).ready, true, recipe.name);
  }
  const stale = openBar();
  const next = { ...bar.state, title: "Dinner", favorites: ["martini"] };
  bar.save(next);
  assert.throws(() => stale.save(stale.state));
  const saved = openBar().state;
  assert.equal(saved.title, "Dinner");
  assert.deepEqual(restoreBackup(backupText(saved)), saved);
  const snapshot = publishSnapshot(saved);
  assert.deepEqual(guestMenu(new URL(guestUrl(snapshot)).hash), snapshot);
  const privateRecipe = { ...recipes[0], id: "custom-" + crypto.randomUUID(), steps: "Private preparation" };
  const custom = { ...saved, customRecipes: [privateRecipe], draft: [privateRecipe.id] };
  const share = guestUrl(publishSnapshot(custom));
  assert.equal(guestMenu(new URL(share).hash).cocktails[0].name, privateRecipe.name);
  assert.ok(!share.includes("Private") && !share.includes("shoppingRecipes"));
  assert.deepEqual(guestMenu("#guest/invalid?p=malformed").ids, []);
  assert.throws(() => restoreBackup(backupText({ ...saved, items: [null] })));
  assert.throws(() => restoreBackup(backupText({ ...saved, draft: ["unknown-id"] })));
  stored = JSON.stringify({items:[{...saved.items[0], status:"Needs confirmation"}]});
  assert.equal(openBar().state.items[0].status, "Unavailable");
  for (const invalid of ["broken", '{"schemaVersion":2,"items":[]}']) {
    stored = invalid;
    const session = openBar();
    assert.ok(session.problem);
    assert.throws(() => session.save(next));
    assert.equal(stored, invalid);
  }
  console.log("Storage, migration, backup and guest checks passed.");
} finally {
  await server.close();
}
