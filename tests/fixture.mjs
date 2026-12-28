import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { dateKey, starter } from "../lib/study.ts";

export function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../server/schema.sql", import.meta.url), "utf8"));
  function prepare(sql) {
    const stmt = db.prepare(sql);
    return {
      bind(...args) {
        args = args.map((a) => (a instanceof ArrayBuffer ? new Uint8Array(a) : a));
        return {
          first: () => stmt.get(...args) ?? null,
          all: () => ({ results: stmt.all(...args) }),
          run: () => ({ meta: stmt.run(...args) }),
        };
      },
    };
  }
  const DB = {
    prepare,
    batch(queries) {
      db.exec("BEGIN");
      try {
        const out = queries.map((q) => q.run());
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  function ensure(name) {
    if (!name) return;
    db.prepare(
      "INSERT OR IGNORE INTO students (id,login_hash,invite,data,created) VALUES(?,?,?,?,?)",
    ).run(
      "user:" + name,
      crypto.randomUUID(),
      crypto.randomUUID().slice(0, 8).toUpperCase(),
      JSON.stringify(starter("Student " + name, dateKey(Date.now()))),
      Date.now(),
    );
  }
  const allow = { limit: () => ({ success: true }) };
  return { db, DB, ensure, env: { DB, ENTRY: allow, WRITES: allow, MAX_STUDENTS: "300" } };
}
