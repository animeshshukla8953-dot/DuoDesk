import { fresh } from "../lib/campus.ts";
import { applyLab, battleView, role } from "./campus.ts";
type DB = {
  prepare: (s: string) => {
    bind: (...args: unknown[]) => {
      first<T>(): Promise<T | null>;
      all<T>(): Promise<{ results: T[] }>;
      run(): Promise<{ meta: { changes: number } }>;
    };
  };
};
import { changeStudent, clean, dateKey, finishClock, streak, StudyError } from "../lib/study.ts";
import type { Student, Action, View } from "../lib/study.ts";

type Row = {
  pair: string | null;
  id: string;
  buddy: string | null;
  invite: string;
  data: string;
  version: number;
};
type RecordPost = {
  id: string;
  author: string;
  pair: string | null;
  caption: string;
  at: number;
  liked_by: string | null;
};
const code = () => crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase();
const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
function verify(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new StudyError(msg);
}

export async function handleDesk(req: Request, db: DB, seat: string | null) {
  try {
    const url = new URL(req.url),
      now = Date.now(),
      today = dateKey(now);
    if (!seat) return json({ error: "Sign in to access your desk." }, 401);
    const account = "user:" + seat;
    const q = (sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args);
    const read = (id: string) =>
      q("SELECT id,buddy,pair,data,invite,version FROM students WHERE id=?", id).first<Row>();
    const owner = await read(account);
    if (!owner) return json({ error: "Please sign in again." }, 401);
    verify(url.searchParams.get("as") !== "buddy", "Use your own account.");
    const initial = owner;
    let me = owner;
    const id = me.id;
    const photo = url.searchParams.get("photo");
    if (req.method === "GET" && photo) {
      const post = await q(
        "SELECT photo FROM posts WHERE id=? AND (author=? OR (author=(SELECT buddy FROM students WHERE id=?) AND pair=(SELECT pair FROM students WHERE id=?)))",
        photo,
        id,
        id,
        id,
      ).first<{ photo: ArrayBuffer }>();
      if (!post) return new Response(null, { status: 404 });
      return new Response(new Uint8Array(post.photo), {
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    // Retry only a failed compare-and-swap. Sessions settle on the day the clock expired.
    async function update(row: Row, action?: Action) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const s: Student = JSON.parse(row.data);
        let changed = finishClock(s, now);
        if (row.pair && !s.lab) {
          s.lab = fresh(today);
          changed = true;
        }
        const who = action && role(action.action);
        const otherId = initial.buddy;
        let photoCheck: string | null = null;
        if (action && who) {
          verify(
            otherId && initial.pair && initial.pair === action.pair && row.pair === initial.pair,
            "Pairing changed. Refresh your desk.",
          );
          if (
            action.action === "submitProof" ||
            (action.action === "reviewProof" && action.pass === true)
          )
            photoCheck = clean(action.photo, 60);
          applyLab(s, action, now, id < otherId);
        } else if (action) changeStudent(s, action, now);
        if (!action && !changed) return row;
        const data = JSON.stringify(s);
        verify(
          new TextEncoder().encode(data).length < 500000,
          "Desk history is full. Contact the operator.",
        );
        const r = await q(
          `UPDATE students SET data=?,version=version+1 WHERE id=? AND version=? AND pair IS ?
          AND (? IS NULL OR EXISTS(SELECT 1 FROM posts WHERE id=? AND author=? AND pair=?))`,
          data,
          row.id,
          row.version,
          row.pair,
          photoCheck,
          photoCheck,
          row.id,
          row.pair,
        ).run();
        if (r.meta.changes === 1) return { ...row, data, version: row.version + 1 };
        const next = await read(row.id);
        verify(next && next.pair === row.pair, "Buddy changed. Reload your desk.");
        if (photoCheck && next.version === row.version)
          throw new StudyError("Use a photo you shared during this pairing.");
        row = next;
      }
      throw new StudyError("Your desk just changed. Try again.");
    }
    if (req.method === "POST") {
      const type = req.headers.get("content-type") || "";
      verify(req.headers.get("X-DuoDesk") === "1", "Open your desk to do that.");
      verify(
        Number(req.headers.get("content-length") || 0) < 165001,
        "Please use a smaller photo.",
      );
      if (type.startsWith("multipart/form-data")) {
        const form = await req.formData().catch(() => {
            throw new StudyError("Invalid photo upload.");
          }),
          file = form.get("image"),
          caption = clean(form.get("caption") || "", 200, true);
        verify(
          file instanceof File &&
            file.type === "image/jpeg" &&
            file.size <= 150000 &&
            file.size > 3,
          "Please select a photo under 150 KB after compression.",
        );
        verify(
          (form.get("pair") || null) === me.pair,
          "Buddy changed. Reload before sharing a photo.",
        );
        const bytes = await file.arrayBuffer();
        const header = new Uint8Array(bytes, 0, 3);
        verify(header[0] === 255 && header[1] === 216 && header[2] === 255, "Try another photo.");
        const postID = crypto.randomUUID();
        const insert = await q(
          `INSERT INTO posts (id,author,pair,caption,at,photo)
          SELECT ?,id,pair,?,?,? FROM students WHERE id=? AND pair IS ?
          AND (SELECT COUNT(*) FROM posts WHERE author=?) < 5`,
          postID,
          caption,
          now,
          bytes,
          id,
          me.pair,
          id,
        ).run();
        verify(
          insert.meta.changes === 1,
          "Your wall holds five photos. Delete an old one first or refresh your desk.",
        );
      } else {
        verify(type.startsWith("application/json"), "Unsupported request.");
        const a = (await req.json().catch(() => null)) as Action;
        verify(a && typeof a.action === "string", "Invalid request.");
        switch (a.action) {
          case "deletePost": {
            const photoId = clean(a.id, 60);
            await q("DELETE FROM posts WHERE id=? AND author=?", photoId, id).run();

            break;
          }
          case "heart": {
            const r = await q(
              "UPDATE posts SET liked_by=? WHERE id=? AND author=? AND author=(SELECT buddy FROM students WHERE id=?) AND pair=(SELECT pair FROM students WHERE id=?)",
              a.liked ? id : null,
              clean(a.id, 60),
              me.buddy,
              id,
              id,
            ).run();
            verify(r.meta.changes, "This post is no longer available.");
            break;
          }
          case "regenerate": {
            verify(!me.buddy, "You already have a buddy.");
            await q("UPDATE students SET invite=? WHERE id=? AND buddy IS NULL", code(), id).run();
            break;
          }
          case "join": {
            verify(!me.buddy, "You already have a buddy.");
            const invite = clean(a.invite, 40).replace(/[-\s]/g, "").toUpperCase();
            const other = await q(
              "SELECT id FROM students WHERE invite=? AND buddy IS NULL",
              invite,
            ).first<{ id: string }>();
            verify(
              other && other.id !== id,
              "Check your code. It must be another student's unused invite.",
            );
            const link = crypto.randomUUID();
            const result = await q(
              `UPDATE students SET data=json_set(data,'$.lab',json(?)),version=version+1,buddy=CASE id WHEN ? THEN ? ELSE ? END, pair=?,
              invite=CASE id WHEN ? THEN ? ELSE ? END WHERE id IN (?,?)
              AND 2=(SELECT COUNT(*) FROM students WHERE buddy IS NULL AND ((id=? AND invite=?) OR (id=? AND invite=?)))
              AND NOT EXISTS(SELECT 1 FROM blocks WHERE (actor=? AND target=?) OR (actor=? AND target=?))`,
              JSON.stringify(fresh(today)),
              id,
              other.id,
              id,
              link,
              id,
              code(),
              code(),
              id,
              other.id,
              id,
              me.invite,
              other.id,
              invite,
              id,
              other.id,
              other.id,
              id,
            ).run();
            verify(result.meta.changes === 2, "This pair is unavailable. Check the invite.");
            break;
          }
          case "block":
          case "report":
          case "unpair": {
            verify(me.buddy && me.pair, "No buddy connected.");
            verify(a.pair === me.pair, "Pairing changed. Refresh and try again.");
            if (a.action !== "unpair") {
              await q(
                `INSERT OR REPLACE INTO blocks(actor,target,reported,created) SELECT id,buddy,?,? FROM students WHERE id=? AND buddy=? AND pair=?`,
                Number(a.action === "report"),
                now,
                id,
                me.buddy,
                me.pair,
              ).run();
            }
            await q(
              `UPDATE students SET data=json_remove(data,'$.lab'),version=version+1,buddy=NULL,pair=NULL,invite=CASE id WHEN ? THEN ? ELSE ? END WHERE pair=? AND id IN (?,?)`,
              id,
              code(),
              code(),
              me.pair,
              id,
              me.buddy,
            ).run();
            break;
          }
          default: {
            const who = role(a.action);
            if (who) {
              verify(me.buddy && me.pair && a.pair === me.pair, "You need a connected buddy.");
              const useBuddy = who === "buddy" || (who === "first" && me.buddy < id);
              const row = useBuddy ? await read(me.buddy) : me;
              verify(row && row.pair === me.pair, "Refresh your pairing.");
              await update(row, a);
            } else await update(me, a);
          }
        }
      }
      me = (await read(id))!;
    }
    me = await update(me);
    let other = me.buddy ? await read(me.buddy) : null;
    if (other?.buddy !== id || !me.pair || other?.pair !== me.pair) other = null;
    if (other) other = await update(other);
    const limit = Math.max(
      12,
      Math.min(500, Math.floor(Number(url.searchParams.get("count")) || 12)),
    );
    const rows = await q(
      "SELECT id,author,pair,caption,at,liked_by FROM posts WHERE (author=? OR (author=? AND pair=?)) ORDER BY at DESC, rowid DESC LIMIT ?",
      id,
      other?.id || null,
      me.pair,
      limit + 1,
    ).all<RecordPost>();
    const self: Student = JSON.parse(me.data);
    if (self.capsule && streak(self, today).best < 100) delete self.capsule.body;
    const peer: Student | null = other ? JSON.parse(other.data) : null;
    let battles: View["battles"] = [];
    if (peer && other) {
      self.lab ??= fresh(today);
      peer.lab ??= fresh(today);
      battles = battleView(id < other.id ? self.lab : peer.lab, self, peer, id < other.id, today);
      self.lab.battles = [];
      peer.lab.battles = [];
      delete peer.capsule;
      delete peer.prefs;
      delete peer.recall;
      peer.wish = "";
      peer.bookmark = "";
      for (const [d, day] of Object.entries(peer.days))
        if (d !== today)
          day.tasks = day.tasks
            .filter((t) => t.done)
            .map((tallyTask, i) => ({
              id: String(i),
              title: "",
              subject: "",
              done: true,
              questions: tallyTask.questions,
            }));
    }
    const view: View = {
      today,
      now,
      me: self,
      battles,
      buddy: peer,
      pair: me.pair,
      shared: false,
      guest: false,
      invite: other ? "" : me.invite,
      more: rows.results.length > limit && limit < 500,
      posts: rows.results.slice(0, limit).map((p) => ({
        id: p.id,
        caption: p.caption,
        at: p.at,
        mine: p.author === id,
        shared: !!me.pair && p.pair === me.pair,
        liked: p.liked_by === (p.author === id ? other?.id : id),
      })),
    };
    return json(view);
  } catch (e) {
    if (e instanceof StudyError) return json({ error: e.message }, 400);
    console.error("Desk operation failed", e instanceof Error ? e.message : "Unknown failure");
    return json({ error: "Couldn’t sync your desk. Please try again." }, 500);
  }
}
