import { useState } from "react";
import {
  Camera,
  CheckCheck,
  RefreshCw,
  Send,
  BookOpen,
  MessagesSquare,
  ShieldCheck,
  Swords,
  HeartHandshake,
  ArrowRight,
  LockKeyhole,
} from "lucide-react";
import type { View, Action } from "../lib/study";
import { formatDate, dayReport } from "../lib/study";
import { bothStreak, cheers, units } from "../lib/campus";
import type { Proof, Target, Viva } from "../lib/campus";
export type SendAction = (a: Action, msg: string) => Promise<boolean>;
type Props = { data: View; send: SendAction; pending: boolean };
const titles = ["Weekly", "Battles", "Verify", "Viva", "Revision"];
const icons = [CheckCheck, Swords, ShieldCheck, MessagesSquare, BookOpen];
const when = (day: string) => formatDate(day, { day: "numeric", month: "short" });
function friends({ me, buddy, today }: View) {
  if (!buddy) return null;
  return bothStreak(me, buddy, me.lab?.since || today, today);
}
export function Shortcuts({ data, jump }: { data: View; jump: (tab: number) => void }) {
  const duo = friends(data);
  const due = data.me.recall?.filter((c) => c.due <= data.today).length || 0;
  return (
    <section className="deskLinks" aria-label="Study together">
      <button onClick={() => jump(0)}>
        <HeartHandshake />
        {duo ? duo.current + "d together" : "Study together"}
      </button>
      {titles.slice(1).map((t, i) => {
        const Icon = icons[i + 1];
        return (
          <button key={t} onClick={() => jump(i + 1)}>
            <Icon />
            {t}
            {i === 3 && due > 0 && <b>{due}</b>}
          </button>
        );
      })}
    </section>
  );
}
export function PairHub(
  p: Props & {
    tab: number;
    onTab: (tab: number) => void;
    refresh: () => void;
    connect: () => void;
    upload: () => void;
    add: () => void;
  },
) {
  const { data, tab, onTab, pending, refresh, connect, send } = p;
  const { me, buddy, today } = data;
  const duo = friends(data);
  const sent = me.lab?.cheer?.day === today;
  return (
    <div className="campus">
      <div className="hubNav" role="group" aria-label="Duel tools">
        {titles.map((t, i) => (
          <button key={i} aria-pressed={i === tab} onClick={() => onTab(i)}>
            {t}
          </button>
        ))}
        <button aria-label="Refresh duel" disabled={pending} onClick={refresh}>
          <RefreshCw size={16} />
        </button>
      </div>
      {tab === 4 ? (
        <ReviewDeck {...p} />
      ) : !buddy ? (
        <>
          {tab !== 0 && (
            <div className="panel stack">
              <h2>Bring a study buddy</h2>
              <p>Connect with a friend to use {titles[tab].toLowerCase()}.</p>
              <button className="primary" onClick={connect}>
                Connect a buddy
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {tab === 0 && duo && (
            <section className="panel friendBar">
              <div>
                <h2>
                  <HeartHandshake /> Friendship streak · {duo.current}d
                </h2>
                <p>
                  {duo.both
                    ? "Both checked in today."
                    : dayReport(me.days[today]).active
                      ? "Your turn is done. Waiting for your buddy."
                      : dayReport(buddy.days[today]).active
                        ? "Your buddy checked in. Finish one task or focus session."
                        : "Both need one task or focus session today."}
                </p>
                <small>
                  Best {duo.best}d · {duo.days} days together since {when(me.lab?.since || today)}
                </small>
                {buddy.lab?.cheer?.day === today && (
                  <div className="cheerNote">
                    {buddy.name} · {buddy.lab.cheer.phrase}
                  </div>
                )}
              </div>
              {sent ? (
                <small>Cheer sent today ✓</small>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send(
                      { action: "cheer", phrase: new FormData(e.currentTarget).get("phrase") },
                      "Cheer sent",
                    );
                  }}
                >
                  <label>
                    One cheer a day
                    <select name="phrase">
                      {cheers.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <button disabled={pending} className="soft">
                    <Send />
                    Send a cheer
                  </button>
                </form>
              )}
            </section>
          )}
          {tab === 1 && <Battles {...p} />}
          {tab === 2 && <Verify {...p} />}
          {tab === 3 && (
            <div className="campGrid">
              <VivaPanel {...p} mine />
              <VivaPanel {...p} mine={false} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

const presets: {
  title: string;
  metric: Target;
  subject: string;
  target: number;
  length: number;
}[] = [
  { title: "DSA sprint", metric: "questions", subject: "DSA", target: 60, length: 30 },
  { title: "Five units", metric: "tasks", subject: "", target: 5, length: 15 },
  { title: "Java lectures", metric: "tasks", subject: "Java", target: 30, length: 30 },
  { title: "100 days together", metric: "days", subject: "", target: 100, length: 100 },
  { title: "", metric: "minutes", subject: "", target: 150, length: 7 },
];
function Battles({ data, send, pending }: Props) {
  const [pick, select] = useState(0),
    [metric, setMetric] = useState<Target>("questions");
  const chosen = presets[pick],
    list = data.battles || [];
  return (
    <div className="campGrid">
      {!list.some((b) => b.status !== "ended") && (
        <section className="panel stack">
          <h2>Challenge your buddy</h2>
          <div className="chips">
            {presets.map((p, i) => (
              <button
                className={pick === i ? "soft" : "outline"}
                aria-pressed={pick === i}
                key={i}
                onClick={() => {
                  select(i);
                  setMetric(p.metric);
                }}
              >
                {p.title || "Custom"}
              </button>
            ))}
          </div>
          <form
            key={pick}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void send(
                {
                  action: "offerBattle",
                  title: f.get("title"),
                  metric,
                  target: Number(f.get("target")),
                  length: Number(f.get("length")),
                  subject: f.get("subject") || "",
                },
                "Challenge sent",
              );
            }}
          >
            <label>
              Challenge name
              <input
                name="title"
                required
                maxLength={60}
                defaultValue={chosen.title}
                placeholder="Exam prep week"
              />
            </label>
            <label>
              What counts
              <select value={metric} onChange={(e) => setMetric(e.target.value as Target)}>
                {Object.entries(units).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {["tasks", "questions"].includes(metric) && (
              <label>
                Subject filter (optional)
                <input
                  name="subject"
                  placeholder="All subjects"
                  maxLength={16}
                  defaultValue={chosen.subject}
                />
              </label>
            )}
            <div className="duoFields">
              <label>
                Target each
                <input required type="number" min="1" name="target" defaultValue={chosen.target} />
              </label>
              <label>
                Days
                <input
                  required
                  type="number"
                  min="1"
                  max="100"
                  name="length"
                  defaultValue={chosen.length}
                />
              </label>
            </div>
            <button className="primary" disabled={pending}>
              <Swords />
              Send challenge
            </button>
          </form>
        </section>
      )}
      {list.map((b) => {
        const a = b.myScore || 0,
          c = b.theirScore || 0;
        return (
          <section className="panel stack" key={b.id}>
            <small className="eyebrow">
              {b.status === "offered"
                ? b.mine
                  ? "Waiting for your buddy"
                  : "Incoming challenge"
                : b.status === "live"
                  ? "In progress"
                  : "Finished"}
            </small>
            <h2>{b.title}</h2>
            <p>
              {b.target} {units[b.metric].toLowerCase()} each · {b.subject && b.subject + " · "}
              {b.length} days
            </p>
            {b.status === "offered" ? (
              <div className="chips">
                {!b.mine && (
                  <button
                    className="primary"
                    disabled={pending}
                    onClick={() =>
                      send({ action: "respondBattle", id: b.id, accept: true }, "Battle started")
                    }
                  >
                    Accept challenge
                  </button>
                )}
                <button
                  className="outline"
                  disabled={pending}
                  onClick={() =>
                    send({ action: "respondBattle", id: b.id, accept: false }, "Challenge closed")
                  }
                >
                  {b.mine ? "Withdraw" : "Decline"}
                </button>
              </div>
            ) : (
              <>
                <small>
                  {when(b.start!)} – {when(b.end!)} · IST
                </small>
                {[a, c].map((score, i) => (
                  <div key={i}>
                    <div className="between">
                      <b>{i ? data.buddy?.name : "You"}</b>
                      <strong>
                        {score} / {b.target} {score >= b.target ? "✓" : ""}
                      </strong>
                    </div>
                    <progress
                      max={b.target}
                      value={Math.min(score, b.target)}
                      aria-label={i ? "Buddy score" : "Your score"}
                    />
                  </div>
                ))}
                <h3>
                  {a >= b.target && c >= b.target
                    ? "Both hit the target!"
                    : a === c
                      ? "Level scores"
                      : b.status === "ended"
                        ? a > c
                          ? "You won"
                          : data.buddy?.name + " won"
                        : a > c
                          ? "You lead"
                          : data.buddy?.name + " leads"}
                </h3>
              </>
            )}
          </section>
        );
      })}
      <aside className="panel stack">
        <h2>How to score</h2>
        <p>
          Start when both agree. The whole acceptance day counts, even if you started studying
          earlier. One battle runs at a time.
        </p>
        <p>
          For DSA, enter the number of questions in a task, then check it off. For lectures or
          units, tick one task per lecture or unit. Match the subject if a filter is set.
        </p>
        <p>
          Study days count a completed task or finished focus session. A viva pass needs two correct
          answers. Progress comes from your logs and buddy reviews.
        </p>
      </aside>
    </div>
  );
}
function ProofCard({
  data,
  send,
  pending,
  proof: p,
  mine,
}: Props & { proof: Proof; mine: boolean }) {
  const exists = data.posts.some((post) => post.id === p.photo);
  return (
    <article className="proofRow stack">
      <small>
        {when(p.day)} ·{" "}
        {p.status === "approved"
          ? "Verified · +5 XP"
          : p.status === "pending"
            ? "Awaiting review"
            : "Try again"}
      </small>
      <strong>{p.title}</strong>
      {p.note && <p>{p.note}</p>}
      {p.status === "pending" &&
        (exists ? (
          <img
            alt={"Proof for " + p.title}
            className="proofImage"
            src={"/api/desk?photo=" + encodeURIComponent(p.photo)}
          />
        ) : (
          <p>Photo removed. Send it back for another try.</p>
        ))}
      {mine && p.status !== "approved" && (
        <button
          className="outline"
          disabled={pending}
          onClick={() => send({ action: "withdrawProof", id: p.id }, "Review removed")}
        >
          {p.status === "pending" ? "Withdraw proof" : "Dismiss"}
        </button>
      )}
      {!mine && p.status === "pending" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const pass = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "yes";
            void send(
              {
                action: "reviewProof",
                id: p.id,
                photo: p.photo,
                pass,
                note: new FormData(e.currentTarget).get("note"),
              },
              pass ? "Task verified" : "Sent back to buddy",
            );
          }}
        >
          <label>
            Feedback (optional)
            <input name="note" maxLength={110} placeholder="What did you notice?" />
          </label>
          <div className="chips">
            <button className="primary" value="yes" disabled={!exists || pending}>
              Approve +5 XP
            </button>
            <button className="outline" value="no" disabled={pending}>
              Ask to retry
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
function Verify(p: Props & { upload: () => void; add: () => void }) {
  const { data, send, pending, upload, add } = p,
    { me, buddy, today } = data;
  const own = me.lab?.proofs || [],
    other = buddy?.lab?.proofs || [];
  const locked = own.filter((v) => v.status !== "retry");
  const day = me.days[today];
  const tasks =
    day?.tasks.filter(
      (t) => t.done && !day.verified?.includes(t.id) && !locked.some((r) => r.task === t.id),
    ) || [];
  const full =
    (day?.verified?.length || 0) +
      locked.filter((v) => v.day === today && v.status === "pending").length >=
    3;
  const pics = data.posts.filter(
    (post) => post.mine && post.shared && !locked.some((r) => r.photo === post.id),
  );
  return (
    <div className="campGrid">
      <div className="stack">
        <section className="panel stack">
          <h2>
            <ShieldCheck />
            Verify a task
          </h2>
          <p>
            Choose a completed task and a photo you shared with this buddy. Approval locks the task
            and adds 5 XP to its original day. Up to three a day.
          </p>
          {full ? (
            <strong>All three slots used today</strong>
          ) : !tasks.length ? (
            <>
              <p>Check off a new task on your dashboard first.</p>
              <button className="soft" onClick={add}>
                Go to tasks <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <button className="outline" onClick={upload}>
                <Camera />
                Upload a photo
              </button>
              {pics.length > 0 ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void send(
                      { action: "submitProof", task: f.get("task"), photo: f.get("photo") },
                      "Sent for verification",
                    );
                  }}
                >
                  <label>
                    Completed today
                    <select name="task" required>
                      {tasks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <fieldset className="picPick">
                    <legend>Pick a study photo</legend>
                    {pics.map((post, i) => (
                      <label key={post.id}>
                        <input type="radio" name="photo" required value={post.id} />
                        <img
                          src={"/api/desk?photo=" + post.id}
                          alt={post.caption || "Photo " + (i + 1)}
                        />
                      </label>
                    ))}
                  </fieldset>
                  <button className="primary" disabled={pending}>
                    Send for review
                  </button>
                </form>
              ) : (
                <small>Upload notes or a solution. Keep personal details out of photos.</small>
              )}
            </>
          )}
        </section>
        {own.length > 0 && (
          <section className="panel stack">
            <h2>My submissions</h2>
            {own.map((proof) => (
              <ProofCard {...p} key={proof.id} proof={proof} mine />
            ))}
          </section>
        )}
      </div>
      <section className="panel stack">
        <h2>Buddy reviews</h2>
        {!other.length && (
          <p>
            When {buddy?.name} submits a task, check their work here. A retry keeps their normal XP.
          </p>
        )}
        {other.map((proof) => (
          <ProofCard {...p} key={proof.id} proof={proof} mine={false} />
        ))}
      </section>
    </div>
  );
}
function Result({ v }: { v: Viva }) {
  return (
    <details>
      <summary>
        {v.topic} · {v.score}/3 · {(v.score || 0) * 5} XP
      </summary>
      {v.questions?.map((q, i) => (
        <div key={i} className="qa">
          <b>
            {v.marks?.[i] ? "✓" : "Revise"} · {q}
          </b>
          <p>{v.answers?.[i]}</p>
        </div>
      ))}
      {v.feedback && <p>Feedback · {v.feedback}</p>}
    </details>
  );
}
function VivaPanel({ data, mine, send, pending }: Props & { mine: boolean }) {
  const s = mine ? data.me : data.buddy!,
    list = s.lab?.vivas || [],
    v = list.find((x) => x.status !== "graded");
  const asking = !mine && v?.status === "request",
    answering = mine && v?.status === "quiz",
    grading = !mine && v?.status === "answers";
  const used = s.days[data.today]?.viva !== undefined;
  return (
    <section className="panel stack">
      <small className="eyebrow">{mine ? "Your turn as learner" : "Your turn as examiner"}</small>
      <h2>{mine ? "My viva" : s.name + "’s viva"}</h2>
      {!v &&
        (used ? (
          <p>Done for today. Next viva opens at midnight IST.</p>
        ) : mine ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(
                { action: "requestViva", topic: new FormData(e.currentTarget).get("topic") },
                "Viva requested",
              );
            }}
          >
            <p>
              Pick a topic. Your buddy asks three questions, then marks your answers. Earn 5 XP per
              correct answer. Two correct is a pass.
            </p>
            <label>
              Topic
              <input name="topic" required maxLength={70} placeholder="e.g. Binary search" />
            </label>
            <button disabled={pending} className="primary">
              Request a viva
            </button>
          </form>
        ) : (
          <p>When your buddy picks a topic, you can ask three questions here.</p>
        ))}
      {v && (
        <div className="stack" key={v.id + v.status}>
          <h3>{v.topic}</h3>
          {asking || answering ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const values = new FormData(e.currentTarget).getAll("field");
                void send(
                  asking
                    ? { action: "askViva", questions: values, id: v.id }
                    : { action: "answerViva", answers: values, id: v.id },
                  asking ? "Questions sent" : "Answers sent",
                );
              }}
            >
              {[0, 1, 2].map((i) => (
                <label key={i}>
                  {asking ? "Question " + (i + 1) : v.questions![i]}
                  <textarea name="field" required rows={2} maxLength={asking ? 150 : 400} />
                </label>
              ))}
              <button className="primary" disabled={pending}>
                {asking ? "Send questions" : "Submit answers"}
              </button>
            </form>
          ) : grading ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void send(
                  {
                    action: "gradeViva",
                    id: v.id,
                    marks: [0, 1, 2].map((i) => f.get("q" + i) === "yes"),
                    feedback: f.get("feedback"),
                  },
                  "Marks shared",
                );
              }}
            >
              {v.questions!.map((q, i) => (
                <div className="qa" key={i}>
                  <b>{q}</b>
                  <p>{v.answers![i]}</p>
                  <label>
                    Verdict {i + 1}
                    <select required name={"q" + i} defaultValue="">
                      <option disabled value="">
                        Choose
                      </option>
                      <option value="yes">Correct</option>
                      <option value="no">Needs revision</option>
                    </select>
                  </label>
                </div>
              ))}
              <label>
                Feedback
                <textarea name="feedback" maxLength={180} placeholder="Suggest what to revise" />
              </label>
              <button className="primary" disabled={pending}>
                Send marks
              </button>
            </form>
          ) : (
            <p>
              {v.status === "request"
                ? "Waiting for questions…"
                : v.status === "answers"
                  ? "Waiting for marks…"
                  : "Waiting for answers…"}
            </p>
          )}
          {mine && (
            <button
              className="link"
              disabled={pending}
              onClick={() => send({ action: "cancelViva", id: v.id }, "Viva cancelled")}
            >
              Cancel this viva
            </button>
          )}
        </div>
      )}
      {list
        .filter((v) => v.status === "graded")
        .map((v) => (
          <Result key={v.id} v={v} />
        ))}
    </section>
  );
}
function ReviewDeck({ data, send, pending }: Props) {
  const list = [...(data.me.recall || [])].sort((a, b) => a.due.localeCompare(b.due));
  return (
    <div className="campGrid">
      <section className="panel stack">
        <h2>
          <LockKeyhole /> My revision deck
        </h2>
        <p>
          Missed viva questions appear here the next day. Try from memory, then compare with your
          old answer. Two more reviews follow a correct recall, after 3 and 7 days. A miss restarts
          tomorrow.
        </p>
        <strong>
          {list.filter((c) => c.due <= data.today).length} due · {list.length} saved
        </strong>
        <small>Only you can see this deck. Up to 30 cards.</small>
      </section>
      <div className="stack">
        {!list.length && <div className="panel">No missed questions yet.</div>}
        {list.map((c) => (
          <article key={c.id + c.due} className="panel stack">
            <small>
              {c.due <= data.today ? "Due now" : "Next · " + when(c.due)} · {c.level}/3 recalled
            </small>
            <h3>{c.question}</h3>
            <details>
              <summary>See my earlier answer</summary>
              <p>{c.answer}</p>
              <p>
                {c.note ? "Buddy note · " + c.note : "Check your notes before marking yourself."}
              </p>
              {c.due <= data.today && (
                <div className="chips">
                  {[true, false].map((correct) => (
                    <button
                      key={String(correct)}
                      className={correct ? "primary" : "outline"}
                      disabled={pending}
                      onClick={() =>
                        send(
                          { action: "recall", id: c.id, correct },
                          correct ? "Recall saved" : "Back tomorrow",
                        )
                      }
                    >
                      {correct ? "Got it" : "Try tomorrow"}
                    </button>
                  ))}
                </div>
              )}
            </details>
          </article>
        ))}
      </div>
    </div>
  );
}
