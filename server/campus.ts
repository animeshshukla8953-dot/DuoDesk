import { clean, dateKey, moveDay, StudyError } from "../lib/study.ts";
import type { Student, Action } from "../lib/study.ts";
import { fresh, units, cheers, progress } from "../lib/campus.ts";
import type { Target, Lab } from "../lib/campus.ts";

const roles = new Map([
  ["submitProof", "me"],
  ["withdrawProof", "me"],
  ["reviewProof", "buddy"],
  ["requestViva", "me"],
  ["askViva", "buddy"],
  ["answerViva", "me"],
  ["gradeViva", "buddy"],
  ["cancelViva", "me"],
  ["cheer", "me"],
  ["offerBattle", "first"],
  ["respondBattle", "first"],
]);
export function role(action: string) {
  return roles.get(action);
}
function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new StudyError(msg);
}
function three(values: unknown, max: number) {
  check(Array.isArray(values) && values.length === 3, "Please fill all three fields.");
  return values.map((t) => clean(t, max));
}
export function applyLab(s: Student, a: Action, now: number, amFirst: boolean) {
  const today = dateKey(now);
  const lab = (s.lab ??= fresh(today));
  const day = s.days[today] ?? { tasks: [], minutes: 0 };
  switch (a.action) {
    case "cheer": {
      check(lab.cheer?.day !== today, "One cheer per day.");
      const phrase = clean(a.phrase, 70);
      check(cheers.includes(phrase), "Choose a cheer.");
      lab.cheer = { day: today, phrase };
      break;
    }
    case "submitProof": {
      const task = day.tasks.find((t) => t.id === a.task);
      check(
        task?.done && !day.verified?.includes(task.id),
        "Choose a completed, unverified task from today.",
      );
      const photo = clean(a.photo, 60);
      check(
        !lab.proofs.some((p) => p.task === task.id && p.status !== "retry"),
        "Already submitted.",
      );
      check(
        !lab.proofs.some((p) => p.photo === photo && p.status !== "retry"),
        "Use a different photo for each task.",
      );
      check(
        lab.proofs.filter((p) => p.day === today && p.status !== "retry").length +
          (day.verified || []).filter(
            (x) => !lab.proofs.some((p) => p.task === x && p.status === "approved"),
          ).length <
          3,
        "Three bonus tasks per day.",
      );
      lab.proofs = lab.proofs.filter((p) => p.task !== task.id && p.photo !== photo);
      lab.proofs.unshift({
        id: crypto.randomUUID(),
        task: task.id,
        title: task.title,
        day: today,
        photo,
        status: "pending",
        note: "",
      });
      lab.proofs = lab.proofs.filter((p, i) => i < 42 && p.day >= moveDay(today, -6));
      break;
    }
    case "withdrawProof": {
      const proof = lab.proofs.find((p) => p.id === a.id);
      check(proof && proof.status !== "approved", "This review is already closed.");
      lab.proofs = lab.proofs.filter((p) => p !== proof);
      break;
    }
    case "reviewProof": {
      const proof = lab.proofs.find((p) => p.id === a.id);
      check(
        proof?.status === "pending" && proof.photo === a.photo,
        "This proof is no longer waiting for you.",
      );
      const d = s.days[proof.day];
      check(
        d?.tasks.some((t) => t.id === proof.task && t.done),
        "This task changed.",
      );
      check(typeof a.pass === "boolean", "Choose a verdict.");
      proof.note = clean(a.note || "", 110, true);
      if (a.pass) {
        const ids = (d.verified ??= []);
        check(!ids.includes(proof.task) && ids.length < 3, "This task cannot earn another bonus.");
        ids.push(proof.task);
        proof.status = "approved";
      } else proof.status = "retry";
      break;
    }
    case "requestViva": {
      check(
        !lab.vivas.some((v) => v.status !== "graded") && day.viva === undefined,
        "Finish the active viva first. One graded viva per day.",
      );
      lab.vivas.unshift({
        id: crypto.randomUUID(),
        day: today,
        topic: clean(a.topic, 70),
        status: "request",
      });
      lab.vivas = lab.vivas.slice(0, 5);
      break;
    }
    case "cancelViva": {
      const v = lab.vivas[0];
      check(v && v.id === a.id && v.status !== "graded", "Viva already closed.");
      lab.vivas.shift();
      break;
    }
    case "askViva": {
      const v = lab.vivas[0];
      check(v?.id === a.id && v?.status === "request", "Wait for your buddy to request a viva.");
      const questions = three(a.questions, 150);
      check(
        new Set(questions.map((q) => q.toLowerCase())).size === 3,
        "Ask three different questions.",
      );
      v.questions = questions;
      v.status = "quiz";
      break;
    }
    case "answerViva": {
      const v = lab.vivas[0];
      check(v?.id === a.id && v?.status === "quiz", "This viva isn’t waiting for answers.");
      v.answers = three(a.answers, 400);
      v.status = "answers";
      break;
    }
    case "gradeViva": {
      const v = lab.vivas[0];
      check(
        v?.id === a.id && v?.status === "answers" && day.viva === undefined,
        "This viva cannot be marked again.",
      );
      const marks = a.marks;
      check(
        Array.isArray(marks) && marks.length === 3 && marks.every((m) => typeof m === "boolean"),
        "Mark all three answers.",
      );
      v.feedback = clean(a.feedback || "", 180, true);
      v.marks = marks;
      v.score = marks.filter(Boolean).length;
      v.status = "graded";
      day.viva = v.score;
      s.days[today] = day;
      for (let i = 0; i < 3; i++)
        if (!marks[i]) {
          (s.recall ??= []).unshift({
            id: crypto.randomUUID(),
            question: v.questions![i],
            answer: v.answers![i],
            note: v.feedback,
            due: moveDay(today, 1),
            level: 0,
          });
        }
      if (s.recall) s.recall = s.recall.slice(0, 30);
      break;
    }
    case "offerBattle": {
      check(
        !lab.battles.some((b) => b.status === "offered" || (b.end && b.end >= today)),
        "Finish or decline the current battle first.",
      );
      const metric = clean(a.metric, 15) as Target;
      check(Object.hasOwn(units, metric), "Choose a battle type.");
      const length = Number(a.length),
        target = Number(a.target);
      check(Number.isInteger(length) && length >= 1 && length <= 100, "Pick 1 to 100 days.");
      const max = { days: 1, tasks: 30, questions: 3000, verified: 3, vivas: 1, minutes: 1440 }[
        metric
      ];
      check(
        Number.isInteger(target) && target >= 1 && target <= max * length,
        "Choose a reachable target. Maximum for this duration is " + max * length + ".",
      );
      const subject = ["tasks", "questions"].includes(metric)
        ? clean(a.subject || "", 16, true)
        : "";
      lab.battles.unshift({
        id: crypto.randomUUID(),
        metric,
        title: clean(a.title, 60),
        target,
        length,
        subject,
        byFirst: amFirst,
        status: "offered",
      });
      lab.battles = lab.battles.slice(0, 4);
      break;
    }
    case "respondBattle": {
      const b = lab.battles[0];
      check(b && b.id === a.id && b.status === "offered", "That offer has changed.");
      check(typeof a.accept === "boolean", "Choose accept or decline.");
      if (a.accept) {
        check(b.byFirst !== amFirst, "Your buddy must accept your offer.");
        b.status = "live";
        b.start = today;
        b.end = moveDay(today, b.length - 1);
      } else lab.battles.shift();
      break;
    }
    default:
      throw new StudyError("Unknown pair action.");
  }
}
export function battleView(
  source: Lab,
  me: Student,
  peer: Student,
  amFirst: boolean,
  today: string,
) {
  return source.battles.map((b) => ({
    ...b,
    mine: b.byFirst === amFirst,
    status: b.end && b.end < today ? ("ended" as const) : b.status,
    myScore: progress(b, me, today),
    theirScore: progress(b, peer, today),
  }));
}
