import { dayReport, moveDay, weekDays, weekly, streak, dateKey, unfinished } from "./study.ts";
import type { Student, View, Day } from "./study.ts";

export type Proof = {
  id: string;
  day: string;
  task: string;
  title: string;
  photo: string;
  status: "pending" | "retry" | "approved";
  note: string;
};
export type Viva = {
  id: string;
  topic: string;
  day: string;
  status: "request" | "quiz" | "answers" | "graded";
  questions?: string[];
  answers?: string[];
  marks?: boolean[];
  feedback?: string;
  score?: number;
};
export type Recall = {
  id: string;
  question: string;
  answer: string;
  note: string;
  due: string;
  level: number;
};
export const units = {
  questions: "Questions solved",
  tasks: "Tasks finished",
  minutes: "Focus minutes",
  days: "Study days",
  verified: "Verified tasks",
  vivas: "Vivas passed",
};
export type Target = keyof typeof units;
export type Battle = {
  id: string;
  title: string;
  metric: Target;
  subject: string;
  target: number;
  length: number;
  status: "offered" | "live" | "ended";
  byFirst: boolean;
  start?: string;
  end?: string;
  myScore?: number;
  theirScore?: number;
  mine?: boolean;
};
export type Lab = {
  since: string;
  proofs: Proof[];
  vivas: Viva[];
  battles: Battle[];
  cheer?: { day: string; phrase: string };
};
export type Preferences = { weekly: number; hour: string; prize: "shirt" | "ticket" | "none" };
export const preset: Preferences = { weekly: 250, hour: "19:00", prize: "none" };
export const cheers = [
  "Chalo, 25 min saath mein!",
  "One small task today?",
  "Nice work today!",
  "Kal phir milte hain.",
];
export function fresh(since: string): Lab {
  return { since, proofs: [], vivas: [], battles: [] };
}
export function bothStreak(a: Student, b: Student, since: string, today: string) {
  const days: Record<string, Day> = {};
  for (const d of Object.keys(a.days))
    if (d >= since && d <= today && dayReport(a.days[d]).active && dayReport(b.days[d]).active)
      days[d] = a.days[d];
  return { ...streak({ ...a, days }, today), days: Object.keys(days).length, both: !!days[today] };
}
export function progress(b: Battle, s: Student, today: string) {
  if (!b.start || !b.end) return 0;
  let total = 0;
  for (const [date, day] of Object.entries(s.days)) {
    if (date < b.start || date > b.end || date > today) continue;
    if (b.metric === "minutes") total += day.minutes;
    else if (b.metric === "days") total += Number(dayReport(day).active);
    else if (b.metric === "verified") total += day.verified?.length || 0;
    else if (b.metric === "vivas") total += Number((day.viva || 0) >= 2);
    else
      for (const t of day.tasks)
        if (t.done && (!b.subject || t.subject.toLowerCase() === b.subject.toLowerCase()))
          total += b.metric === "questions" ? t.questions || 0 : 1;
  }
  return total;
}
export function journey(s: Student, today: string) {
  let minutes = 0,
    done = 0,
    questions = 0,
    verified = 0,
    active = 0,
    xp = 0,
    vivas = 0;
  const subjects = new Map<string, number>(),
    weeks = new Map<string, number>();
  const series: string[] = [];
  let run = 0,
    last = "",
    centuryEnd = "",
    bestStart = "",
    bestEnd = "",
    best = 0;
  for (const d of Object.keys(s.days).sort()) {
    if (d > today) continue;
    const day = s.days[d],
      r = dayReport(day);
    minutes += r.mins;
    done += r.done;
    xp += r.xp;
    verified += day.verified?.length || 0;
    vivas += Number((day.viva || 0) >= 2);
    const start = weekDays(d)[0];
    weeks.set(start, (weeks.get(start) || 0) + r.xp);
    for (const t of day.tasks)
      if (t.done) {
        questions += t.questions || 0;
        if (t.subject) subjects.set(t.subject, (subjects.get(t.subject) || 0) + 1);
      }
    if (!r.active) continue;
    active++;
    series.push(d);
    run = last && moveDay(last, 1) === d ? run + 1 : 1;
    last = d;
    if (run === 100 && !centuryEnd) centuryEnd = d;
    if (run > best) {
      best = run;
      bestEnd = d;
      bestStart = moveDay(d, 1 - run);
    }
  }
  const top = [...subjects].sort((a, b) => b[1] - a[1]);
  const peak = [...weeks].sort((a, b) => b[1] - a[1])[0];
  return {
    minutes,
    done,
    questions,
    verified,
    active,
    xp,
    vivas,
    top,
    best,
    bestStart,
    bestEnd,
    centuryEnd,
    series,
    peak: peak?.[1] ? peak : null,
  };
}
export function firstCentury(student: Student, end: string) {
  const start = moveDay(end, -99);
  const days = Object.fromEntries(
    Object.entries(student.days).filter(([d]) => d >= start && d <= end),
  );
  return journey({ ...student, days }, end);
}
export type Alert = { id: string; label: string; page: number; tab?: number };
export function alerts(data: View, now: number): Alert[] {
  const { me, buddy, today } = data;
  const out: Alert[] = [];
  const pref = me.prefs || preset;
  const d = dateKey(now);
  const time = new Date(now + 19800000).toISOString().slice(11, 16);
  if (d !== today) return [];
  const report = dayReport(me.days[today]);
  if (!report.active && time >= pref.hour)
    out.push({
      id: "streak",
      label: streak(me, today).current
        ? "Streak at risk · Finish one task today"
        : "Time for your first study task",
      page: 0,
    });
  if (unfinished(me, today).length)
    out.push({ id: "pending", label: "Yesterday’s list has unfinished tasks", page: 0 });
  const gap = pref.weekly - weekly(me, weekDays(today)).xp;
  if (gap > 0 && gap <= Math.max(30, pref.weekly * 0.2))
    out.push({ id: "target", label: gap + " XP left for this week’s goal", page: 2 });
  if (buddy?.clock?.kind === 0 && buddy.clock.end > now)
    out.push({ id: "focus" + buddy.clock.end, label: "Your buddy is focusing now", page: 0 });
  if (buddy?.lab?.cheer?.day === d)
    out.push({ id: "cheer", label: buddy.name + " · " + buddy.lab.cheer.phrase, page: 2 });
  for (const p of buddy?.lab?.proofs || [])
    if (p.status === "pending")
      out.push({ id: p.id, label: "A study photo needs your review", page: 2, tab: 2 });
  for (const p of me.lab?.proofs || [])
    if (p.status === "retry")
      out.push({ id: p.id, label: "A task needs a clearer photo", page: 2, tab: 2 });
  for (const v of buddy?.lab?.vivas || [])
    if (["request", "answers"].includes(v.status))
      out.push({
        id: v.id + v.status,
        label:
          v.status === "request" ? "Your buddy requested a viva" : "Viva answers ready to mark",
        page: 2,
        tab: 3,
      });
  for (const v of me.lab?.vivas || [])
    if (v.status === "quiz")
      out.push({ id: v.id, label: "Your three questions are ready", page: 2, tab: 3 });
  const offer = data.battles?.find((b) => b.status === "offered" && !b.mine);
  if (offer) out.push({ id: offer.id, label: "New battle invite", page: 2, tab: 1 });
  if (me.recall?.some((c) => c.due <= today))
    out.push({ id: "recall", label: "Revise your missed viva questions", page: 2, tab: 4 });
  return out;
}
