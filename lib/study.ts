import type { Lab, Preferences, Battle, Recall } from "./campus.ts";
export type Task = {
  questions?: number;
  id: string;
  title: string;
  subject: string;
  done: boolean;
};
export type Day = { verified?: string[]; viva?: number; tasks: Task[]; minutes: number };
export type Clock = { kind: number; duration: number; left: number; end: number };
export type Student = {
  capsule?: { day: string; body?: string };
  lab?: Lab;
  prefs?: Preferences;
  recall?: Recall[];
  name: string;
  avatar: number;
  wish: string;
  bookmark?: string;
  days: Record<string, Day>;
  durations: number[];
  clock: Clock | null;
};
export type Post = {
  shared?: boolean;
  id: string;
  caption: string;
  at: number;
  liked: boolean;
  mine: boolean;
};
export type View = {
  battles?: Battle[];
  pair: string | null;
  today: string;
  now: number;
  me: Student;
  buddy: Student | null;
  posts: Post[];
  shared: boolean;
  guest: boolean;
  invite: string;
  more: boolean;
};
export const modes = ["Focus", "Short break", "Long break"];
export const subjects = ["DSA", "DBMS", "Java", "Revision", "Maths", "Project", "Python", "Other"];
export const avatarDays = [0, 0, 0, 0, 7, 30, 100];
export const dayMs = 86400000;
export function dateKey(now: number) {
  return new Date(now + 19800000).toISOString().slice(0, 10);
}
export function moveDay(date: string, delta: number) {
  return new Date(Date.parse(date) + delta * dayMs).toISOString().slice(0, 10);
}
export function weekDays(date: string, offset = 0) {
  const start = (new Date(date).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => moveDay(date, offset * 7 + i - start));
}
export function formatDate(
  day: string,
  opts: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) {
  return new Date(day).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}
