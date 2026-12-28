import { PairHub, Shortcuts } from "./Campus";
import { Journey, Reminders, useAlerts } from "./Journey";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Images,
  Swords,
  Trophy,
  Sun,
  Moon,
  ChevronDown,
  CalendarDays,
  Camera,
  Flag,
  ListChecks,
  Plus,
  Check,
  Ellipsis,
  Timer,
  Settings2,
  Play,
  Pause,
  RotateCcw,
  X,
  UserPlus,
  Copy,
  ImagePlus,
  Trash2,
  Heart,
  Lock,
  LogOut,
  Download,
  Users,
  ChevronRight,
  ChevronLeft,
  CircleHelp,
  CheckCircle2,
  Medal,
  RefreshCw,
  Pencil,
  Link2,
  Clock3,
  BookOpen,
  Bookmark,
  NotebookPen,
  Gift,
  Upload,
  Award,
  LoaderCircle,
  Star as StarIcon,
} from "lucide-react";
import { Avatar, Flame, Star, Chest, Cat, Plant } from "./pixels";
import {
  dayReport,
  streak,
  dateKey,
  formatDate,
  moveDay,
  weekDays,
  weekly,
  modes,
  subjects,
  starter,
  avatarDays,
  unfinished,
} from "../lib/study";
import type { Student, Task, View, Post, Action } from "../lib/study";
import { certificate, compress } from "./files";
import { WriteQueue } from "../lib/queue";

const pages = [
  { title: "Dashboard", icon: LayoutDashboard },
  { title: "Study wall", icon: Images },
  { title: "Duel", icon: Swords },
  { title: "Rewards", icon: Trophy },
];
const rewards = [
  [1, "First spark", "Your first streak badge"],
  [3, "On a roll", "Three days in a row"],
  [7, "Week warrior", "Unlock the berry avatar"],
  [14, "Fortnight focus", "Silver focus badge"],
  [30, "Study pro", "Unlock the leaf avatar"],
  [50, "Halfway hero", "Golden star badge"],
  [75, "Unstoppable", "Diamond focus badge"],
  [100, "Century club", "Golden avatar & personal certificate"],
] as const;
function two(n: number) {
  return String(n).padStart(2, "0");
}
function duration(min: number) {
  return min < 60
    ? min + " min"
    : Math.floor(min / 60) + "h" + (min % 60 ? " " + (min % 60) + "m" : "");
}
function timeOfDay(now: number) {
  const h = new Date(now + 19800000).getUTCHours();
  return h < 5 ? "Hey" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
function postTime(t: number, today: string) {
  return (
    (dateKey(t) === today ? "Today" : formatDate(dateKey(t), { day: "numeric", month: "short" })) +
    " · " +
    new Date(t).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    })
  );
}
function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="modalBody">
        <div className="between modalTop">
          <h2>{title}</h2>
          <button className="iconbtn" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function JoinPrompt({ open }: { open: () => void }) {
  return (
    <div className="inviteEmpty">
      <div className="faces">
        <Avatar size={48} />
        <Avatar size={48} id={1} />
      </div>
      <div>
        <b>Study with a buddy</b>
        <p>Compare XP and cheer each other on.</p>
      </div>
      <button className="soft" onClick={open}>
        <UserPlus />
        Add buddy
      </button>
    </div>
  );
}
function Week({ student, today, dates }: { student: Student; today: string; dates: string[] }) {
  return (
    <div className="week">
      {dates.map((d, i) => (
        <div key={d} className={d === today ? "isToday" : ""}>
          <span>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</span>
          <div className={dayReport(student.days[d]).active ? "activeDay" : ""}>
            {dayReport(student.days[d]).active ? <Check /> : Number(d.slice(8))}
          </div>
        </div>
      ))}
    </div>
  );
}
function PostCard({
  post,
  author,
  today,
  full,
  base,
  zoom,
  remove,
  like,
}: {
  post: Post;
  author: Student;
  today: string;
  full: boolean;
  base: string;
  zoom: () => void;
  remove: () => void;
  like: () => void;
}) {
  return (
    <article className="panel post">
      <div className="between">
        <div className="flex">
          <Avatar id={author.avatar} size={38} />
          <div>
            <b>{author.name}</b>
            <small>{postTime(post.at, today)}</small>
          </div>
        </div>
        {post.mine && (
          <button className="iconbtn" onClick={remove} aria-label="Delete photo">
            <Trash2 size={18} />
          </button>
        )}
      </div>
      {full ? (
        <div className="fullPhoto">
          <img
            src={base + "&photo=" + post.id}
            alt={post.caption || "Study proof by " + author.name}
          />
        </div>
      ) : (
        <button className="postPhoto" onClick={zoom} aria-label="Open photo">
          <img
            src={base + "&photo=" + post.id}
            alt={post.caption || "Study proof by " + author.name}
          />
        </button>
      )}
      <div className="between">
        <p>{post.caption}</p>
        <button
          className={"like " + (post.liked ? "liked" : "")}
          disabled={post.mine}
          onClick={like}
          aria-label={post.mine ? "Buddy reactions" : post.liked ? "Remove heart" : "Send a heart"}
        >
          <Heart fill={post.liked ? "currentColor" : "none"} />
          {+post.liked}
        </button>
      </div>
    </article>
  );
}
function CertificatePreview({ name }: { name: string }) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true,
      url = "";
    setSrc("");
    setFailed(false);
    document.fonts.ready
      .then(() => certificate(name))
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [name]);
  if (failed)
    return <p role="alert">Couldn’t create your certificate. Close this window and try again.</p>;
  if (!src) return <p role="status">Preparing your certificate…</p>;
  return (
    <>
      <img className="certificate" alt={"100 days of study certificate for " + name} src={src} />
      <div className="modalActions certActions">
        <p className="text">On mobile, you can also press and hold the image to save it.</p>
        <a className="primary" href={src} download="DuoDesk-100-days.png">
          <Download />
          Download PNG
        </a>
      </div>
    </>
  );
}
type ModalName =
  | "bookmark"
  | "carry"
  | "certificate"
  | ""
  | "task"
  | "clock"
  | "settings"
  | "buddy"
  | "share"
  | "calendar"
  | "photo"
  | "delete"
  | "alerts"
  | "points"
  | "wish"
  | "unlink"
  | "reset"
  | "buddyDay"
  | "removeAccount"
  | "flagBuddy";
