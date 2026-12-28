import { test } from "node:test";
import assert from "node:assert/strict";
import { alerts, bothStreak, journey, progress, firstCentury } from "../lib/campus.ts";
import { moveDay, dayReport, changeStudent, starter, streak } from "../lib/study.ts";
import { applyLab, battleView } from "../server/campus.ts";
const today = "2026-12-27",
  now = Date.parse(today + "T19:00:00+05:30");
const day = (n = 1) => ({
  tasks: [{ title: "Test", subject: "DSA", id: "t", done: true, questions: n }],
  minutes: 20,
});
test("100 days, then a gap. A buddy's missed day affects only the joint streak", () => {
  const a = starter("Dev", today),
    b = starter("Lee", today);
  for (let i = 0; i < 100; i++) {
    a.days[moveDay(today, -i)] = day(2);
    b.days[moveDay(today, -i)] = day(3);
  }
  const start = moveDay(today, -99);
  const j = journey(a, today);
  assert.deepEqual(
    [j.active, j.done, j.minutes, j.questions, j.bestStart, j.bestEnd, j.best, j.xp],
    [100, 100, 2000, 200, start, today, 100, 3000],
  );
  assert.deepEqual(j.top, [["DSA", 100]]);
  assert.equal(j.peak[1], 210);
  assert.deepEqual(bothStreak(a, b, start, today), {
    current: 100,
    best: 100,
    days: 100,
    both: true,
  });
  assert.equal(bothStreak(a, b, moveDay(today, -1), today).current, 2);
  delete b.days[moveDay(today, -1)];
  assert.equal(bothStreak(a, b, start, today).current, 1);
  assert.equal(streak(a, today).current, 100);
  assert.deepEqual(streak(a, moveDay(today, 2)), { current: 0, best: 100 });
  assert.equal(journey(a, moveDay(today, 2)).best, 100);
});
test("viva credit alone doesn't grow a streak. All four daily XP sources cap at 200", () => {
  const example = { viva: 3, tasks: [], minutes: 0 };
  assert.equal(dayReport(example).active, false);
  assert.equal(
    dayReport({
      ...example,
      verified: ["a", "b", "c"],
      minutes: 200,
      tasks: Array(7).fill({ done: true }),
    }).xp,
    200,
  );
});
test("review queue resets after a miss, advances after 3 and 7 days, and retires", () => {
  const s = starter("Test", today);
  s.recall = [{ id: "m", level: 0, due: moveDay(today, 1) }];
  const mark = (offset, correct) =>
    changeStudent(s, { action: "recall", id: "m", correct }, now + offset * 86400000);
  assert.throws(() => mark(0, true));
  assert.throws(() => mark(1, "true"));
  mark(1, true);
  assert.equal(s.recall[0].due, moveDay(today, 4));
  mark(4, false);
  assert.equal(s.recall[0].due, moveDay(today, 5));
  mark(5, true);
  mark(8, true);
  assert.equal(s.recall[0].due, moveDay(today, 15));
  mark(15, true);
  assert.equal(s.recall.length, 0);
});
test("alerts use IST, private goal gap, pending tasks, live focus, reviews and due cards", () => {
  const me = starter("A", today),
    buddy = starter("B", today);
  me.days[moveDay(today, -1)] = {
    ...day(),
    tasks: [...day().tasks, { title: "Backlog", subject: "C", done: false }],
  };
  me.prefs = { weekly: 40, hour: "19:00", prize: "none" };
  me.recall = [{ due: today }];
  buddy.clock = { kind: 0, end: now + 60000 };
  buddy.lab = { proofs: [{ id: "demo", status: "pending" }] };
  const view = { me, buddy, today };
  const ids = (t) => alerts(view, t).map((n) => n.id);
  assert.ok(!ids(now - 1).includes("streak"));
  for (const id of ["streak", "target", "pending", "recall", "demo", "focus" + (now + 60000)])
    assert.ok(ids(now).includes(id));
  me.days[today] = day();
  assert.ok(!ids(now).includes("streak"));
  assert.ok(!ids(now).includes("target"));
  assert.equal(ids(now + 86400000).length, 0);
  assert.throws(() =>
    changeStudent(me, { action: "prefs", weekly: 2000, hour: "17:00", prize: "shirt" }, now),
  );
  assert.throws(() =>
    changeStudent(me, { action: "prefs", weekly: 200, hour: "24:01", prize: "shirt" }, now),
  );
});
test("all six metrics count only accepted study dates. Targets, subject filter and expiry", () => {
  const s = starter("A", today),
    b = starter("B", today);
  s.days[today] = { ...day(3), verified: ["t"], viva: 2 };
  s.days[moveDay(today, -1)] = day(8);
  s.days[moveDay(today, 1)] = day(7);
  const offer = {
    action: "offerBattle",
    title: "Sprint",
    target: 3,
    length: 1,
    metric: "questions",
    subject: "dsa",
  };
  for (const extra of [
    { length: 0 },
    { metric: "constructor" },
    { metric: "days" },
    { target: -2 },
    { length: 101 },
  ])
    assert.throws(() => applyLab(s, { ...offer, ...extra }, now, true));
  applyLab(s, offer, now, true);
  const battle = s.lab.battles[0];
  assert.equal(progress(battle, s, today), 0);
  applyLab(s, { action: "respondBattle", id: battle.id, accept: true }, now, false);
  for (const [metric, n] of Object.entries({
    verified: 1,
    vivas: 1,
    minutes: 20,
    tasks: 1,
    questions: 3,
    days: 1,
  }))
    assert.equal(progress({ ...battle, metric }, s, today), n);
  assert.equal(progress({ ...battle, subject: "Java" }, s, today), 0);
  assert.equal(battleView(s.lab, s, b, true, moveDay(today, 1))[0].status, "ended");
  assert.equal(progress(battle, s, moveDay(today, 1)), 3);
  assert.throws(() => applyLab(s, offer, now, true));
  applyLab(s, offer, now + 86400000, true);
  assert.equal(s.lab.battles.length, 2);
});
test("proof bonus credits the original day across midnight and prevents duplicates", () => {
  const s = starter("A", today);
  s.days[today] = day();
  applyLab(s, { action: "submitProof", photo: "pic", task: "t" }, now, true);
  const verdict = { action: "reviewProof", id: s.lab.proofs[0].id, photo: "pic", pass: true };
  applyLab(s, verdict, now + 86400000, false);
  assert.equal(dayReport(s.days[today]).xp, 35);
  assert.equal(s.days[moveDay(today, 1)], undefined);
  assert.throws(() => applyLab(s, verdict, now + 86400000, false));
});

test("century recap isolates exactly the first hundred-day window after a break", () => {
  const me = starter("Learner", today);
  for (let i = 0; i < 107; i++) me.days[moveDay(today, -i)] = day(4);
  me.days[moveDay(today, -110)] = day(10);
  const j = journey(me, today);
  assert.equal(j.centuryEnd, moveDay(today, -7));
  const snapshot = firstCentury(me, j.centuryEnd);
  assert.deepEqual(
    [snapshot.best, snapshot.active, snapshot.questions, snapshot.minutes],
    [100, 100, 400, 2000],
  );
  assert.equal(j.questions, 438);
});
