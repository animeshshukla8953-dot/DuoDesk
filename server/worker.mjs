import { handleDesk } from "./desk.ts";
import { dateKey, starter } from "../lib/study.ts";

const json = (value, status = 200, headers = {}) => Response.json(value, { status, headers });
const fail = (error, status = 400) => json({ error }, status);
const hex = (bytes) => Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (key) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key))));
const week = 7 * 86400;
const randomCode = () => hex(crypto.getRandomValues(new Uint8Array(8))).toUpperCase();

async function api(request, env) {
  const url = new URL(request.url),
    path = url.pathname,
    method = request.method;
  const db = env.DB;
  const sql = (stmt, ...args) => db.prepare(stmt).bind(...args);
  if (path === "/api/health" && method === "GET") {
    await db.prepare("SELECT id FROM students LIMIT 1").first();
    return json({ ok: true });
  }
  if (!["POST", "GET"].includes(method)) return fail("Unsupported method", 405);
  if (
    method === "POST" &&
    (request.headers.get("X-DuoDesk") !== "1" ||
      (request.headers.get("Origin") && request.headers.get("Origin") !== url.origin))
  )
    return fail("Open DuoDesk to do that.", 403);
  if (method === "POST") {
    const max = path === "/api/desk" ? 165000 : 2048;
    const length = request.headers.get("content-length");
    if (!length || Number(length) > max) return fail("Please send a smaller request.", 413);
  }
  const now = Date.now();
  const secure = url.protocol === "https:";
  const cookie = secure ? "__Host-duodesk" : "duodesk";
  const setCookie = (val, age) => ({
    "Set-Cookie":
      cookie +
      "=" +
      val +
      "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
      age +
      (secure ? "; Secure" : ""),
  });
  const raw = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((v) => v.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  const digest = raw && /^[a-f0-9]{64}$/.test(raw) ? await hash(raw) : null;
  const row =
    digest &&
    (await sql("SELECT seat FROM sessions WHERE token_hash=? AND expires>?", digest, now).first());
  const seat = row?.seat?.slice(5) ?? null;
  if (path === "/api/session" && method === "GET") return json({ seat });
  if (method === "POST" && path === "/api/logout") {
    if (digest) await sql("DELETE FROM sessions WHERE token_hash=?", digest).run();
    return json({ seat: null }, 200, setCookie("", 0));
  }
  if (method === "POST" && (path === "/api/create" || path === "/api/login")) {
    if (seat) return fail("This browser is already signed in. Reload this page.", 409);
    const create = path === "/api/create";
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    if (!(await env.ENTRY.limit({ key: ip + path })).success)
      return fail("Too many tries. Wait one minute and retry.", 429);
    const payload = await request.json().catch(() => null);
    let key, id;
    if (create) {
      const name = typeof payload?.name === "string" ? payload.name.trim() : "";
      if (!name || name.length > 24 || payload?.accept !== true)
        return fail("Enter a nickname and accept the study rules.");
      key = token();
      id = "user:" + crypto.randomUUID();
      const result = await sql(
        `INSERT INTO students (id,login_hash,invite,data,created)
        SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM students) < ?`,
        id,
        await hash(key),
        randomCode(),
        JSON.stringify(starter(name, dateKey(now))),
        now,
        Number(env.MAX_STUDENTS || 300),
      ).run();
      if (!result.meta.changes)
        return fail("The current batch is full. Existing students can still sign in.", 409);
    } else {
      key = typeof payload?.key === "string" ? payload.key.trim() : "";
      if (!/^[0-9a-f]{64}$/.test(key)) return fail("Check your private login key.", 401);
      id = (await sql("SELECT id FROM students WHERE login_hash=?", await hash(key)).first())?.id;
      if (!id) return fail("Check your private login key.", 401);
    }
    const rawToken = token();
    await db.batch([
      sql("DELETE FROM sessions WHERE expires<=?", now),
      sql(
        "DELETE FROM sessions WHERE seat=? AND token_hash IN (SELECT token_hash FROM sessions WHERE seat=? ORDER BY expires DESC LIMIT -1 OFFSET 4)",
        id,
        id,
      ),
      sql(
        "INSERT INTO sessions(token_hash,seat,expires) VALUES(?,?,?)",
        await hash(rawToken),
        id,
        now + week * 1000,
      ),
    ]);
    return json({ seat: id.slice(5), ...(create ? { key } : {}) }, 200, setCookie(rawToken, week));
  }
  if (!seat) return fail("Sign in again.", 401);
  const isPhoto = path === "/api/desk" && method === "GET" && url.searchParams.get("photo");
  if (!isPhoto && request.headers.get("X-Seat") !== seat)
    return fail("Session changed. Please reload.", 409);
  if (method === "POST" && !(await env.WRITES.limit({ key: seat })).success)
    return fail("Slow down for a moment and try again.", 429);
  if (path === "/api/delete" && method === "POST") {
    const { key } = (await request.json().catch(() => ({}))) || {};
    if (typeof key !== "string") return fail("Enter your login key.");
    const login = await hash(key.trim());
    const result = await db.batch([
      sql(
        "UPDATE students SET data=json_remove(data,'$.lab'),version=version+1,buddy=NULL,pair=NULL,invite=? WHERE buddy=? AND EXISTS(SELECT 1 FROM students WHERE id=? AND login_hash=?)",
        randomCode(),
        row.seat,
        row.seat,
        login,
      ),
      sql("DELETE FROM students WHERE id=? AND login_hash=?", row.seat, login),
    ]);
    if (!result[1].meta.changes) return fail("The key does not match this account.");
    return json({ seat: null }, 200, setCookie("", 0));
  }
  if (path === "/api/desk") return handleDesk(request, db, seat);
  return fail("Not found.", 404);
}
export default {
  async fetch(request, env) {
    let response;
    try {
      response = await api(request, env);
    } catch {
      response = fail("Could not load the desk. Please retry.", 500);
    }
    const output = new Response(response.body, response);
    output.headers.set("Cache-Control", "private, no-store");
    output.headers.set("X-Content-Type-Options", "nosniff");
    output.headers.set("Cross-Origin-Resource-Policy", "same-origin");
    output.headers.set("Referrer-Policy", "no-referrer");
    return output;
  },
};
