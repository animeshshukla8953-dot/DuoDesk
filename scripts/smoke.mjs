// Integration checks only against Wrangler's local database.
import assert from "node:assert/strict";
const root = "http://127.0.0.1:8787";
const accounts = [];
async function call(path, person, action, expect = 200) {
  const isFile = action instanceof FormData;
  const r = await fetch(root + "/api/" + path, {
    method: action ? "POST" : "GET",
    headers: {
      "X-DuoDesk": "1",
      Origin: root,
      ...(person ? { "X-Seat": person.seat, Cookie: person.cookie } : {}),
      ...(isFile ? {} : { "Content-Type": "application/json" }),
    },
    body: isFile ? action : JSON.stringify(action),
  });
  if (r.status !== expect)
    throw Error(
      path.split("?")[0] +
        " expected " +
        expect +
        ", received " +
        r.status +
        " " +
        (await r.text()).slice(0, 100),
    );
  if (path.includes("photo=")) return await r.arrayBuffer();
  const result = await r.json();
  if (r.headers.has("set-cookie")) result.cookie = r.headers.get("set-cookie").split(";")[0];
  return result;
}
try {
  assert.equal((await call("health")).ok, true);
  for (const path of ["/", "/app.js", "/app.css", "/evening.png"])
    assert.equal((await fetch(root + path, { method: "HEAD" })).status, 200);
  for (const name of ["One", "Two", "Three", "Four"])
    accounts.push(await call("create", null, { name, accept: true }));
  const [a, b, c, d] = accounts;
  const pair = async (x, y) =>
    call("desk", y, { action: "join", invite: (await call("desk", x)).invite });
  const ab = await pair(a, b);
  const cd = await pair(c, d);
  assert.equal(ab.buddy.name, "One");
  assert.equal(cd.buddy.name, "Three");
  await call("desk", a, { action: "bookmark", text: "private" });
  await call("desk", a, { action: "toggle", id: "start-0", day: ab.today, done: true });
  const peer = (await call("desk", b)).buddy;
  assert.equal(peer.bookmark, "");
  assert.equal(peer.days[ab.today].tasks[0].done, true);
  const fd = new FormData();
  fd.set("pair", ab.pair);
  fd.set("caption", "Demo");
  const bytes = new Uint8Array(149999);
  bytes.set([255, 216, 255]);
  bytes.set([255, 217], 149997);
  fd.set("image", new File([bytes], "dummy.jpg", { type: "image/jpeg" }));
  const post = (await call("desk", b, fd)).posts[0];
  const query = "desk?photo=" + post.id;
  assert.equal((await call(query, a)).byteLength, bytes.byteLength);
  await call(query, c, undefined, 404);
  assert.equal(post.shared, true);
  const act = (user, action, extra = {}, expect = 200) =>
    call("desk", user, { action, pair: ab.pair, ...extra }, expect);
  await act(b, "edit", {
    day: ab.today,
    id: "start-0",
    subject: "DSA",
    title: "Binary search",
    questions: 4,
  });
  await act(b, "toggle", { day: ab.today, id: "start-0", done: true });
  const proof = (await act(b, "submitProof", { task: "start-0", photo: post.id })).me.lab.proofs[0];
  const verdict = { id: proof.id, photo: post.id, pass: true };
  await act(b, "reviewProof", verdict, 400);
  await act(c, "reviewProof", verdict, 400);
  assert.deepEqual((await act(a, "reviewProof", verdict)).buddy.days[ab.today].verified, [
    "start-0",
  ]);
  await act(a, "reviewProof", verdict, 400);
  const offer = (
    await act(b, "offerBattle", {
      title: "DSA sprint",
      metric: "questions",
      target: 60,
      length: 30,
      subject: "DSA",
    })
  ).battles[0];
  assert.equal(
    (await act(a, "respondBattle", { id: offer.id, accept: true })).battles[0].theirScore,
    4,
  );
  const { id } = (await act(a, "requestViva", { topic: "Searching" })).me.lab.vivas[0];
  await act(b, "askViva", { id, questions: ["What order?", "Time?", "Space?"] });
  await act(a, "answerViva", { id, answers: ["Sorted", "O(log n)", "Unsure"] });
  const graded = await act(b, "gradeViva", {
    id,
    marks: [true, true, false],
    feedback: "Try tracing the loop",
  });
  assert.equal(graded.buddy.days[ab.today].viva, 2);
  assert.equal(graded.buddy.recall, undefined);
  assert.equal((await call("desk", a)).me.recall.length, 1);
  const letter = await act(a, "sealLetter", { body: "Day 100" });
  assert.equal(letter.me.capsule.body, undefined);
  assert.equal((await call("desk", b)).buddy.capsule, undefined);
  await act(a, "prefs", { weekly: 400, hour: "18:30", prize: "shirt" });
  assert.equal((await call("desk", b)).buddy.prefs, undefined);
  assert.deepEqual((await call("desk", c)).battles, []);
  await act(b, "cheer", { phrase: "Nice work today!" });
  assert.equal((await call("desk", a)).buddy.lab.cheer.day, ab.today);
  console.log(
    "Passed proof checks, challenge scoring, viva, reminders, private revision and cheer on local Workers + D1.",
  );
  await call("desk", a, { action: "report", pair: ab.pair });
  await call(query, a, undefined, 404);
  assert.equal((await call("desk", b)).buddy, null);
  await call("logout", d, {});
  Object.assign(d, await call("login", null, { key: d.key }));
  assert.equal((await call("desk", d)).buddy.name, "Three");
  console.log(
    "Passed local Workers + D1 checks for both pairs, images, privacy, blocking, session and progress.",
  );
} finally {
  for (const acct of accounts) await call("delete", acct, { key: acct.key });
  console.log("Deleted all temporary accounts created in this test.");
}