const networkError = "Can’t reach your desk. Check your connection and retry.";
export default function Desk({ signOut, seat }: { signOut: () => void; seat: string }) {
  const [data, setData] = useState<View | null>(null);
  const [pending, setPending] = useState(false);
  const [waiting, setWaiting] = useState<Record<string, { done: boolean }>>({});
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const [dark, setDark] = useState(false);
  const [modal, setModal] = useState<ModalName>("");
  const [stamp, setStamp] = useState(0);
  const [week, setWeek] = useState(0);
  const [day, setDay] = useState("");
  const [taskDate, setTaskDate] = useState("");
  const [editing, setEditing] = useState<Task | null>(null);
  const [selected, setSelected] = useState(0);
  const [mode, setMode] = useState(0);
  const [photo, setPhoto] = useState<Post | null>(null);
  const [file, setFile] = useState<Blob | null>(null);
  const [imageSrc, setImageSrc] = useState("");
  const [processing, setProcessing] = useState(false);
  const [how, setHow] = useState(0);
  const [filter, setFilter] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [invite, setInvite] = useState("");
  const [subject, setSubject] = useState("");

  const writes = useRef(new WriteQueue()),
    version = useRef(0),
    skew = useRef(0),
    prev = useRef<View | null>(null);
  const countRef = useRef(12),
    side = useRef(false),
    endAck = useRef(0),
    toaster = useRef(0);
  const notify = useCallback((message: string) => {
    setToast(message);
    clearTimeout(toaster.current);
    toaster.current = window.setTimeout(() => setToast(""), 3200);
  }, []);
  const requestDesk = useCallback(
    async (action?: Action | FormData, switchSide?: boolean) => {
      const num = ++version.current;
      let guest = switchSide ?? side.current;
      const controller = new AbortController();
      const abort = window.setTimeout(
        () => controller.abort(),
        action instanceof FormData ? 45000 : 15000,
      );
      try {
        for (let i = 0; i < 2; i++) {
          const url = "/api/desk?as=" + (guest ? "buddy" : "main") + "&count=" + countRef.current;
          const isFile = action instanceof FormData;
          const res = await fetch(url, {
            signal: controller.signal,
            headers: { "X-Seat": seat },
            cache: "no-store",
            ...(action
              ? {
                  method: "POST",
                  headers: isFile
                    ? { "X-DuoDesk": "1", "X-Seat": seat }
                    : { "X-DuoDesk": "1", "X-Seat": seat, "Content-Type": "application/json" },
                  body: isFile ? action : JSON.stringify(action),
                }
              : {}),
          });
          if (res.status === 401 || res.status === 409) {
            location.reload();
            return false;
          }
          if (!res.ok && guest && res.status === 400 && !action) {
            guest = false;
            continue;
          }
          const state = (await res.json()) as View & { error?: string };
          if (!res.ok) throw new Error(state.error || networkError);
          if (num !== version.current) return false;
          if (
            prev.current &&
            (prev.current.guest !== state.guest || prev.current.pair !== state.pair)
          ) {
            setModal("");
            setPhoto(null);
            setFile(null);
            setMode(0);
            setWaiting({});
          }
          const last = prev.current;
          if (
            last &&
            last.guest === state.guest &&
            last.me.clock?.end &&
            last.me.clock.end <= state.now &&
            !state.me.clock
          )
            notify(
              last.me.clock.kind === 0
                ? "Focus complete! Minutes added to your day."
                : "Break complete. Ready to focus?",
            );
          prev.current = state;
          side.current = guest;
          try {
            sessionStorage.setItem("deskSide", guest ? "buddy" : "main");
          } catch {}
          skew.current = state.now - Date.now();
          setStamp(state.now);
          setData(state);
          setError("");
          return true;
        }
      } catch (e) {
        if (num === version.current)
          setError(
            e instanceof Error && !["AbortError", "SyntaxError", "TypeError"].includes(e.name)
              ? e.message
              : networkError,
          );
      } finally {
        clearTimeout(abort);
      }
      return false;
    },
    [notify, seat],
  );
  const sync = useCallback(
    async (action?: Action | FormData, switchSide?: boolean) => {
      const queue = writes.current;
      if (!action && switchSide === undefined) return queue.busy ? false : requestDesk();
      if (queue.busy && (!(action && "action" in action) || action.action !== "toggle"))
        return false;
      setPending(true);
      try {
        return await queue.enqueue(() => requestDesk(action, switchSide));
      } finally {
        if (!queue.busy) setPending(false);
      }
    },
    [requestDesk],
  );
  useEffect(() => {
    try {
      side.current = false;
      setDark(localStorage.getItem("duoTheme") === "night");
    } catch {}
    const fragment = new URLSearchParams(location.hash.slice(1)).get("join");
    if (fragment) {
      setInvite(fragment);
      setHow(1);
      setModal("buddy");
      history.replaceState(null, "", location.pathname);
    }
    void sync();
    const refresh = () => {
      if (!document.hidden) void sync();
    };
    const timer = window.setInterval(refresh, 60000);
    const tick = window.setInterval(() => {
      const now = Date.now() + skew.current;
      const last = prev.current;
      const end = last?.me.clock?.end || 0;
      if (last?.me.clock || last?.buddy?.clock) setStamp(now);
      if (
        !writes.current.busy &&
        ((end && now >= end && endAck.current !== end) ||
          (last && dateKey(now) !== last.today && endAck.current !== -1))
      ) {
        endAck.current = end && now >= end ? end : -1;
        void sync();
      }
    }, 500);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [sync]);
  useEffect(() => {
    if (!file) {
      setImageSrc("");
      return;
    }
    const url = URL.createObjectURL(file);
    setImageSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const notice = useAlerts(data, seat, skew.current);
  const today = data?.today || "2000-01-01";
  const me = data?.me || starter("Student", today);
  const buddy = data?.buddy || null;
  const c = me.clock;
  const kind = c?.kind ?? mode;
  const secs = c
    ? Math.max(0, Math.ceil((c.end ? c.end - stamp : c.left) / 1000))
    : me.durations[mode] * 60;
  const tasks = (me.days[today]?.tasks || []).map((t) =>
    waiting[t.id] ? { ...t, done: waiting[t.id].done } : t,
  );
  async function toggleTask(t: Task) {
    const intent = { done: !t.done };
    setWaiting((old) => ({ ...old, [t.id]: intent }));
    const ok = await sync({ action: "toggle", id: t.id, done: intent.done, day: today });
    setWaiting((old) => {
      if (old[t.id] !== intent) return old;
      const next = { ...old };
      delete next[t.id];
      return next;
    });
    if (ok && intent.done && !writes.current.busy) {
      const report = dayReport(prev.current?.me.days[today]);
      notify(
        report.done === 1 && !report.mins
          ? "Streak updated! Your day counts."
          : report.done <= 5
            ? "Task complete! +10 XP"
            : "Task complete!",
      );
    }
  }
  const stats = dayReport(me.days[today]);
  const { best, current } = streak(me, today);
  const dates = weekDays(today, week);
  const a = weekly(me, dates),
    b = buddy && weekly(buddy, dates);
  const posts = data?.posts || [];
  const filtered = posts.filter((p) => filter === 0 || (filter === 1 ? p.mine : !p.mine));
  const base = "/api/desk?as=" + (data?.guest ? "buddy" : "main");
  const close = () => {
    if (!writes.current.busy) {
      setModal("");
      setConfirm(false);
      setFile(null);
      setError("");
    }
  };
  const open = (which: ModalName) => {
    setConfirm(false);
    setError("");
    setModal(which);
  };
  function go(index: number) {
    setPage(index);
    setTab(0);
    setFilter(0);
    setWeek(0);
    close();
    window.scrollTo(0, 0);
  }
  function jump(i: number, n = 0) {
    go(i);
    setTab(n);
  }
  function addBuddy() {
    setHow(0);
    open("buddy");
  }
  function openTask(task: Task | null = null, d = today) {
    setTaskDate(d);
    setEditing(task);
    setSubject(task?.subject || "DSA");
    open("task");
  }
  function openSettings() {
    setSelected(me.avatar);
    open("settings");
  }
  function toggleTheme() {
    setDark(!dark);
    try {
      localStorage.setItem("duoTheme", !dark ? "night" : "light");
    } catch {}
  }
  async function save(action: Action | FormData, message: string) {
    if (await sync(action)) {
      close();
      notify(message);
      return true;
    }
    return false;
  }
  function loadMore() {
    countRef.current += 12;
    void sync();
  }
  const showPost = (post: Post, full = false) => (
    <PostCard
      key={post.id}
      post={post}
      author={post.mine ? me : buddy || me}
      today={today}
      base={base}
      full={full}
      zoom={() => {
        setPhoto(post);
        open("photo");
      }}
      remove={() => {
        setPhoto(post);
        open("delete");
      }}
      like={() => void sync({ action: "heart", id: post.id, liked: !post.liked })}
    />
  );
  if (!data && error)
    return (
      <div className="loading">
        <img width="58" src="/favicon.svg" alt="DuoDesk" />
        <h2>Let’s get your desk back</h2>
        <p>{error}</p>
        <button className="primary" onClick={() => sync()}>
          <RefreshCw />
          Retry
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="loading">
        <img width="62" src="/favicon.svg" alt="" />
        <b>DuoDesk</b>
        <LoaderCircle className="spin" aria-label="Loading your desk" />
      </div>
    );
  const pair = data.pair;
  const camp = { data, pending, send: (a: Action, msg: string) => save({ ...a, pair }, msg) };
  const buddyName = buddy?.name || "Buddy";
  const yourXp = a.xp,
    theirXp = b?.xp || 0;
  const next = rewards.find((r) => r[0] > best);
  const title =
    page === 0
      ? timeOfDay(stamp) + ", " + me.name + "!"
      : [
          "",
          "Study wall",
          ["Weekly duel", "Study battles", "Photo review", "Buddy viva", "Revision"][tab],
          "Rewards",
        ][page];
  const otherFocus = buddy?.clock?.kind === 0 && buddy.clock.end > stamp;
  const tomorrow = moveDay(today, 1);
  const leftovers = unfinished(me, today);
  const dayChosen = day || today;
  const board = (
    <div className="scoreBoard">
      {[me, buddy].map(
        (member, i) =>
          member && (
            <div key={i} className="player">
              <div className="flex">
                <Avatar id={member.avatar} size={48} />
                <div className="playerName">
                  <b>
                    {member.name}
                    {!i ? " (you)" : ""}
                  </b>
                  <small>
                    {duration((i ? b! : a).mins)} focused · {(i ? b! : a).done}{" "}
                    {(i ? b! : a).done === 1 ? "task" : "tasks"}
                  </small>
                </div>
                <strong>{(i ? b! : a).xp} XP</strong>
              </div>
              <div className="scoreLine">
                <div
                  style={{
                    width: (100 * (i ? theirXp : yourXp)) / Math.max(theirXp, yourXp, 1) + "%",
                  }}
                />
              </div>
            </div>
          ),
      )}
      <p className="lead">
        {yourXp === theirXp
          ? "You’re tied!"
          : (yourXp > theirXp ? "You lead" : buddyName + " leads") +
            " by " +
            Math.abs(yourXp - theirXp) +
            " XP"}
      </p>
    </div>
  );
  const calendar = (person: Student) => (
    <>
      <Week student={person} today={today} dates={weekDays(today)} />
      <div className="summary">
        <span>
          <b>{streak(person, today).current}</b>Day streak
        </span>
        <span>
          <b>{dayReport(person.days[today]).done}</b>Tasks today
        </span>
        <span>
          <b>{duration(dayReport(person.days[today]).mins)}</b>Focus today
        </span>
      </div>
    </>
  );
  const blankWall = (
    <div className="wallBlank">
      <div className="wallGraphic">
        <Images size={30} />
        <Star size={22} />
      </div>
      <p>{filter ? "No photos in this view yet." : "Notebook, whiteboard or lab file?"}</p>
      <button className="soft" onClick={() => open("share")}>
        <Camera />
        Share photo
      </button>
    </div>
  );
  const retry = error && (
    <div className="error" role="alert">
      {error}
      <button onClick={() => setError("")} aria-label="Dismiss">
        <X size={17} />
      </button>
    </div>
  );
  return (
    <div className={"app" + (dark ? " dark" : "")}>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => go(0)} aria-label="DuoDesk home">
            <img width="39" height="35" src="/favicon.svg" alt="" />
            DuoDesk
          </button>
          <nav aria-label="Main navigation">
            {pages.map(({ title, icon: Icon }, i) => (
              <button
                key={i}
                className={i === page ? "active" : ""}
                aria-current={i === page ? "page" : undefined}
                onClick={() => go(i)}
              >
                <Icon />
                {title}
              </button>
            ))}
          </nav>
          <div className="account">
            <button
              className="iconbtn bell"
              aria-label="Study reminders"
              onClick={() => open("alerts")}
            >
              <Bell />
              {notice.items.length > 0 && <span>{notice.items.length}</span>}
            </button>
            <button
              className="iconbtn theme"
              aria-label={dark ? "Light mode" : "Dark mode"}
              onClick={toggleTheme}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <span className="divider" />
            <button
              className="profile"
              aria-label="Profile and buddy settings"
              onClick={openSettings}
            >
              <Avatar id={me.avatar} size={38} />
              <span>{me.name}</span>
              <ChevronDown size={17} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {!modal && retry}
        <section className="heading">
          <h1>
            {title}
            {page === 0 && <Star size={33} />}
          </h1>
          <div className="actions">
            {page === 0 && (
              <button
                className="date"
                aria-label={formatDate(today)}
                onClick={() => {
                  setDay(today);
                  open("calendar");
                }}
              >
                <CalendarDays />
                <span>{formatDate(today)}</span>
              </button>
            )}
            {page < 2 && (
              <button className="primary" onClick={() => open("share")}>
                <Camera />
                Share photo
              </button>
            )}
            {page === 2 && (
              <button className="outline" onClick={() => open("points")}>
                <CircleHelp />
                XP rules
              </button>
            )}
            {page === 3 && (
              <button className="outline" onClick={() => open("wish")}>
                <Gift />
                {me.wish ? "Edit reward" : "Set a reward"}
              </button>
            )}
          </div>
        </section>
        {page === 0 && (
          <>
            <section className="hero">
              <div className="heroText">
                <div className="eyebrow">
                  <Flag size={16} fill="currentColor" />
                  100-day challenge
                </div>
                <h2 className={current >= 100 ? "century" : ""}>
                  <Flame size={39} />
                  {current}-day streak
                </h2>
                <button
                  className="progress"
                  aria-label="View challenge rewards"
                  onClick={() => go(3)}
                >
                  <div className="track">
                    <div style={{ width: Math.min(100, current) + "%" }} />
                  </div>
                  <span>{Math.min(100, current)}/100</span>
                  <Chest size={46} />
                </button>
                <p>
                  {current >= 100
                    ? "100 din poore! Certificate Rewards mein hai."
                    : stats.active
                      ? "Aaj ki streak pakki. Kal phir milte hain."
                      : current
                        ? "Ek task ya focus session se streak jaari rahegi."
                        : "Ek task ya focus session poora karo. Bas, day 1!"}
                </p>
              </div>
            </section>
            <Shortcuts data={data} jump={(n) => jump(2, n)} />
            <div className="layout">
              <section className="panel taskCard">
                <div className="between cardtitle">
                  <h2>
                    <ListChecks />
                    <span className="inkTitle">Aaj ka plan</span>
                    <small className="pill">
                      {stats.done}/{tasks.length}
                    </small>
                  </h2>
                  <button className="soft" onClick={() => openTask()}>
                    <Plus />
                    Add task
                  </button>
                </div>
                {leftovers.length > 0 && (
                  <button className="carryNote" onClick={() => open("carry")}>
                    <RotateCcw size={16} />
                    {leftovers.length} left from yesterday <b>Review</b>
                  </button>
                )}
                <div className="tasks">
                  {tasks.map((t) => (
                    <div className={"task" + (t.done ? " done" : "")} key={t.id}>
                      <button
                        className="checkTask"
                        role="checkbox"
                        aria-checked={t.done}
                        disabled={
                          !!me.days[today]?.verified?.includes(t.id) ||
                          me.lab?.proofs.some((p) => p.task === t.id && p.status === "pending")
                        }
                        onClick={() => void toggleTask(t)}
                      >
                        <span className="check">{t.done && <Check />}</span>
                        <span>
                          {t.title}
                          {!!t.questions && " · " + t.questions + " Q"}
                          {me.days[today]?.verified?.includes(t.id)
                            ? " · Verified"
                            : me.lab?.proofs.some((p) => p.task === t.id && p.status === "pending")
                              ? " · In review"
                              : ""}
                        </span>
                      </button>
                      <span className={"tag color" + Math.max(0, subjects.indexOf(t.subject))}>
                        {t.subject}
                      </span>
                      <button
                        className="iconbtn more"
                        onClick={() =>
                          me.days[today]?.verified?.includes(t.id)
                            ? notify("This verified task is locked")
                            : me.lab?.proofs.some((p) => p.task === t.id && p.status === "pending")
                              ? jump(2, 2)
                              : openTask(t)
                        }
                        aria-label={"Edit " + t.title}
                      >
                        <Ellipsis />
                      </button>
                    </div>
                  ))}
                  {!tasks.length && (
                    <div className="empty">
                      <ListChecks size={32} />
                      <b>Aaj kya padhna hai?</b>
                      <button className="soft" onClick={() => openTask()}>
                        <Plus />
                        Plan your first task
                      </button>
                    </div>
                  )}
                </div>
                {me.bookmark && (
                  <button className="savedMark" onClick={() => open("bookmark")}>
                    <NotebookPen size={16} />
                    <span>{me.bookmark}</span>
                  </button>
                )}
                <div className="between taskFoot">
                  <button
                    className="markTab"
                    onClick={() => open("bookmark")}
                    title={me.bookmark || "Save your place for tomorrow"}
                  >
                    <Bookmark fill={me.bookmark ? "currentColor" : "none"} />
                    {me.bookmark ? "Last stop" : "Leave a note"}
                  </button>
                  <button
                    className="link"
                    onClick={() => {
                      setDay(tomorrow);
                      open("calendar");
                    }}
                  >
                    <CalendarDays />
                    Plan tomorrow
                  </button>
                </div>
              </section>
              <section className="panel timerCard">
                <div className="between cardtitle">
                  <h2>
                    <Timer />
                    Focus timer
                  </h2>
                  <button
                    className="iconbtn"
                    aria-label="Timer settings"
                    onClick={() => open("clock")}
                  >
                    <Settings2 />
                  </button>
                </div>
                <div className="segments">
                  {modes.map((m, i) => (
                    <button
                      key={m}
                      disabled={!!c && kind !== i}
                      className={kind === i ? "chosen" : ""}
                      onClick={() => setMode(i)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="timerDisplay">
                  <div className="plant">
                    <Plant />
                  </div>
                  <strong role="timer">
                    {two(Math.floor(secs / 60))}:{two(secs % 60)}
                  </strong>
                  <div className="cat">
                    <Cat />
                  </div>
                </div>
                <div className="timerButtons">
                  <button
                    className="primary"
                    onClick={() =>
                      sync({ action: c ? (c.end ? "pause" : "resume") : "start", kind })
                    }
                  >
                    {c?.end ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                    {c ? (c.end ? "Pause" : "Resume") : kind === 0 ? "Start focus" : "Start break"}
                  </button>
                  <button
                    className="outline reset"
                    aria-label="Reset timer"
                    onClick={() => {
                      if (c) open("reset");
                      else {
                        setMode(0);
                        notify("Focus timer reset");
                      }
                    }}
                  >
                    <RotateCcw />
                  </button>
                </div>
                <div className="timeFoot">
                  <Clock3 />
                  {duration(stats.mins)} focused today
                </div>
              </section>
              <section className="panel duelCard">
                <div className="between cardtitle">
                  <h2>
                    <Swords />
                    Weekly duel
                  </h2>
                  <button className="link" onClick={() => go(2)}>
                    View duel
                    <ChevronRight />
                  </button>
                </div>
                {buddy ? board : <JoinPrompt open={addBuddy} />}
              </section>
              <section className="panel miniWall">
                <div className="between cardtitle">
                  <h2>
                    <Images />
                    Study wall
                  </h2>
                  <button className="link" onClick={() => go(1)}>
                    See all
                    <ChevronRight />
                  </button>
                </div>
                {posts.length ? (
                  <div className="thumbnails">
                    {posts.slice(0, 3).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setPhoto(p);
                          open("photo");
                        }}
                      >
                        <img src={base + "&photo=" + p.id} alt={p.caption || "Study photo"} />
                      </button>
                    ))}
                  </div>
                ) : (
                  blankWall
                )}
              </section>
            </div>
          </>
        )}
        {page === 1 && (
          <>
            <div className="between wallBar">
              <div className="segments">
                {["All", "Mine", buddyName].map((label, i) => (
                  <button
                    key={i}
                    className={filter === i ? "chosen" : ""}
                    onClick={() => setFilter(i)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button className="link" onClick={addBuddy}>
                {buddy ? (
                  <>
                    <Users />
                    Buddy settings
                  </>
                ) : (
                  <>
                    <UserPlus />
                    Add buddy
                  </>
                )}
              </button>
            </div>
            <p className="secondary">
              <Lock size={16} />
              {buddy
                ? "You and " + buddy.name + " can see new photos shared during this pairing."
                : "Solo photos stay private. Pair first to share new photos."}
            </p>
            {filtered.length ? (
              <div className="postGrid">{filtered.map((p) => showPost(p))}</div>
            ) : (
              <section className="panel wallEmpty">{blankWall}</section>
            )}
            {data.more && (
              <button className="outline load" onClick={loadMore}>
                Load older posts
              </button>
            )}
          </>
        )}
        {page === 2 && (
          <PairHub
            key={pair || "solo"}
            {...camp}
            tab={tab}
            onTab={setTab}
            refresh={() => void sync()}
            connect={addBuddy}
            upload={() => open("share")}
            add={() => go(0)}
          />
        )}
        {page === 2 && tab === 0 && (
          <>
            <div className="between duelBar">
              <div className="flex">
                <button
                  className="outline smallBtn"
                  aria-label="Previous week"
                  onClick={() => setWeek(week - 1)}
                >
                  <ChevronLeft />
                </button>
                <b>
                  {formatDate(dates[0], { day: "numeric", month: "short" })} –{" "}
                  {formatDate(dates[6], { day: "numeric", month: "short", year: "numeric" })}
                </b>
                <button
                  className="outline smallBtn"
                  aria-label="Next week"
                  disabled={week === 0}
                  onClick={() => setWeek(week + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
              <button className="link" onClick={addBuddy}>
                <Users />
                {buddy ? "Manage buddy" : "Add buddy"}
              </button>
            </div>
            <div className="layout battle">
              <div className="panel">
                <div className="cardtitle">
                  <h2>
                    <Swords />
                    Scoreboard
                  </h2>
                </div>
                {buddy ? board : <JoinPrompt open={addBuddy} />}
              </div>
              <div className="panel">
                <div className="cardtitle">
                  <h2>
                    <Trophy />
                    How to earn XP
                  </h2>
                </div>
                <div className="points">
                  <p>
                    Completed task <b>10 XP</b>
                  </p>
                  <p>
                    Minute of focus <b>1 XP</b>
                  </p>
                  <p>
                    Verified task <b>+5 XP</b>
                  </p>
                  <p>
                    Correct viva answer <b>5 XP</b>
                  </p>
                </div>
                <p className="text">
                  Daily limit · 5 tasks, 120 focus minutes, 3 approved photos and 3 correct viva
                  answers (200 XP). A new duel starts Monday at midnight IST.
                </p>
              </div>
              {[me, buddy].map(
                (s, i) =>
                  s && (
                    <div key={i} className="panel">
                      <div className="between cardtitle">
                        <h2>
                          <Avatar id={s.avatar} size={40} />
                          {s.name}
                          {i ? "" : " (you)"}
                        </h2>
                        <strong className="fire">
                          <Flame size={20} />
                          {streak(s, today).current}
                        </strong>
                      </div>
                      {i === 1 && otherFocus && (
                        <p className="focusNote">
                          <Timer size={18} />
                          Focusing now · {Math.ceil((s.clock!.end - stamp) / 60000)} min left
                        </p>
                      )}
                      <Week student={s} today={today} dates={dates} />
                      <div className="summary">
                        <span>
                          <b>{(i ? b! : a).active}/7</b>Days studied
                        </span>
                        <span>
                          <b>{(i ? b! : a).done}</b>Tasks
                        </span>
                        <span>
                          <b>{duration((i ? b! : a).mins)}</b>Focus
                        </span>
                      </div>
                      {week === 0 && (
                        <button
                          className="soft"
                          onClick={() => {
                            setDay(today);
                            open(i ? "buddyDay" : "calendar");
                          }}
                        >
                          <ListChecks />
                          Today’s list
                        </button>
                      )}
                    </div>
                  ),
              )}
            </div>
          </>
        )}
        {page === 3 && (
          <>
            <section className="hero rewardsHero">
              <div className="heroText">
                <div className="eyebrow">
                  <Trophy size={17} />
                  100-day challenge
                </div>
                <h2>
                  <Flame size={38} />
                  Best: {best} {best === 1 ? "day" : "days"}
                </h2>
                <p>
                  {next
                    ? next[0] -
                      current +
                      " more " +
                      (next[0] - current === 1 ? "day" : "days") +
                      " to unlock " +
                      next[1] +
                      "."
                    : "All digital badges unlocked!"}
                </p>
                {best >= 100 && (
                  <button className="primary" onClick={() => open("certificate")}>
                    <Download />
                    Get certificate
                  </button>
                )}
              </div>
            </section>
            <Journey {...camp} />
            <button className="panel between rewardGoal" onClick={() => open("wish")}>
              <div className="flex">
                <Chest size={55} />
                <div>
                  <b>{best >= 100 ? "Your personal reward" : "Your day 100 reward"}</b>
                  <p>{me.wish || "Choose something to look forward to."}</p>
                </div>
              </div>
              <Pencil size={19} />
            </button>
            <div className="between milestoneTitle">
              <h2>Streak milestones</h2>
              <span>
                {rewards.filter(([n]) => n <= best).length} of {rewards.length} unlocked
              </span>
            </div>
            <div className="rewardList">
              {rewards.map(([n, label, desc], i) => {
                const got = best >= n;
                const Icon = [Flame, StarIcon, Medal, Award, BookOpen, StarIcon, Trophy, Chest][i];
                return (
                  <div key={n} className={"panel reward" + (got ? " got" : "")}>
                    <div className="between">
                      <div className="prize">
                        {avatarDays.includes(n) ? (
                          <Avatar size={44} id={avatarDays.indexOf(n)} />
                        ) : (
                          <Icon size={34} />
                        )}
                      </div>
                      {got ? <CheckCircle2 size={19} /> : <Lock size={18} />}
                    </div>
                    <small>Day {n}</small>
                    <h3>{label}</h3>
                    <p>{desc}</p>
                    {got && avatarDays.includes(n) && (
                      <button
                        className="link"
                        onClick={() => {
                          setSelected(avatarDays.indexOf(n));
                          open("settings");
                        }}
                      >
                        Use avatar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text note">
              Finish one task or a focus session each day. Missing a day resets your current streak.
              Your best streak keeps past milestones unlocked. Days follow Indian Standard Time.
            </p>
          </>
        )}
      </main>
      {toast && !modal && (
        <div role="status" className="toast">
          <CheckCircle2 />
          {toast}
        </div>
      )}
      {pending && (
        <div className="saving" role="status" aria-label="Saving">
          <LoaderCircle size={18} className="spin" />
        </div>
      )}
      {modal === "certificate" && best >= 100 && (
        <Modal title="Your 100-day certificate" close={close} wide>
          <CertificatePreview name={me.name} />
        </Modal>
      )}
      {modal === "bookmark" && (
        <Modal title="Kahan tak padha?" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const text = String(new FormData(e.currentTarget).get("bookmark") || "");
              void save(
                { action: "bookmark", text },
                text.trim() ? "Saved your place" : "Note cleared",
              );
            }}
          >
            <p className="text">
              Leave yourself a line for the next session. Only this profile sees it.
            </p>
            <label className="paperNote">
              Pick up from here
              <textarea
                rows={4}
                name="bookmark"
                maxLength={240}
                defaultValue={me.bookmark || ""}
                placeholder="Binary search, page 42. Dry-run the last example once more."
              />
            </label>
            {retry}
            <div className="modalActions">
              {me.bookmark && (
                <button
                  type="button"
                  className="outline"
                  onClick={() => save({ action: "bookmark", text: "" }, "Note cleared")}
                >
                  Clear note
                </button>
              )}
              <button disabled={pending} className="primary">
                Save note
              </button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "carry" && (
        <Modal title="Kal ka pending" close={close}>
          <p className="text">Copy these to today’s list. Yesterday’s score stays the same.</p>
          {leftovers.map((t) => (
            <div key={t.id} className="record">
              <BookOpen size={17} />
              {t.title}
            </div>
          ))}
          {retry}
          <div className="modalActions">
            <button onClick={close} className="outline">
              Later
            </button>
            <button
              className="primary"
              disabled={!leftovers.length || pending}
              onClick={() => save({ action: "carry", day: today }, "Added to today’s list")}
            >
              Copy to today
            </button>
          </div>
        </Modal>
      )}
      {modal === "task" && (
        <Modal title={editing ? "Edit task" : "Add task"} close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void save(
                {
                  action: editing ? "edit" : "add",
                  day: taskDate,
                  id: editing?.id,
                  title: f.get("title"),
                  questions: Number(f.get("questions") || 0),
                  subject,
                },
                editing ? "Task saved" : taskDate === today ? "Task added" : "Planned for tomorrow",
              );
            }}
          >
            <label>
              Task
              <input
                autoFocus
                required
                maxLength={90}
                name="title"
                placeholder="e.g. Practice binary search"
                defaultValue={editing?.title}
              />
            </label>
            <label>
              Subject
              <input
                required
                maxLength={16}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Type your subject"
              />
            </label>
            <div className="chips">
              {subjects.map((s, i) => (
                <button
                  type="button"
                  key={s}
                  className={"tag color" + i + (subject === s ? " selected" : "")}
                  onClick={() => setSubject(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            <label className="rowLabel">
              Questions solved (optional)
              <input
                aria-label="Questions solved"
                type="number"
                min={0}
                max={100}
                name="questions"
                placeholder="0"
                defaultValue={editing?.questions || ""}
              />
            </label>
            {!editing && (
              <div className="segments">
                {[today, tomorrow].map((d, i) => (
                  <button
                    type="button"
                    key={d}
                    className={taskDate === d ? "chosen" : ""}
                    onClick={() => setTaskDate(d)}
                  >
                    {i ? "Tomorrow" : "Today"}
                  </button>
                ))}
              </div>
            )}
            {retry}
            <div className="modalActions">
              {editing && (
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    if (confirm)
                      void save(
                        { action: "remove", id: editing.id, day: taskDate },
                        "Task removed",
                      );
                    else setConfirm(true);
                  }}
                >
                  <Trash2 />
                  {confirm ? "Confirm delete" : "Delete"}
                </button>
              )}
              <button className="primary" disabled={pending}>
                {editing ? "Save changes" : "Add task"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "clock" && (
        <Modal title="Timer settings" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void save(
                { action: "times", durations: modes.map((m) => Number(f.get(m))) },
                "Timer settings saved",
              );
            }}
          >
            <p className="text">
              {c
                ? "Finish or reset the current timer before editing."
                : "Set your session lengths in minutes. Completed focus sessions add to your streak and XP."}
            </p>
            {modes.map((m, i) => (
              <label className="rowLabel" key={m}>
                {m}
                <input
                  required
                  disabled={!!c}
                  type="number"
                  min={i ? 1 : 5}
                  max={i ? 45 : 120}
                  name={m}
                  defaultValue={me.durations[i]}
                />
              </label>
            ))}
            {retry}
            <button className="primary" disabled={!!c || pending}>
              Save settings
            </button>
          </form>
        </Modal>
      )}
      {modal === "reset" && (
        <Modal title="Reset this timer?" close={close}>
          <p className="text">
            Time from this unfinished session won’t count towards today’s focus.
          </p>
          {retry}
          <div className="modalActions">
            <button className="outline" onClick={close}>
              Keep timer
            </button>
            <button className="primary" onClick={() => save({ action: "reset" }, "Timer reset")}>
              Reset timer
            </button>
          </div>
        </Modal>
      )}
      {modal === "settings" && (
        <Modal title="Your profile" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save(
                {
                  action: "profile",
                  name: new FormData(e.currentTarget).get("name"),
                  avatar: selected,
                },
                "Profile updated",
              );
            }}
          >
            <label>
              Display name
              <input required maxLength={24} name="name" defaultValue={me.name} />
            </label>
            <div className="picChoice">
              {avatarDays.map((d, i) => (
                <button
                  disabled={d > best && me.avatar !== i}
                  type="button"
                  key={i}
                  className={selected === i ? "selected" : ""}
                  aria-label={"Avatar " + (i + 1) + (d ? " unlocks on day " + d : "")}
                  onClick={() => setSelected(i)}
                >
                  <Avatar id={i} size={44} />
                  {d > best && me.avatar !== i && (
                    <span>
                      <Lock size={16} />
                    </span>
                  )}
                </button>
              ))}
            </div>
            <p className="text">Earn more avatars on days 7, 30 and 100.</p>
            {retry}
            <button className="primary" disabled={pending}>
              Save profile
            </button>
          </form>
          <div className="settingsList">
            <button onClick={addBuddy}>
              <Users />
              {buddy ? "Manage study buddy" : "Add study buddy"}
              <ChevronRight />
            </button>
            <button
              onClick={() => {
                setDay(today);
                open("calendar");
              }}
            >
              <CalendarDays />
              Study history
              <ChevronRight />
            </button>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.origin + "/");
                  close();
                  notify("App link copied. No invites or keys included.");
                } catch {
                  setError("Copy just the main website address, without any #join code.");
                }
              }}
            >
              <Copy />
              Copy public app link
              <ChevronRight />
            </button>
            <button onClick={() => open("points")}>
              <CircleHelp />
              Streak & XP rules
              <ChevronRight />
            </button>
            <button className="danger" onClick={() => open("removeAccount")}>
              <Trash2 />
              Delete my account
              <ChevronRight />
            </button>
            <button disabled={pending} onClick={signOut}>
              <LogOut /> Sign out <ChevronRight />
            </button>
          </div>
        </Modal>
      )}
      {modal === "buddy" && (
        <Modal title={buddy ? "Your study buddy" : "Add a study buddy"} close={close}>
          {buddy ? (
            <div className="form">
              <div className="buddyName">
                <Avatar id={buddy.avatar} size={55} />
                <h2>{buddy.name}</h2>
                <p>{otherFocus ? "Focusing now" : "Connected"}</p>
              </div>
              <button className="soft" onClick={() => go(2)}>
                <Swords />
                Weekly duel
              </button>
              <button className="danger" onClick={() => open("flagBuddy")}>
                Block or report buddy
              </button>
              {!data.guest && (
                <button className="danger" onClick={() => open("unlink")}>
                  Disconnect buddy
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="segments buddyTabs">
                {["Invite", "Join"].map((h, i) => (
                  <button
                    key={h}
                    className={i === how ? "chosen" : ""}
                    onClick={() => {
                      setError("");
                      setHow(i);
                    }}
                  >
                    {h}
                  </button>
                ))}
              </div>
              {how === 0 && (
                <div className="form">
                  <p className="text">
                    Ask your buddy to sign in with their own access key. Send them this pairing link
                    privately. Keep your own key to yourself.
                  </p>
                  <div className="code">{data.invite.match(/.{1,4}/g)?.join(" ")}</div>
                  <button
                    className="primary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          location.origin + "/#join=" + data.invite,
                        );
                        setConfirm(true);
                      } catch {
                        setError("Copy the code above and share it with the site link.");
                      }
                    }}
                  >
                    <Copy />
                    {confirm ? "Pairing link copied" : "Copy pairing link"}
                  </button>
                  <button
                    className="link center"
                    onClick={async () => {
                      if (await sync({ action: "regenerate" })) setConfirm(false);
                    }}
                  >
                    <RefreshCw />
                    Replace code
                  </button>
                </div>
              )}
              {how === 1 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void save({ action: "join", invite }, "Buddy connected!");
                  }}
                >
                  <label>
                    Buddy’s pairing code
                    <input
                      required
                      value={invite}
                      onChange={(e) => setInvite(e.target.value)}
                      maxLength={40}
                      placeholder="Enter 16-character code"
                    />
                  </label>
                  <button className="primary" disabled={pending}>
                    <Link2 />
                    Connect with buddy
                  </button>
                </form>
              )}
              <p className="privacy">
                <Lock size={17} />
                Share your code only with someone you know. Your buddy sees today’s tasks, study
                stats, focus activity and new photos during this pairing.
              </p>
            </>
          )}
          {retry}
        </Modal>
      )}
      {modal === "flagBuddy" && buddy && (
        <Modal title="Block this buddy?" close={close}>
          <div className="form">
            <p className="text">
              Both options disconnect you and stop this account pairing with you again. Reporting
              also flags the account for review by the operator.
            </p>
            {retry}
            <button
              className="danger"
              disabled={pending}
              onClick={() =>
                save({ action: "report", pair: data.pair }, "Report recorded. Buddy blocked.")
              }
            >
              Report and block
            </button>
            <button
              className="outline"
              disabled={pending}
              onClick={() => save({ action: "block", pair: data.pair }, "Buddy blocked")}
            >
              Block only
            </button>
          </div>
        </Modal>
      )}
      {modal === "removeAccount" && (
        <Modal title="Delete your account?" close={close}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (pending) return;
              setPending(true);
              setError("");
              try {
                const key = new FormData(e.currentTarget).get("key");
                const r = await fetch("/api/delete", {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "X-DuoDesk": "1", "X-Seat": seat },
                  body: JSON.stringify({ key }),
                });
                if (r.ok) {
                  location.replace("/");
                  return;
                }
                setError((await r.json()).error || "Check your login key.");
              } catch {
                setError(networkError);
              } finally {
                setPending(false);
              }
            }}
          >
            <p className="text">
              This permanently removes your study history, photos and sessions from the live
              database. Your buddy keeps their own work. Saved copies and backups can remain.
            </p>
            <label>
              Confirm with your private login key
              <input type="password" name="key" required autoComplete="current-password" />
            </label>
            {retry}
            <div className="modalActions">
              <button type="button" className="outline" onClick={close}>
                Cancel
              </button>
              <button className="danger" disabled={pending}>
                Delete permanently
              </button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "unlink" && (
        <Modal title="Disconnect your buddy?" close={close}>
          <p className="text">
            Your progress stays saved. You’ll stop seeing each other’s tasks and photos. Use a fresh
            code to pair again. Old photos stay private.
          </p>
          {retry}
          <div className="modalActions">
            <button className="outline" onClick={close}>
              Cancel
            </button>
            <button
              className="danger"
              onClick={() => save({ action: "unpair", pair: data.pair }, "Buddy disconnected")}
            >
              Disconnect
            </button>
          </div>
        </Modal>
      )}
      {modal === "alerts" && (
        <Modal title="Study reminders" close={close}>
          <Reminders {...camp} notice={notice} jump={jump} />
          {retry}
        </Modal>
      )}
      {modal === "points" && (
        <Modal title="Streak & XP rules" close={close}>
          <div className="form">
            <p className="text">
              Complete a task or finish a focus session to earn the day. Breaks, photos and viva
              results alone don’t extend your streak. Miss a day and your streak starts over. Your
              best streak stays on your profile.
            </p>
            <div className="points">
              <p>
                Task completed <b>10 XP</b>
              </p>
              <p>
                Focus minute <b>1 XP</b>
              </p>
              <p>
                Verified task <b>+5 XP</b>
              </p>
              <p>
                Correct viva answer <b>5 XP</b>
              </p>
            </div>
            <p className="text">
              Your first 5 completed tasks and 120 minutes of focus each day earn XP. Undoing a task
              removes its credit. Timers count on the day they end. Up to 3 verified tasks and 3
              correct viva answers add 30 XP per day. Total daily cap is 200 XP. Both buddies need
              an active day to grow their friendship streak.
            </p>
            <p className="text">
              Each duel runs from Monday to Sunday. Days reset at midnight IST. Reach 100
              consecutive days to unlock the gold avatar and certificate.
            </p>
            <button className="primary" onClick={() => go(3)}>
              View rewards
            </button>
          </div>
        </Modal>
      )}
      {modal === "wish" && (
        <Modal title="Your day 100 reward" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save(
                { action: "wish", wish: new FormData(e.currentTarget).get("wish") },
                "Reward saved",
              );
            }}
          >
            <p className="text">
              Pick a treat you’ll give yourself after 100 days of studying. DuoDesk also unlocks a
              certificate and a golden avatar.
            </p>
            <label>
              My reward
              <input
                maxLength={100}
                autoFocus
                name="wish"
                defaultValue={me.wish}
                placeholder="A movie night with my buddy"
              />
            </label>
            {retry}
            <button className="primary" disabled={pending}>
              Save reward
            </button>
          </form>
        </Modal>
      )}
      {modal === "share" && (
        <Modal title="Share a study photo" close={close}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!file) return;
              const fd = new FormData(e.currentTarget);
              fd.set("image", file, "study.jpg");
              fd.set("pair", data.pair || "");
              if ((await save(fd, "Photo added to your study wall")) && !(page === 2 && tab === 2))
                go(1);
            }}
          >
            <label className="upload">
              {imageSrc ? (
                <img src={imageSrc} alt="Selected study photo" />
              ) : processing ? (
                <LoaderCircle className="spin" />
              ) : (
                <ImagePlus size={36} />
              )}
              <span>
                {processing
                  ? "Preparing photo…"
                  : imageSrc
                    ? "Choose another photo"
                    : "Choose a photo or take one"}
              </span>
              <input
                type="file"
                aria-label="Choose study photo"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                disabled={processing}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setProcessing(true);
                  setFile(null);
                  setError("");
                  try {
                    setFile(await compress(f));
                  } catch {
                    setError("Try a JPG, PNG or WebP photo under 20 MB.");
                  } finally {
                    setProcessing(false);
                  }
                }}
              />
            </label>
            <label>
              Caption (optional)
              <textarea
                name="caption"
                maxLength={200}
                rows={2}
                placeholder="What did you learn today?"
              />
            </label>
            <p className="privacy">
              <Lock size={17} />
              {buddy
                ? "Your buddy can see this photo."
                : "Solo photos stay private, even if you pair later."}{" "}
              Five photos per student. Remove one to make room. Keep IDs and faces out of the frame.
            </p>
            {retry}
            <button className="primary" disabled={processing || pending || !file}>
              <Upload />
              {pending ? "Sharing…" : "Share on study wall"}
            </button>
          </form>
        </Modal>
      )}
      {modal === "photo" && photo && (
        <Modal title="Study photo" wide close={close}>
          {showPost(posts.find((p) => p.id === photo.id) || photo, true)}
          {retry}
        </Modal>
      )}
      {modal === "delete" && photo && (
        <Modal title="Delete this photo?" close={close}>
          <p className="text">
            This permanently removes the photo and its caption from your study wall.
          </p>
          {retry}
          <div className="modalActions">
            <button className="outline" onClick={close}>
              Cancel
            </button>
            <button
              className="danger"
              onClick={() => save({ action: "deletePost", id: photo.id }, "Photo deleted")}
            >
              <Trash2 />
              Delete photo
            </button>
          </div>
        </Modal>
      )}
      {modal === "buddyDay" && buddy && (
        <Modal title={buddy.name + "’s study day"} close={close}>
          {calendar(buddy)}
          {(buddy.days[today]?.tasks || []).map((t) => (
            <div className="record" key={t.id}>
              <span className={"check" + (t.done ? " checked" : "")}>{t.done && <Check />}</span>
              {t.title}
            </div>
          ))}
          {!buddy.days[today]?.tasks.length && <p className="text">No tasks planned today.</p>}
        </Modal>
      )}
      {modal === "calendar" && (
        <Modal title="Study calendar" close={close}>
          <div className="between calendarHead">
            <button
              className="iconbtn"
              aria-label="Previous week"
              onClick={() => setDay(moveDay(dayChosen, -7))}
            >
              <ChevronLeft />
            </button>
            <b>{formatDate(dayChosen, { day: "numeric", month: "long", year: "numeric" })}</b>
            <button
              className="iconbtn"
              aria-label="Next week"
              disabled={weekDays(dayChosen)[6] >= tomorrow}
              onClick={() =>
                setDay(moveDay(dayChosen, 7) > tomorrow ? tomorrow : moveDay(dayChosen, 7))
              }
            >
              <ChevronRight />
            </button>
          </div>
          <div className="week clickable">
            {weekDays(dayChosen).map((d, i) => (
              <button
                key={d}
                className={d === dayChosen ? "isToday" : ""}
                onClick={() => setDay(d)}
                disabled={d > tomorrow}
              >
                <span>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</span>
                <div className={dayReport(me.days[d]).active ? "activeDay" : ""}>
                  {Number(d.slice(8))}
                </div>
              </button>
            ))}
          </div>
          <div className="between logControls">
            <button className="link" onClick={() => setDay(today)}>
              Today
            </button>
            <button className="link" onClick={() => setDay(tomorrow)}>
              Tomorrow
            </button>
          </div>
          <div className="summary">
            <span>
              <b>{dayReport(me.days[dayChosen]).done}</b>Tasks done
            </span>
            <span>
              <b>{duration(dayReport(me.days[dayChosen]).mins)}</b>Focused
            </span>
            <span>
              <b>{dayReport(me.days[dayChosen]).xp}</b>XP
            </span>
          </div>
          {(me.days[dayChosen]?.tasks || []).map((t) => (
            <button
              className="record"
              disabled={dayChosen < today}
              key={t.id}
              onClick={() => openTask(t, dayChosen)}
            >
              <span className={"check" + (t.done ? " checked" : "")}>{t.done && <Check />}</span>
              {t.title}
              {dayChosen >= today && <Pencil size={16} />}
            </button>
          ))}
          {!me.days[dayChosen]?.tasks.length && <p className="text">No tasks for this day.</p>}
          {dayChosen >= today && (
            <button className="soft logAdd" onClick={() => openTask(null, dayChosen)}>
              <Plus />
              Add task for {dayChosen === today ? "today" : "tomorrow"}
            </button>
          )}
        </Modal>
      )}
    </div>
  );
}
