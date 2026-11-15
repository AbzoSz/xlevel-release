import type BetterSqlite3 from "better-sqlite3";
import { DatabaseSync, type StatementSync } from "node:sqlite";

/**
 * A small better-sqlite3-compatible wrapper around Node's built-in `node:sqlite`.
 *
 * Why: the production host (Hostinger shared/Business Web Apps) runs glibc 2.28, and better-sqlite3's prebuilt
 * binary needs glibc 2.29 (and the host has no C compiler to rebuild it). `node:sqlite` ships inside Node itself,
 * so it works anywhere Node 22.13+ runs. Drizzle's better-sqlite3 driver only uses the surface implemented here.
 */
type Params = unknown[];

class Statement {
  constructor(private stmt: StatementSync) {}
  run(...params: Params) {
    return this.stmt.run(...(params as never[]));
  }
  all(...params: Params): unknown[] {
    return this.stmt.all(...(params as never[]));
  }
  get(...params: Params): unknown {
    return this.stmt.get(...(params as never[]));
  }
  /** better-sqlite3's raw mode: rows come back as arrays of column values (drizzle maps them to fields) */
  raw() {
    const stmt = this.stmt;
    const arrays = <T>(fn: () => T): T => {
      stmt.setReturnArrays(true);
      try {
        return fn();
      } finally {
        stmt.setReturnArrays(false);
      }
    };
    return {
      all: (...params: Params) => arrays(() => stmt.all(...(params as never[]))),
      get: (...params: Params) => arrays(() => stmt.get(...(params as never[]))),
    };
  }
}

type TxFn<A extends unknown[], R> = ((...args: A) => R) & {
  deferred: (...args: A) => R;
  immediate: (...args: A) => R;
  exclusive: (...args: A) => R;
};

export class Database {
  private db: DatabaseSync;
  private depth = 0;

  constructor(file: string) {
    // better-sqlite3 waits up to 5s for a lock by default; node:sqlite fails at once. Match it before anything else runs
    // (several build workers and server processes open the file together).
    this.db = new DatabaseSync(file, { timeout: 5000 });
  }

  prepare(sql: string) {
    return new Statement(this.db.prepare(sql));
  }

  exec(sql: string) {
    this.db.exec(sql);
  }

  pragma(source: string) {
    this.db.exec(`PRAGMA ${source}`);
  }

  close() {
    this.db.close();
  }

  /** Same contract as better-sqlite3: a function that runs `fn` in a transaction; nested calls use savepoints. */
  transaction<A extends unknown[], R>(fn: (...args: A) => R): TxFn<A, R> {
    const wrap =
      (mode: "DEFERRED" | "IMMEDIATE" | "EXCLUSIVE") =>
      (...args: A): R => {
        const nested = this.depth > 0;
        const sp = `tx_sp${this.depth}`;
        this.db.exec(nested ? `SAVEPOINT ${sp}` : `BEGIN ${mode}`);
        this.depth++;
        try {
          const result = fn(...args);
          this.db.exec(nested ? `RELEASE ${sp}` : "COMMIT");
          return result;
        } catch (err) {
          this.db.exec(nested ? `ROLLBACK TO ${sp}; RELEASE ${sp}` : "ROLLBACK");
          throw err;
        } finally {
          this.depth--;
        }
      };
    return Object.assign(wrap("DEFERRED"), { deferred: wrap("DEFERRED"), immediate: wrap("IMMEDIATE"), exclusive: wrap("EXCLUSIVE") });
  }

  /** This wrapper typed as a better-sqlite3 handle, for drizzle-orm/better-sqlite3 (which only uses the surface above). */
  get asBetterSqlite() {
    return this as unknown as BetterSqlite3.Database;
  }
}
