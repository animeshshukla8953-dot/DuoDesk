import { useState, useEffect } from "react";
import {
  Mail,
  CalendarPlus,
  Download,
  Shirt,
  Ticket,
  ArrowRight,
  Bell,
  Footprints,
} from "lucide-react";
import { journey, firstCentury, alerts, preset } from "../lib/campus";
import type { Alert } from "../lib/campus";
import { formatDate, moveDay, weekDays, weekly } from "../lib/study";
import type { View } from "../lib/study";
import type { SendAction } from "./Campus";
type Props = { data: View; send: SendAction; pending: boolean };
function download(file: Blob, name: string) {
  const a = document.createElement("a");
  const url = URL.createObjectURL(file);
  a.download = name;
  a.href = url;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const clock = (n: number) => Math.floor(n / 60) + "h " + (n % 60) + "m";
const dayLabel = (d: string) => formatDate(d, { day: "numeric", month: "short", year: "numeric" });
export function journeyCard(j: ReturnType<typeof journey>, today: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d")!;
  const goal = j.best >= 100;
  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  const ink = "#262045",
    violet = "#6244df",
    gold = "#ffd071";
  const text = (
    label: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    bold = true,
    max = 895,
  ) => {
    ctx.fillStyle = color;
    ctx.font = (bold ? "700 " : "500 ") + size + "px Geist, sans-serif";
    ctx.fillText(label, x, y, max);
  };
  rect(0, 0, 1080, 1350, "#fbf9ff");
  rect(0, 0, 1080, 522, ink);
  text("DuoDesk", 74, 107, 45, "#f5f1ff");
  text(goal ? "CENTURY CLUB" : "MY STUDY JOURNEY", 74, 223, 31, gold);
  text(j.best + " days", 70, 369, 140, "white");
  text(
    "Best streak  /  " +
      (j.bestStart ? dayLabel(j.bestStart) + " – " + dayLabel(j.bestEnd) : "Start today"),
    75,
    447,
    34,
    "#ded6ff",
    false,
  );
  for (let i = 0; i < 7; i++) {
    const w = 3 - Math.abs(3 - i);
    rect(877 - w * 17, 191 + i * 17, 17 + w * 34, 17, gold);
  }
  const stats = [
    [String(j.done), "Tasks done"],
    [String(j.questions), "Questions solved"],
    [clock(j.minutes), "Focus time"],
    [String(j.xp), "Total XP"],
  ];
  stats.forEach(([n, k], i) => {
    const x = 75 + 490 * (i % 2),
      y = 645 + 161 * Math.floor(i / 2);
    text(n, x, y, 68, violet, true, 434);
    text(k, x, y + 50, 32, ink, false);
  });
  text("Last 100 days  /  " + j.active + " active days in this report", 75, 965, 32, ink);
  const active = new Set(j.series);
  for (let i = 0; i < 100; i++) {
    rect(
      75 + (i % 20) * 47,
      1008 + Math.floor(i / 20) * 40,
      36,
      30,
      active.has(moveDay(today, i - 99)) ? violet : "#e3dff2",
    );
  }
  text(dayLabel(today) + "  ·  Personal study log", 75, 1286, 28, "#625d7a", false);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Image not available"))), "image/png"),
  );
}
export function Journey({ data, send, pending }: Props) {
  const [error, fail] = useState(false);
  const { me, buddy, today } = data,
    pref = me.prefs || preset;
  const all = journey(me, today);
  const [focus100, choose] = useState(false);
  const period = !!all.centuryEnd && focus100;
  const through = period ? all.centuryEnd : today;
  const j = period ? firstCentury(me, through) : all,
    other = buddy && (period ? firstCentury(buddy, through) : journey(buddy, today));
  const dates = new Set(j.series);
  const rows = [
    ["Study days", j.active, other?.active],
    ["Tasks", j.done, other?.done],
    ["Questions", j.questions, other?.questions],
    ["Focus", clock(j.minutes), other && clock(other.minutes)],
    ["Verified tasks", j.verified, other?.verified],
    ["Vivas passed", j.vivas, other?.vivas],
    ["Best streak", j.best + "d", other?.best + "d"],
    ["Total XP", j.xp, other?.xp],
  ];
  return (
    <div className="campus campGrid journey">
      <section className="panel stack">
        <h2>
          <Footprints /> My study journey
        </h2>
        {all.centuryEnd && (
          <div className="chips">
            <button
              aria-pressed={!period}
              className={period ? "outline" : "soft"}
              onClick={() => choose(false)}
            >
              All time
            </button>
            <button
              aria-pressed={period}
              className={period ? "soft" : "outline"}
              onClick={() => choose(true)}
            >
              First 100-day streak
            </button>
          </div>
        )}
        <small>
          {period
            ? "Your first 100 in a row · " + dayLabel(j.bestStart) + " – " + dayLabel(through)
            : "All time · through " + dayLabel(today)}
        </small>
        <table>
          <thead>
            <tr>
              <th>Metric</th>
              <th>You</th>
              {buddy && <th>{buddy.name}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, a, b]) => (
              <tr key={label}>
                <th>{label}</th>
                <td>{a}</td>
                {buddy && <td>{b}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {j.peak && (
          <p>
            Best week · {dayLabel(j.peak[0])} · {j.peak[1]} XP
          </p>
        )}
        {j.top.length > 0 && (
          <details>
            <summary>
              {j.top.length} subjects · Most tasks in {j.top[0][0]}
            </summary>
            {j.top.map(([s, n]) => (
              <p key={s}>
                {s} · {n} tasks
              </p>
            ))}
          </details>
        )}
        <button
          className="primary"
          onClick={async () => {
            fail(false);
            try {
              download(await journeyCard(j, through), "DuoDesk-" + through + ".png");
            } catch {
              fail(true);
            }
          }}
        >
          <Download />
          Save journey card
        </button>
        <small>
          {error
            ? "Could not save this image. Try a different browser."
            : "Shareable PNG with just your totals and dates. No names or photos."}
        </small>
      </section>
      <div className="stack">
        <section className="panel stack">
          <h2>{period ? "First century" : "Last 100 days"}</h2>
          <div className="dayQuilt" aria-label="100 days, oldest to newest">
            {Array.from({ length: 100 }, (_, i) => {
              const day = moveDay(through, i - 99);
              return (
                <span
                  key={day}
                  title={day + (dates.has(day) ? " · Studied" : "")}
                  className={dates.has(day) ? "lit" : ""}
                />
              );
            })}
          </div>
          <small>Purple means you studied · {dayLabel(through)} is bottom right</small>
          {j.best > 0 && (
            <b>
              Best run · {dayLabel(j.bestStart)} – {dayLabel(j.bestEnd)}
            </b>
          )}
        </section>
        <Letter data={data} pending={pending} send={send} eligible={!!all.centuryEnd} />
        <section className="panel stack">
          <small className="eyebrow">Day 100 · Interest poll</small>
          <h2>What would you pick?</h2>
          <p>
            Our founder is considering a future sponsored reward for a 100-day streak. This is a
            poll only. No prize is promised or available to claim.
          </p>
          <div className="duoFields">
            {(["shirt", "ticket"] as const).map((prize) => (
              <button
                key={prize}
                className={pref.prize === prize ? "soft" : "outline"}
                aria-pressed={pref.prize === prize}
                disabled={pending}
                onClick={() => send({ action: "prefs", ...pref, prize }, "Preference saved")}
              >
                {prize === "shirt" ? (
                  <>
                    <Shirt />
                    T-shirt
                  </>
                ) : (
                  <>
                    <Ticket /> Movie ticket
                  </>
                )}
              </button>
            ))}
          </div>
          {pref.prize !== "none" && (
            <button
              className="link"
              disabled={pending}
              onClick={() =>
                send({ action: "prefs", ...pref, prize: "none" }, "Preference cleared")
              }
            >
              Clear my vote
            </button>
          )}
          <small>Optional · Hidden from your buddy. No address or phone required.</small>
        </section>
      </div>
    </div>
  );
}
function Letter({ data, pending, send, eligible }: Props & { eligible: boolean }) {
  const letter = data.me.capsule;
  const [confirm, check] = useState(false);
  if (!letter && eligible) return null;
  return (
    <section className="panel stack">
      <h2>
        <Mail /> Letter to day 100
      </h2>
      {letter ? (
        <>
          <small>Written on {dayLabel(letter.day)} · Only on your desk</small>
          {letter.body ? (
            <p className="futureLetter">{letter.body}</p>
          ) : (
            <p>Sealed until you reach a 100-day streak. Missing a day keeps the letter safe.</p>
          )}
          {confirm ? (
            <div className="chips">
              <button className="outline" onClick={() => check(false)}>
                Keep letter
              </button>
              <button
                className="outline"
                disabled={pending}
                onClick={async () => {
                  if (await send({ action: "removeLetter", day: letter.day }, "Letter deleted"))
                    check(false);
                }}
              >
                Delete permanently
              </button>
            </div>
          ) : (
            <button className="link" onClick={() => check(true)}>
              Delete letter
            </button>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(
              { action: "sealLetter", body: new FormData(e.currentTarget).get("body") },
              "Letter sealed for day 100",
            );
          }}
        >
          <p>
            Write to your future self. Your letter opens after 100 consecutive study days. Your
            buddy cannot see it. The operator can access stored text, so keep secrets out.
          </p>
          <label>
            My letter
            <textarea
              name="body"
              required
              rows={3}
              maxLength={500}
              placeholder="When you read this, I hope you can solve…"
            />
          </label>
          <button disabled={pending} className="soft">
            Seal until day 100
          </button>
        </form>
      )}
    </section>
  );
}
export function dailyEvent(today: string, hour: string, now: number) {
  const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace(/[-:]/g, "") + "Z";
  let first = Date.parse(today + "T" + hour + ":00+05:30");
  if (first < now) first += 86400000;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DuoDesk//Study//EN",
    "BEGIN:VEVENT",
    "UID:duodesk-daily-" + hour.replace(":", "") + "@duodesk.local",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(first),
    "DURATION:PT25M",
    "RRULE:FREQ=DAILY",
    "SUMMARY:DuoDesk study time",
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Start a study session",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
export function useAlerts(data: View | null, seat: string, skew: number) {
  const key = "duo-reminders-" + seat;
  const [enabled, enable] = useState(() => {
    try {
      return (
        localStorage.getItem(key) === "yes" &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      );
    } catch {
      return false;
    }
  });
  const [items, set] = useState<Alert[]>([]);
  useEffect(() => {
    if (!data) return;
    const check = () => {
      const active = alerts(data, Date.now() + skew);
      set(active);
      if (!enabled || !active.length) return;
      try {
        const seenKey = key + "-seen";
        const last = JSON.parse(localStorage.getItem(seenKey) || "{}");
        const seen: string[] = last.day === data.today && Array.isArray(last.seen) ? last.seen : [];
        const add = active.filter((item) => !seen.includes(item.id));
        if (!add.length) return;
        new Notification("DuoDesk", {
          body: "You have a study reminder. Open your desk to check.",
          tag: "duodesk",
        });
        localStorage.setItem(
          seenKey,
          JSON.stringify({ day: data.today, seen: [...seen, ...add.map((a) => a.id)] }),
        );
      } catch {
        enable(false);
      }
    };
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, [data, enabled, key, skew]);
  async function toggle() {
    try {
      if (
        !enabled &&
        (typeof Notification === "undefined" ||
          (await Notification.requestPermission()) !== "granted")
      )
        return false;
      localStorage.setItem(key, enabled ? "no" : "yes");
      enable(!enabled);
      return true;
    } catch {
      return false;
    }
  }
  return { items, toggle, enabled };
}
export function Reminders({
  data,
  send,
  pending,
  notice,
  jump,
}: Props & { notice: ReturnType<typeof useAlerts>; jump: (page: number, tab: number) => void }) {
  const [denied, setDenied] = useState(false);
  const pref = data.me.prefs || preset;
  const [hour, setHour] = useState(pref.hour);
  const xp = weekly(data.me, weekDays(data.today)).xp;
  return (
    <div className="campus stack">
      <div className="stack">
        {notice.items.length ? (
          notice.items.map((item) => (
            <button key={item.id} className="soft" onClick={() => jump(item.page, item.tab || 0)}>
              {item.label} <ArrowRight />
            </button>
          ))
        ) : (
          <p>No pending reminders. You’re caught up.</p>
        )}
      </div>
      <strong>
        This week · {xp} / {pref.weekly} XP
      </strong>
      <progress value={Math.min(xp, pref.weekly)} max={pref.weekly} aria-label="Weekly XP" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(
            {
              action: "prefs",
              ...pref,
              hour,
              weekly: Number(new FormData(e.currentTarget).get("weekly")),
            },
            "Reminders updated",
          );
        }}
      >
        <div className="duoFields">
          <label>
            Daily check (IST)
            <input required type="time" value={hour} onChange={(e) => setHour(e.target.value)} />
          </label>
          <label>
            Weekly XP goal
            <input
              name="weekly"
              type="number"
              required
              min={10}
              max={1400}
              defaultValue={pref.weekly}
            />
          </label>
        </div>
        <button className="primary" disabled={pending}>
          Save settings
        </button>
      </form>
      <p>
        Check your streak at the selected time. Buddy activity, pending tasks, reviews and close
        weekly goals appear while the desk is open.
      </p>
      {typeof Notification !== "undefined" && (
        <button className="outline" onClick={async () => setDenied(!(await notice.toggle()))}>
          <Bell />
          {notice.enabled ? "Turn browser alerts off" : "Enable browser alerts"}
        </button>
      )}
      {denied && <small>Browser alerts unavailable. You can still use the calendar.</small>}
      <button
        className="outline"
        disabled={!hour}
        onClick={() =>
          download(
            new Blob([dailyEvent(data.today, hour, data.now)], { type: "text/calendar" }),
            "DuoDesk-study.ics",
          )
        }
      >
        <CalendarPlus />
        Download daily reminder
      </button>
      <small>
        For reminders when the app is closed, import the .ics file into your calendar once. Edit or
        delete the recurring event in your calendar.
      </small>
    </div>
  );
}
