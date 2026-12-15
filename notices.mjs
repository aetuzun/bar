import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const read = path => readFileSync(path, "utf8");
const packages = JSON.parse(read("package-lock.json")).packages;
const notices = [];
for (const [path, metadata] of Object.entries(packages)) {
  if (!path || metadata.dev) continue;
  const license = readdirSync(path).find(name => /^license(\.txt|\.md)?$/i.test(name));
  if (!license) throw new Error("Review missing license for " + path);
  notices.push(path.replace("node_modules/", "") + " " + metadata.version + "\n" + read(path + "/" + license));
}
const mit = read("node_modules/react/LICENSE");
const permission = mit.indexOf("Permission is hereby granted");
if (permission < 0) throw new Error("Review MIT license text");
notices.push("QR Code generator library (TypeScript) — MIT\nCopyright (c) Project Nayuki.\n\n" + mit.slice(permission));
writeFileSync("dist/notices.txt", notices.join("\n\n"));
