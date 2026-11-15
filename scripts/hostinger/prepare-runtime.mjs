/**
 * Runs on the Hostinger server (as the package's "build" step and again before "start") for an app that was built
 * elsewhere. Hostinger's shared hosting has glibc 2.28, which Next's compiler can't run on, so we ship a prebuilt .next.
 *
 * 1. Recreates .next/node_modules: Turbopack links external packages (sharp, …) there under hashed names, and the
 *    links made on the build machine point at its own paths.
 * 2. Links the production env file from the persistent data folder (kept outside the app folder, which each deploy
 *    replaces), so secrets never travel inside the upload.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const root = process.cwd();
const dataDir = process.env.XLEVEL_DATA_DIR ?? path.join(homedir(), "xlevel-data");

const listFile = path.join(root, ".next", "external-links.json");
const links = existsSync(listFile) ? JSON.parse(readFileSync(listFile, "utf8")) : {};
const standalone = path.join(root, ".next", "standalone");

/** Points <appDir>/.next/node_modules/<hashed name> at <appDir>/node_modules/<package>. */
function linkExternals(appDir) {
  for (const [hashed, pkg] of Object.entries(links)) {
    const at = path.join(appDir, ".next", "node_modules", hashed);
    mkdirSync(path.dirname(at), { recursive: true });
    rmSync(at, { force: true, recursive: true });
    symlinkSync(path.relative(path.dirname(at), path.join(appDir, "node_modules", pkg)), at, "dir");
  }
  console.log(`${appDir}: linked ${Object.keys(links).length} external packages`);
}

function linkEnv(appDir) {
  const src = path.join(dataDir, ".env.production");
  const dst = path.join(appDir, ".env.production");
  if (!existsSync(src)) return console.warn(`no ${src}: the app will start without production settings`);
  rmSync(dst, { force: true });
  symlinkSync(src, dst);
  console.log(`linked ${dst} -> ${src}`);
}

linkExternals(root);
linkEnv(root);

if (existsSync(standalone)) {
  // The standalone server was traced on the build machine, so its native packages are that machine's builds.
  // Swap in the ones npm just installed here (sharp's Linux binaries live in @img/*).
  const natives = [...new Set(Object.values(links)), "@img"];
  for (const pkg of natives) {
    const src = path.join(root, "node_modules", pkg);
    if (!existsSync(src)) continue;
    const dst = path.join(standalone, "node_modules", pkg);
    rmSync(dst, { force: true, recursive: true });
    cpSync(src, dst, { recursive: true, dereference: true });
  }
  console.log(`standalone: replaced ${natives.join(", ")} with this machine's builds`);
  linkExternals(standalone);
  linkEnv(standalone);
}
