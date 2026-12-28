import assert from "node:assert/strict";
import { test } from "node:test";
import { fixture } from "./fixture.mjs";
import { handleDesk } from "../server/desk.ts";
const { db, DB, ensure } = fixture();
const numPosts = () => db.prepare("SELECT COUNT(*) AS n FROM posts").get().n;

async function request(name, action, query = "") {
  ensure(name);
  const run = (req) => handleDesk(req, DB, name);
  const url = "https://test.invalid/api/desk?" + query;
  if (!action) return run(new Request(url));
  const isFile = action instanceof FormData;
  return run(
    new Request(url, {
      method: "POST",
      headers: isFile
        ? { "X-DuoDesk": "1" }
        : { "X-DuoDesk": "1", "Content-Type": "application/json" },
      body: isFile ? action : JSON.stringify(action),
    }),
  );
}
async function view(name, action, query) {
  const r = await request(name, action, query);
  const value = await r.json();
  assert.equal(r.status, 200, value.error);
  return value;
}
test("pair two signed-in students, limit photo access, disconnect", async () => {
  assert.equal((await request(null)).status, 401);
  const first = await view("1");
  const { invite } = await view("1", { action: "regenerate" });
  assert.equal((await request("2", { action: "join", invite: first.invite })).status, 400);
  assert.equal((await request("1", { action: "join", invite })).status, 400);
  await view("1", { action: "wish", wish: "A private goal" });
  await view("1", {
    action: "toggle",
    day: first.today,
    id: first.me.days[first.today].tasks[0].id,
    done: true,
  });
  const peer = await view("2", { action: "join", invite });
  assert.equal(peer.buddy.name, "Student 1");
  assert.equal(peer.buddy.wish, "");
  assert.equal(peer.buddy.days[first.today].tasks[0].done, true);
  assert.equal(peer.me.days[first.today].tasks[0].done, false);
  assert.equal((await view("1")).buddy.name, "Student 2");
  assert.equal((await request("C", { action: "join", invite })).status, 400);
  assert.equal((await request("1", null, "as=buddy")).status, 400);
  const file = new FormData();
  file.set("pair", peer.pair);
  file.append(
    "image",
    new File([new Uint8Array([255, 216, 255, 217])], "test.jpg", { type: "image/jpeg" }),
  );
  const post = (await view("2", file)).posts[0];
  const query = "photo=" + post.id;
  assert.equal((await request("C", null, query)).status, 404);
  assert.equal((await request("1", null, query)).status, 200);
  await view("1", { action: "heart", id: post.id, liked: true });
  assert.equal((await view("2")).posts[0].liked, true);
  await view("1", { action: "deletePost", id: post.id });
  assert.equal(numPosts(), 1);
  await view("1", { action: "unpair", pair: peer.pair });
  assert.equal((await request("1", null, query)).status, 404);
  assert.equal((await view("2")).buddy, null);
  await view("2", { action: "deletePost", id: post.id });
  assert.equal(numPosts(), 0);
});
test("public accounts cannot create or switch into local profiles", async () => {
  assert.equal((await request("Z", { action: "local", name: "Buddy" })).status, 400);
  assert.equal((await request("Z", null, "as=buddy")).status, 400);
});

test("queued checks save all four tasks, credit 40 XP once, and sync to buddy", async () => {
  const { WriteQueue } = await import("../lib/queue.ts");
  const { dayReport } = await import("../lib/study.ts");
  const first = await view("First");
  await view("Second", { action: "join", invite: first.invite });
  const day = first.today;
  const writes = new WriteQueue();
  const list = first.me.days[day].tasks;
  const tick = (task, done) =>
    writes.enqueue(() => view("First", { action: "toggle", id: task.id, done, day }));
  const all = list.map((t) => tick(t, true));
  assert.equal(writes.busy, true);
  await Promise.all(all);
  assert.equal(writes.busy, false);
  assert.equal(dayReport((await view("First")).me.days[day]).xp, 40);
  const buddy = await view("Second");
  assert.equal(dayReport(buddy.buddy.days[day]).done, 4);
  assert.equal(dayReport(buddy.me.days[day]).done, 0);
  await Promise.all([tick(list[0], false), tick(list[0], true), tick(list[1], false)]);
  assert.equal(dayReport((await view("First")).me.days[day]).xp, 30);
});

