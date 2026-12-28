import test from "node:test";
import assert from "node:assert/strict";
import {
  dateKey,
  moveDay,
  weekDays,
  dayReport,
  weekly,
  streak,
  starter,
  changeStudent,
  finishClock,
} from "../lib/study.ts";

const now = Date.parse("2026-12-26T16:00:00Z"),
  today = dateKey(now);
test("IST rollover, week, and year boundaries", () => {
  assert.equal(dateKey(Date.parse("2026-12-26T18:29:59Z")), today);
  assert.equal(dateKey(Date.parse("2026-12-26T18:30:00Z")), "2026-12-27");
  assert.equal(weekDays("2027-01-03")[0], "2026-12-28");
  assert.equal(weekDays("2027-01-04")[0], "2027-01-04");
});
test("check, uncheck, plan tomorrow, reject early check and backdate", () => {
  const s = starter("Ana", today),
    t = s.days[today].tasks[0],
    next = moveDay(today, 1);
  const toggle = { action: "toggle", id: t.id, day: today, done: true };
  changeStudent(s, toggle, now);
  changeStudent(s, toggle, now);
  assert.equal(weekly(s, weekDays(today)).xp, 10);
  assert.equal(streak(s, today).current, 1);
  changeStudent(s, { ...toggle, done: false }, now);
  assert.equal(streak(s, today).current, 0);
  changeStudent(s, { action: "add", day: next, title: "Read", subject: "OS" }, now);
  assert.throws(() =>
    changeStudent(s, { ...toggle, id: s.days[next].tasks[0].id, day: next }, now),
  );
  assert.throws(() => changeStudent(s, toggle, now + 86400000));
});
test("day 100 unlocks the crown, a missed day resets only the current streak", () => {
  const s = starter("Dev", today);
  for (let i = 0; i < 99; i++) s.days[moveDay(today, -i)] = { tasks: [], minutes: 5 };
  const crown = { action: "profile", name: s.name, avatar: 6 };
  assert.throws(() => changeStudent(s, crown, now));
  s.days[moveDay(today, -99)] = { tasks: [], minutes: 25 };
  assert.deepEqual(streak(s, today), { current: 100, best: 100 });
  changeStudent(s, crown, now);
  assert.equal(s.avatar, 6);
  assert.deepEqual(streak(s, moveDay(today, 1)), { current: 100, best: 100 });
  assert.deepEqual(streak(s, moveDay(today, 2)), { current: 0, best: 100 });
});
test("finish once after pause, reload and midnight. Breaks do not count", () => {
  const s = starter("Dev", today);
  const start = Date.parse("2026-12-26T18:20:00Z");
  changeStudent(s, { action: "start", kind: 0 }, start);
  changeStudent(s, { action: "pause" }, start + 5000);
  assert.equal(finishClock(s, start + 3000000), false);
  changeStudent(s, { action: "resume" }, start + 3000000);
  const restored = JSON.parse(JSON.stringify(s));
  assert.equal(restored.clock.left, 1495000);
  assert.equal(finishClock(restored, start + 4500000), true);
  assert.equal(finishClock(restored, start + 4600000), false);
  changeStudent(restored, { action: "start", kind: 1 }, start + 4600000);
  finishClock(restored, start + 5000000);
  assert.equal(restored.days[today].minutes, 0);
  assert.equal(restored.days["2026-12-27"].minutes, 25);
});
test("daily score caps work independently of reported study time", () => {
  const d = dayReport({ tasks: Array(10).fill({ done: true }), minutes: 250 });
  assert.deepEqual(d, { done: 10, mins: 250, active: true, xp: 170 });
});

test("yesterday's backlog copies once and keeps past XP unchanged", () => {
  const s = starter("Dev", moveDay(today, -1));
  const past = s.days[moveDay(today, -1)];
  past.tasks[1].done = true;
  s.days[today] = { tasks: [{ ...past.tasks[0], id: "new" }], minutes: 0 };
  changeStudent(s, { action: "carry", day: today }, now);
  assert.equal(s.days[today].tasks.length, 3);
  assert.equal(dayReport(past).xp, 10);
  assert.equal(dayReport(s.days[today]).xp, 0);
  assert.throws(() => changeStudent(s, { action: "carry", day: today }, now));
});
