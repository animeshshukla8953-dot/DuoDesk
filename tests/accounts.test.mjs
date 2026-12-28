import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import worker from "../server/worker.mjs";

function cluster() {
  const { db, env } = fixture();
  async function req(path, student = {}, body) {
    const headers = {
      "X-DuoDesk": "1",
      "X-Seat": student.seat || "",
      Cookie: student.cookie || "",
    };
    const init = { headers };
    if (body) {
      init.method = "POST";
      if (body instanceof FormData) {
        init.body = body;
        headers["Content-Length"] = "1200";
      } else {
        init.body = JSON.stringify(body);
        headers["Content-Length"] = String(init.body.length);
        headers["Content-Type"] = "application/json";
      }
    }
    return worker.fetch(new Request("https://desk.invalid/api/" + path, init), env);
  }
  async function account(name, key) {
    const r = key
      ? await req("login", {}, { key })
      : await req("create", {}, { name, accept: true });
    assert.equal(r.status, 200);
    assert.match(r.headers.get("set-cookie"), /HttpOnly.+Secure/);
    return { ...(await r.json()), cookie: r.headers.get("set-cookie").split(";")[0] };
  }
  async function desk(a, action) {
    const r = await req("desk", a, action);
    const data = await r.json();
    assert.equal(r.status, 200, data.error);
    return data;
  }
  async function pair(a, b) {
    const { invite } = await desk(a);
    return desk(b, { action: "join", invite });
  }
  function photo(pair) {
    const fd = new FormData();
    fd.set(
      "image",
      new File([new Uint8Array([255, 216, 255, 217])], "test.jpg", { type: "image/jpeg" }),
    );
    fd.set("pair", pair || "");
    return fd;
  }
  return { env, db, req, account, desk, pair, photo };
}

test("separate student accounts, quota, logout, re-entry and session mismatch", async () => {
  const { db, env, req, account } = cluster();
  env.MAX_STUDENTS = "2";
  const a = await account("Ada"),
    b = await account("Dev");
  assert.notEqual(a.key, b.key);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM students WHERE login_hash=?").get(a.key).n, 0);
  assert.equal((await req("create", {}, { name: "Sam", accept: true })).status, 409);
  assert.equal((await req("desk", { cookie: a.cookie, seat: b.seat })).status, 409);
  assert.equal((await req("logout", a, {})).status, 200);
  assert.equal((await req("desk", a)).status, 401);
  assert.equal((await account(null, a.key)).seat, a.seat);
});
test("two concurrent pairs cannot see each other's wall and old images never transfer", async () => {
  const { req, account, desk, pair, photo } = cluster();
  const [a, b, c, d] = await Promise.all(["a", "b", "c", "d"].map((n) => account(n)));
  const solo = (await desk(a, photo())).posts[0];
  const ab = await pair(a, b),
    cd = await pair(c, d);
  assert.equal(ab.posts.length, 0);
  const post = (await desk(b, photo(ab.pair))).posts[0];
  const img = "desk?photo=" + post.id;
  assert.equal((await req(img, c)).status, 404);
  assert.equal((await req(img, a)).status, 200);
  assert.equal((await req("desk?photo=" + solo.id, b)).status, 404);
  assert.equal((await desk(d)).posts.length, 0);
  await desk(a, { action: "unpair", pair: ab.pair });
  await desk(c, { action: "unpair", pair: cd.pair });
  await pair(b, d);
  assert.equal((await req(img, d)).status, 404);
  assert.equal((await req(img, a)).status, 404);
  assert.equal((await req("desk", b, photo(ab.pair))).status, 400);
});
test("five-photo quota and deleting an old photo", async () => {
  const { account, req, photo, desk } = cluster();
  const a = await account("Test");
  for (let i = 0; i < 5; i++) await desk(a, photo());
  assert.equal((await req("desk", a, photo())).status, 400);
  const first = (await desk(a)).posts[0];
  await desk(a, { action: "deletePost", id: first.id });
  assert.equal((await desk(a, photo())).posts.length, 5);
});
test("blocking reports the account and prevents a new pairing", async () => {
  const { db, req, account, pair, desk } = cluster();
  const a = await account("A"),
    b = await account("B");
  const duo = await pair(a, b);
  const v = await desk(b, { action: "report", pair: duo.pair });
  assert.equal(v.buddy, null);
  assert.equal(db.prepare("SELECT reported FROM blocks").get().reported, 1);
  assert.equal((await req("desk", a, { action: "join", invite: v.invite })).status, 400);
});
test("account deletion needs the owner's key and removes sessions and photos, leaving buddy data", async () => {
  const { db, req, account, pair, desk, photo } = cluster();
  const a = await account("A"),
    b = await account("B");
  const duo = await pair(a, b);
  await desk(a, photo(duo.pair));
  assert.equal((await req("delete", a, { key: b.key })).status, 400);
  assert.equal((await req("delete", a, { key: a.key })).status, 200);
  assert.equal((await req("desk", a)).status, 401);
  assert.equal((await req("login", {}, { key: a.key })).status, 401);
  assert.equal((await desk(b)).buddy, null);
  assert.equal((await desk(b)).me.name, "B");
  assert.equal(db.prepare("SELECT count(*) n FROM posts").get().n, 0);
});
test("registration requires agreement and respects entry limits", async () => {
  const { env, req } = cluster();
  assert.equal((await req("create", {}, { name: "D" })).status, 400);
  env.ENTRY.limit = () => ({ success: false });
  assert.equal((await req("create", {}, { name: "D", accept: true })).status, 429);
});

