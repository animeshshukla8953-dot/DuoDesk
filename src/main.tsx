import { useEffect, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { Copy, KeyRound } from "lucide-react";
import Desk from "./desk";
import "./globals.css";
import "./campus.css";

async function auth(path: string, body?: object) {
  const response = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-DuoDesk": "1" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Please try again.");
  return result as { seat: string | null; key?: string };
}

function App() {
  const [seat, setSeat] = useState<string | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [create, setCreate] = useState(true);
  const [newKey, setKey] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    auth("session")
      .then((d) => setSeat(d.seat))
      .catch(() => {
        setSeat(null);
        setError("Can’t reach your desk. Check the connection and retry.");
      });
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const result = create
        ? await auth("create", { name: data.get("name"), accept: data.has("rules") })
        : await auth("login", { key: data.get("key") });
      if (result.key) setKey(result.key);
      setSeat(result.seat);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    try {
      await auth("logout", {});
      location.replace("/");
    } catch {
      window.alert("Couldn’t sign out. Please reconnect and retry.");
    }
  }
  if (seat && !newKey) return <Desk signOut={signOut} seat={seat} />;
  return (
    <main className="app entry">
      <div className="entryCard">
        <img className="entryArt" alt="" src="/evening.png" />
        <section>
          <div className="entryLogo">
            <img src="/favicon.svg" width={29} height={29} alt="" />
            DuoDesk <small>Campus beta</small>
          </div>
          {seat === undefined ? (
            <p role="status">Opening your desk…</p>
          ) : newKey ? (
            <>
              <h1>Save your login key</h1>
              <p>
                Keep it in a password manager. You’ll need it on other devices and after sign-out.
                We can’t recover it.
              </p>
              <div className="privateKey">
                <code>{newKey}</code>
              </div>
              <button
                className="soft"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(newKey);
                    setCopied(true);
                  } catch {
                    setError("Select the key above and copy it manually.");
                  }
                }}
              >
                <Copy size={16} />
                {copied ? "Key copied" : "Copy my key"}
              </button>
              <p className="entryHint">
                Never send this key to a buddy. Invite friends in Duel after you enter.
              </p>
              <button className="primary" onClick={() => setKey("")}>
                I saved it · Open my desk
              </button>
            </>
          ) : (
            <>
              <h1>Aaj kya padhna hai?</h1>
              <p>
                {location.hash.startsWith("#join=")
                  ? "You have a study invite. Open your own desk to review it."
                  : "Set a daily plan. Pick one study buddy. Go for 100 days together."}
              </p>
              <div className="segments registerTabs">
                {["New student", "Sign in"].map((label, i) => (
                  <button
                    key={label}
                    aria-pressed={create === (i === 0)}
                    className={create === (i === 0) ? "chosen" : ""}
                    onClick={() => {
                      setCreate(i === 0);
                      setError("");
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <form key={String(create)} onSubmit={submit}>
                {create ? (
                  <>
                    <label htmlFor="nick">Nickname</label>
                    <input
                      name="name"
                      id="nick"
                      required
                      maxLength={24}
                      placeholder="What should your buddy call you?"
                      autoComplete="nickname"
                    />
                    <label className="rulesCheck">
                      <input type="checkbox" name="rules" required />
                      <span>
                        I’ll share only my own study material, keep personal details out and respect
                        my buddy.
                      </span>
                    </label>
                  </>
                ) : (
                  <>
                    <label htmlFor="access">
                      <KeyRound size={16} /> Private login key
                    </label>
                    <input
                      name="key"
                      id="access"
                      required
                      type="password"
                      placeholder="Paste your saved key"
                      maxLength={128}
                      autoComplete="current-password"
                    />
                  </>
                )}
                <button className="primary" disabled={busy}>
                  {busy ? "Opening…" : create ? "Create my desk" : "Open my desk"}
                </button>
              </form>
            </>
          )}
          {error && (
            <p className="loginError" role="alert">
              {error}
            </p>
          )}
          <details className="betaInfo">
            <summary>Privacy &amp; study rules</summary>
            <p>
              Use a nickname. We store your plan, notes, timer, login-key hash, session and uploads
              in Cloudflare D1. A session lasts up to seven days. The operator can access stored
              data.
            </p>
            <p>
              Pair only with someone you know. They can see today’s tasks, focus activity and study
              stats. You share photos, submitted proof titles, cheers, challenges and viva answers
              within your pair. Disconnecting clears the shared activities. Personal stats, uploaded
              photos and private revision cards can remain on your own account. Your bookmark, day
              100 letter, revision deck and reward preferences stay off your buddy’s desk.
            </p>
            <p>
              No harassment, personal photos, IDs or reposted private material. Use Profile to
              disconnect, report and block, or delete your account. Reports flag the account for the
              operator. No automatic moderation. Backups and saved copies may persist.
            </p>
          </details>
        </section>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
