import "server-only";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import * as schema from "./schema";
import { backfillMatchKeys } from "./backfill";
import { Database } from "./sqlite";

const bundled = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.DATABASE_PATH ?? "db/xlevel.sqlite");
// Vercel demo: the deployment is read-only, so work on a /tmp copy of the bundled snapshot (changes reset on cold start)
const file = process.env.VERCEL ? "/tmp/xlevel.sqlite" : bundled;

/** One connection per server process (kept on globalThis so dev reloads don't open a new one each time). */
function open() {
  if (file !== bundled && !existsSync(file)) copyFileSync(bundled, file);
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite.asBetterSqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(/*turbopackIgnore: true*/ process.cwd(), "db/migrations") });
  backfillMatchKeys(sqlite);
  return db;
}

const g = globalThis as unknown as { __xlevelDb?: ReturnType<typeof open> };
export const db = (g.__xlevelDb ??= open());
export { schema };