export function dayReport(day?: Day) {
  const done = day?.tasks.filter((t) => t.done).length || 0;
  const mins = day?.minutes || 0;
  return {
    done,
    mins,
    xp:
      Math.min(5, done) * 10 +
      Math.min(mins, 120) +
      5 * Math.min(3, day?.verified?.length || 0) +
      5 * (day?.viva || 0),
    active: done > 0 || mins > 0,
  };
}
export function streak(s: Student, today: string) {
  let last = "",
    run = 0,
    best = 0;
  for (const d of Object.keys(s.days).sort()) {
    if (!dayReport(s.days[d]).active || d > today) continue;
    run = last && moveDay(last, 1) === d ? run + 1 : 1;
    last = d;
    best = Math.max(run, best);
  }
  return { current: last >= moveDay(today, -1) ? run : 0, best };
}
export function weekly(s: Student, dates: string[]) {
  return dates.reduce(
    (r, d) => {
      const { done, mins, xp, active } = dayReport(s.days[d]);
      return {
        done: r.done + done,
        mins: r.mins + mins,
        xp: r.xp + xp,
        active: r.active + Number(active),
      };
    },
    { done: 0, mins: 0, xp: 0, active: 0 },
  );
}
export function starter(name: string, today: string, avatar = 0): Student {
  const seeds = [
    ["Dry-run Two Sum on paper", "DSA"],
    ["Write 3 SQL joins without notes", "DBMS"],
    ["Finish the Java lab file", "Java"],
    ["Revise stacks before class", "Revision"],
  ];
  return {
    name,
    avatar,
    wish: "",
    durations: [25, 5, 15],
    clock: null,
    days: {
      [today]: {
        tasks: seeds.map(([title, subject], i) => ({
          id: "start-" + i,
          title,
          subject,
          done: false,
        })),
        minutes: 0,
      },
    },
  };
}
export function finishClock(s: Student, now: number) {
  const c = s.clock;
  if (!c?.end || c.end > now) return false;
  if (c.kind === 0) {
    const d = dateKey(c.end);
    const day = (s.days[d] ??= { tasks: [], minutes: 0 });
    day.minutes += c.duration;
  }
  s.clock = null;
  return true;
}
export class StudyError extends Error {}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new StudyError(message);
}
export function clean(value: unknown, max: number, empty = false) {
  check(
    typeof value === "string" && (empty || value.trim()) && value.trim().length <= max,
    "Check your text and try again.",
  );
  return value.trim();
}
export type Action = { action: string; [key: string]: unknown };
export function changeStudent(s: Student, a: Action, now: number) {
  const today = dateKey(now),
    c = s.clock;
  switch (a.action) {
    case "sealLetter": {
      check(!s.capsule && streak(s, today).best < 100, "You cannot seal another letter.");
      s.capsule = { day: today, body: clean(a.body, 500) };
      break;
    }
    case "removeLetter": {
      check(s.capsule && s.capsule.day === a.day, "Refresh your desk before deleting this letter.");
      delete s.capsule;
      break;
    }
    case "prefs": {
      const weekly = Number(a.weekly);
      const hour = clean(a.hour, 5);
      check(
        Number.isInteger(weekly) && weekly >= 10 && weekly <= 1400,
        "Choose a goal of 10–1400 XP.",
      );
      check(/^([01]\d|2[0-3]):[0-5]\d$/.test(hour), "Choose a reminder time.");
      check(
        a.prize === "shirt" || a.prize === "ticket" || a.prize === "none",
        "Pick a reward preference.",
      );
      s.prefs = { weekly, hour, prize: a.prize };
      break;
    }
    case "recall": {
      const item = s.recall?.find((r) => r.id === a.id);
      check(item && item.due <= today, "This question isn’t due yet.");
      check(typeof a.correct === "boolean", "Choose a review result.");
      if (a.correct === true) item.level++;
      else item.level = 0;
      if (item.level >= 3) s.recall = s.recall?.filter((c) => c.id !== item.id);
      else item.due = moveDay(today, [1, 3, 7][item.level]);
      break;
    }
    case "profile": {
      s.name = clean(a.name, 24);
      const pic = Number(a.avatar);
      check(
        avatarDays[pic] <= streak(s, today).best || pic === s.avatar,
        "That avatar is still locked.",
      );
      s.avatar = pic;
      break;
    }
    case "bookmark":
      s.bookmark = clean(a.text, 240, true);
      break;
    case "carry": {
      check(a.day === today, "It’s a new day. Refresh your list.");
      const tasks = (s.days[today] ??= { tasks: [], minutes: 0 }).tasks;
      const pending = unfinished(s, today);
      check(pending.length > 0, "No unfinished tasks left to copy.");
      check(
        tasks.length + pending.length <= 30,
        "Make space in today’s list first (30 tasks max).",
      );
      for (const item of pending) tasks.push({ ...item, id: crypto.randomUUID(), done: false });
      break;
    }
    case "wish":
      s.wish = clean(a.wish, 100, true);
      break;
    case "add":
    case "edit":
    case "remove":
    case "toggle": {
      check(
        a.day === today || a.day === moveDay(today, 1),
        "The date has changed. Please refresh your list.",
      );
      const day = (s.days[a.day] ??= { tasks: [], minutes: 0 });
      const found = day.tasks.find((t) => t.id === a.id);
      if (found) {
        check(!day.verified?.includes(found.id), "This verified task is locked.");
        check(
          !s.lab?.proofs.some((p) => p.task === found.id && p.status === "pending"),
          "Withdraw your proof before editing this task.",
        );
      }
      const questions = Number(a.questions ?? found?.questions ?? 0);
      check(
        Number.isInteger(questions) && questions >= 0 && questions <= 100,
        "Use a question count between 0 and 100.",
      );
      if (a.action === "add") {
        check(day.tasks.length < 30, "You can plan up to 30 tasks per day.");
        day.tasks.push({
          id: crypto.randomUUID(),
          title: clean(a.title, 90),
          questions,
          subject: clean(a.subject, 16),
          done: false,
        });
      } else {
        check(found, "This task has already been removed.");
        if (a.action === "edit") {
          found.title = clean(a.title, 90);
          found.questions = questions;
          found.subject = clean(a.subject, 16);
        }
        if (a.action === "toggle") {
          check(a.day === today, "You can check this off tomorrow.");
          found.done = a.done === true;
        }
        if (a.action === "remove") day.tasks = day.tasks.filter((t) => t !== found);
      }
      break;
    }
    case "times": {
      const ds = a.durations;
      check(!c, "Reset the running timer to change its length.");
      check(
        Array.isArray(ds) &&
          ds.length === 3 &&
          ds.every((d, i) => Number.isInteger(d) && d >= (i ? 1 : 5) && d <= (i ? 45 : 120)),
        "Check the timer lengths.",
      );
      s.durations = ds;
      break;
    }
    case "start": {
      const k = Number(a.kind);
      check(!c && Number.isInteger(k) && k >= 0 && k < 3, "A timer is already set.");
      const length = s.durations[k] * 60000;
      s.clock = { kind: k, duration: s.durations[k], left: length, end: now + length };
      break;
    }
    case "pause":
      if (c?.end) {
        c.left = c.end - now;
        c.end = 0;
      }
      break;
    case "resume":
      if (c && !c.end) c.end = now + c.left;
      break;
    case "reset":
      s.clock = null;
      break;
    case "finish":
      break;
    default:
      throw new StudyError("Unknown action.");
  }
}

// Copy only missing titles within a subject. Yesterday's record stays unchanged.
export function unfinished(s: Student, today: string) {
  const key = (t: Task) =>
    JSON.stringify([t.subject.trim().toLowerCase(), t.title.trim().toLowerCase()]);
  const planned = new Set((s.days[today]?.tasks || []).map(key));
  return (s.days[moveDay(today, -1)]?.tasks || []).filter((t) => {
    if (t.done || planned.has(key(t))) return false;
    planned.add(key(t));
    return true;
  });
}
