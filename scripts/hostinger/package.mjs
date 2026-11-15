/**
 * Builds the app and packs deploy/xlevel-hostinger.zip for a Hostinger "Web App" (upload source files).
 *
 *   node scripts/hostinger/package.mjs            (add --skip-build to reuse the current .next)
 *
 * Hostinger's build machine can't run Next's compiler (glibc 2.28), so the zip carries a prebuilt .next and its
 * package.json "build" step only runs scripts/hostinger/prepare-runtime.mjs. Secrets are not in the zip: they live
 * on the server in ~/xlevel-data/.env.production, next to the database and product photos.
 */
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const out = path.join(root, "deploy");
const stage = path.join(out, "stage");
const zip = path.join(out, "xlevel-hostinger.zip");
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: "inherit" });

if (!process.argv.includes("--skip-build")) run("npm run build");

// hashed external package links, e.g. "sharp-20c6a5da84e2135f" -> "sharp"
const extDir = path.join(root, ".next", "node_modules");
const links = {};
const scan = (dir, prefix = "") => {
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    if (name.startsWith("@") && !prefix) scan(path.join(dir, name), `${name}/`);
    else links[prefix + name] = prefix + name.replace(/-[0-9a-f]{16}$/, "");
  }
};
scan(extDir);
writeFileSync(path.join(root, ".next", "external-links.json"), JSON.stringify(links, null, 2));

const standalone = path.join(root, ".next", "standalone");
if (!existsSync(path.join(standalone, "server.js"))) throw new Error('no .next/standalone/server.js: is output: "standalone" set in next.config.mjs?');
writeFileSync(path.join(standalone, ".next", "external-links.json"), JSON.stringify(links, null, 2));

rmSync(out, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
// .next/server is duplicated inside standalone; node_modules link folders are rebuilt on the server
const skipNext = new Set(["cache", "dev", "node_modules", "trace", "trace-build", "diagnostics", "types", "server"]);
// the database and photos live in ~/xlevel-data on the server, so drop the local copies the file tracing pulled in
const skipStandalone = (rel) => rel[1] === "storage" || (rel[1] === "db" && /\.sqlite/.test(rel[2] ?? "")) || (rel[1] === ".next" && rel[2] === "node_modules");
cpSync(path.join(root, ".next"), path.join(stage, ".next"), {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(path.join(root, ".next"), src).split(path.sep);
    return !skipNext.has(rel[0]) && !(rel[0] === "standalone" && skipStandalone(rel));
  },
});
// a standalone server serves static assets and public files only from its own folder
cpSync(path.join(root, ".next", "static"), path.join(stage, ".next", "standalone", ".next", "static"), { recursive: true });
cpSync(path.join(root, "public"), path.join(stage, ".next", "standalone", "public"), { recursive: true });
for (const p of ["public", "messages", "src", "db/migrations", "scripts/hostinger", "next.config.mjs", "tsconfig.json", "package-lock.json"]) {
  cpSync(path.join(root, p), path.join(stage, p), { recursive: true });
}
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
pkg.scripts = {
  build: "node scripts/hostinger/prepare-runtime.mjs",
  start: "node scripts/hostinger/prepare-runtime.mjs && node .next/standalone/server.js",
};
writeFileSync(path.join(stage, "package.json"), JSON.stringify(pkg, null, 2));

const tar = process.platform === "win32" ? "C:\\Windows\\System32\\tar.exe" : "bsdtar";
run(`"${tar}" -a -c -f "${zip}" ${readdirSync(stage).map((n) => `"${n}"`).join(" ")}`, stage);
rmSync(stage, { recursive: true, force: true });
console.log(`\n${zip}  ${(statSync(zip).size / 1048576).toFixed(1)} MB`);