test("buddy proof needs a current photo. Retry, withdraw, locks and concurrent approval", async () => {
  const { desk, account, pair, photo, req } = cluster();
  const a = await account("A"),
    b = await account("B"),
    c = await account("C");
  const old = (await desk(a, photo())).posts[0];
  const link = await pair(a, b),
    day = link.today;
  const act = (action, fields = {}) => ({ action, pair: link.pair, ...fields });
  const denied = async (user, body) => assert.equal((await req("desk", user, body)).status, 400);
  const toggle = act("toggle", { day, id: "start-0", done: true });
  await desk(a, toggle);
  const foreign = (await desk(b, photo(link.pair))).posts.find((p) => p.mine);
  const pic = (await desk(a, photo(link.pair))).posts[0];
  assert.equal(pic.shared, true);
  const submit = act("submitProof", { task: "start-0", photo: pic.id });
  await denied(a, { ...submit, photo: old.id });
  await denied(a, { ...submit, photo: foreign.id });
  const first = (await desk(a, submit)).me.lab.proofs[0];
  const review = act("reviewProof", { id: first.id, photo: pic.id, pass: true });
  await denied(a, review);
  await denied(c, review);
  await denied(a, { ...toggle, done: false });
  await desk(b, { ...review, pass: false, note: "Please retry" });
  const second = (await desk(a, submit)).me.lab.proofs[0];
  await desk(a, act("withdrawProof", { id: second.id }));
  const third = (await desk(a, submit)).me.lab.proofs[0];
  const approve = { ...review, id: third.id };
  const results = await Promise.all([req("desk", b, approve), req("desk", b, approve)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  assert.deepEqual((await desk(a)).me.days[day].verified, ["start-0"]);
  await denied(a, act("remove", { id: "start-0", day }));
  await desk(a, act("unpair"));
  const fresh = await pair(a, c);
  assert.equal(fresh.buddy.lab.proofs.length, 0);
  assert.equal(fresh.posts.length, 0);
  await denied(b, approve);
});
test("deleted proof cannot be approved, and a missing photo does not leave the task locked forever", async () => {
  const { desk, account, pair, photo, req } = cluster();
  const a = await account("A"),
    b = await account("B");
  const v = await pair(a, b),
    day = v.today,
    p = v.pair;
  const pic = (await desk(a, photo(p))).posts[0];
  await desk(a, { action: "toggle", day, id: "start-0", done: true });
  const proof = (await desk(a, { action: "submitProof", pair: p, photo: pic.id, task: "start-0" }))
    .me.lab.proofs[0];
  await desk(a, { action: "deletePost", id: pic.id });
  assert.equal(
    (
      await req("desk", b, {
        action: "reviewProof",
        id: proof.id,
        pair: p,
        pass: true,
        photo: pic.id,
      })
    ).status,
    400,
  );
  await desk(a, { action: "withdrawProof", id: proof.id, pair: p });
  await desk(a, { action: "toggle", day, id: "start-0", done: false });
});
test("only the examiner can mark, missed answers stay in the learner's private deck", async () => {
  const { desk, account, pair, req } = cluster();
  const a = await account("Q"),
    b = await account("R"),
    c = await account("S");
  const link = await pair(a, b);
  const act = (action, extra = {}) => ({ action, pair: link.pair, ...extra });
  const denied = async (user, body) => assert.equal((await req("desk", user, body)).status, 400);
  const start = act("requestViva", { topic: "Sorting" });
  const id = (await desk(a, start)).me.lab.vivas[0].id;
  const ask = act("askViva", { id, questions: ["Time?", "Space?", "Stable?"] });
  await denied(a, ask);
  await denied(b, { ...ask, questions: ["A", "a", "B"] });
  await desk(b, ask);
  await desk(a, act("answerViva", { id, answers: ["O(n)", "Unsure", "Yes"] }));
  const grade = act("gradeViva", {
    id,
    marks: [true, false, true],
    feedback: "Revise space complexity",
  });
  await denied(a, grade);
  await denied(c, grade);
  await denied(b, { ...grade, marks: [1, 0, 1] });
  const result = await desk(b, grade);
  assert.equal(result.buddy.recall, undefined);
  assert.equal(result.buddy.days[link.today].viva, 2);
  await denied(b, grade);
  await denied(a, start);
  assert.equal((await desk(a)).me.recall[0].question, "Space?");
  await desk(a, act("prefs", { prize: "ticket", hour: "18:00", weekly: 300 }));
  assert.equal((await desk(b)).buddy.prefs, undefined);
  await desk(b, act("unpair"));
  const next = await pair(a, c);
  assert.deepEqual(next.buddy.lab.vivas, []);
  assert.equal(next.buddy.recall, undefined);
  assert.equal((await desk(a)).me.recall.length, 1);
});
test("a challenge needs another student's acceptance. Multiple pairs stay isolated", async () => {
  const { desk, account, pair, req } = cluster();
  const a = await account("A"),
    b = await account("B"),
    c = await account("C"),
    d = await account("D");
  const link = await pair(a, b);
  await pair(c, d);
  const act = (action, extra = {}) => ({ action, pair: link.pair, ...extra });
  const offer = act("offerBattle", {
    title: "DSA",
    metric: "questions",
    subject: "DSA",
    target: 60,
    length: 30,
  });
  const first = (await desk(a, offer)).battles[0];
  assert.equal(first.mine, true);
  const accept = act("respondBattle", { id: first.id, accept: true });
  assert.equal((await req("desk", a, accept)).status, 400);
  assert.equal((await req("desk", c, accept)).status, 400);
  await desk(b, { ...accept, accept: false });
  assert.equal((await desk(a)).battles.length, 0);
  const second = (await desk(b, offer)).battles[0];
  await desk(a, { ...accept, id: second.id });
  const edit = act("edit", {
    id: "start-0",
    title: "Tree",
    subject: "DSA",
    day: link.today,
    questions: 3,
  });
  await desk(a, edit);
  assert.equal((await req("desk", a, { ...edit, questions: 101 })).status, 400);
  await desk(a, act("toggle", { day: link.today, id: "start-0", done: true }));
  assert.equal((await desk(b)).battles[0].theirScore, 3);
  assert.equal((await desk(c)).battles.length, 0);
  const cheer = act("cheer", { phrase: "Nice work today!" });
  await desk(a, cheer);
  assert.equal((await req("desk", a, cheer)).status, 400);
  await desk(a, act("unpair"));
  const newPair = await pair(b, a);
  assert.deepEqual(newPair.battles, []);
  assert.equal(newPair.me.lab.cheer, undefined);
});

test("the day-100 letter stays sealed in API responses, opens for its author, and can be deleted", async () => {
  const { db, desk, account, pair, req } = cluster();
  const a = await account("A"),
    b = await account("B");
  const { today } = await pair(a, b);
  const letter = { action: "sealLetter", body: "You did it!" };
  const sealed = await desk(a, letter);
  assert.deepEqual(sealed.me.capsule, { day: today });
  assert.equal((await desk(b)).buddy.capsule, undefined);
  assert.equal((await req("desk", a, letter)).status, 400);
  const id = "user:" + a.seat;
  const s = JSON.parse(db.prepare("SELECT data FROM students WHERE id=?").get(id).data);
  for (let i = 1; i <= 100; i++)
    s.days[new Date(Date.parse(today) - 86400000 * i).toISOString().slice(0, 10)] = {
      minutes: 25,
      tasks: [],
    };
  db.prepare("UPDATE students SET data=?,version=version+1 WHERE id=?").run(JSON.stringify(s), id);
  assert.equal((await desk(a)).me.capsule.body, letter.body);
  assert.equal((await desk(b)).buddy.capsule, undefined);
  assert.equal((await desk(a, { action: "removeLetter", day: today })).me.capsule, undefined);
});