test("an unsuccessful write does not block later changes", async () => {
  const { WriteQueue } = await import("../lib/queue.ts");
  const writes = new WriteQueue(),
    ordered = [];
  const first = writes.enqueue(async () => {
    ordered.push(1);
    throw new Error("connection interrupted");
  });
  const second = writes.enqueue(async () => {
    ordered.push(2);
    return "saved";
  });
  await assert.rejects(first, /connection interrupted/);
  assert.equal(await second, "saved");
  assert.deepEqual(ordered, [1, 2]);
  assert.equal(writes.busy, false);
});

test("edit a task, remove it and verify today's marks", async () => {
  const { dayReport } = await import("../lib/study.ts");
  const { today: day } = await view("Calendar");
  const added = await view("Calendar", {
    action: "add",
    title: "Study circuits",
    subject: "DE",
    day,
  });
  const task = added.me.days[day].tasks.at(-1);
  const id = task.id;
  await view("Calendar", { action: "toggle", day, id, done: true });
  const updated = await view("Calendar", {
    action: "edit",
    day,
    id,
    title: "Revise JK flip-flop",
    subject: "DE",
  });
  assert.equal(updated.me.days[day].tasks.at(-1).title, "Revise JK flip-flop");
  assert.equal(dayReport(updated.me.days[day]).xp, 10);
  await view("Calendar", { action: "remove", day, id });
  const last = await view("Calendar");
  assert.equal(last.me.days[day].tasks.length, 4);
  assert.equal(dayReport(last.me.days[day]).xp, 0);
});

test("bad uploads are rejected without leaving posts or storage behind", async () => {
  const size = numPosts();
  const file = new FormData();
  file.set("image", new File(["ordinary text"], "test.jpg", { type: "image/jpeg" }));
  assert.equal((await request("Images", file)).status, 400);
  assert.equal((await view("Images")).posts.length, 0);
  assert.equal(numPosts(), size);
});

test("stored timer updates only after completion and records no credit for breaks or resets", async () => {
  const { mock } = await import("node:test");
  const now = Date.parse("2026-11-15T07:00:00Z");
  const time = mock.method(Date, "now", () => now);
  try {
    const { today } = await view("Focus", { action: "times", durations: [10, 2, 5] });
    await view("Focus", { action: "start", kind: 0 });
    time.mock.mockImplementation(() => now + 300000);
    await view("Focus", { action: "reset" });
    await view("Focus", { action: "start", kind: 1 });
    time.mock.mockImplementation(() => now + 420000);
    const afterBreak = await view("Focus");
    assert.equal(afterBreak.me.days[today].minutes, 0);
    assert.equal(afterBreak.me.clock, null);
    await view("Focus", { action: "start", kind: 0 });
    time.mock.mockImplementation(() => now + 1020000);
    const snapshots = await Promise.all([view("Focus"), view("Focus"), view("Focus")]);
    for (const item of snapshots) assert.equal(item.me.days[today].minutes, 10);
    assert.equal((await view("Focus")).me.days[today].minutes, 10);
  } finally {
    time.mock.restore();
  }
});

test("a personal bookmark survives reload but stays off a buddy's desk", async () => {
  const first = await view("Reader", { action: "bookmark", text: "Page 17" });
  const second = await view("Mate", { action: "join", invite: first.invite });
  assert.equal((await view("Reader")).me.bookmark, "Page 17");
  assert.equal(second.buddy.bookmark, "");
  await view("Reader", { action: "bookmark", text: "" });
  assert.equal((await view("Reader")).me.bookmark, "");
});
