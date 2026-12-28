import { test, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { buildSync } from "esbuild";
import { JSDOM } from "jsdom";
import { fixture } from "./fixture.mjs";
import worker from "../server/worker.mjs";

const require = createRequire(import.meta.url);
const dom = new JSDOM("<html><body></body></html>", {
  url: "https://desk.invalid",
  pretendToBeVisual: true,
});
const { window } = dom;
const originalForm = globalThis.FormData;
for (const k of [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "localStorage",
  "sessionStorage",
  "HTMLElement",
  "HTMLInputElement",
  "FormData",
  "Node",
  "MutationObserver",
  "getComputedStyle",
]) {
  Object.defineProperty(globalThis, k, { value: window[k], configurable: true, writable: true });
}
window.scrollTo = () => {};
window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
window.HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
const React = require("react");
const { cleanup, render, fireEvent, screen, waitFor } = require("@testing-library/react");
const source = buildSync({
  stdin: {
    contents:
      'export {default as Desk} from "./src/desk.tsx"; export {dailyEvent} from "./src/Journey.tsx"',
    resolveDir: process.cwd(),
  },
  bundle: true,
  jsx: "automatic",
  platform: "node",
  packages: "external",
  format: "cjs",
  write: false,
}).outputFiles[0].text;
const compiled = { exports: {} };
new Function("require", "module", "exports", source)(require, compiled, compiled.exports);
const { Desk, dailyEvent } = compiled.exports;
afterEach(() => cleanup());
after(() => window.close());
async function pair() {
  const { env } = fixture();
  const origin = "https://desk.invalid";
  const call = (path, init) =>
    worker.fetch(
      new Request(origin + path, {
        ...init,
        headers: {
          ...init.headers,
          "Content-Length": init.body
            ? String(typeof init.body === "string" ? Buffer.byteLength(init.body) : 1200)
            : "0",
        },
      }),
      env,
    );
  async function act(student, body, path = "desk") {
    const file = body instanceof originalForm;
    const r = await call("/api/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        "X-Seat": student.seat || "",
        Cookie: student.cookie || "",
        "X-DuoDesk": "1",
        ...(!file ? { "Content-Type": "application/json" } : {}),
      },
      body: file ? body : JSON.stringify(body),
    });
    const data = await r.json();
    assert.equal(r.status, 200, data.error);
    return { ...data, cookie: r.headers.get("set-cookie")?.split(";")[0] };
  }
  const [a, b] = await Promise.all(
    ["First", "Second"].map((name) => act({}, { name, accept: true }, "create")),
  );
  const state = await act(b, { action: "join", invite: (await act(a)).invite });
  async function show(student) {
    cleanup();
    globalThis.fetch = (path, init) =>
      call(path, { ...init, headers: { ...init.headers, Cookie: student.cookie } });
    render(React.createElement(Desk, { seat: student.seat, signOut: () => {} }));
    await screen.findByText("Battles");
  }
  return { act, a, b, show, state };
}
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
const change = (input, value) => fireEvent.change(input, { target: { value } });
test("dashboard edit, live challenge acceptance, alert settings and vote persist through React and API", async () => {
  const { a, b, show, act, state } = await pair();
  await show(a);
  click("Edit Dry-run Two Sum on paper");
  change(screen.getByLabelText("Questions solved"), "4");
  click("Save changes");
  await screen.findByText(/Two Sum on paper · 4 Q/);
  fireEvent.click(screen.getByRole("checkbox", { name: /Two Sum/ }));
  await waitFor(async () => assert.equal((await act(a)).me.days[state.today].tasks[0].done, true));
  click("Battles");
  click("Send challenge");
  await screen.findByText("Waiting for your buddy");
  await show(b);
  click("Battles");
  click("Accept challenge");
  await screen.findByText("In progress");
  assert.ok(screen.getByText("4 / 60"));
  click("Study reminders");
  change(screen.getByLabelText("Weekly XP goal"), "450");
  click("Save settings");
  await screen.findByText("Reminders updated");
  click("Rewards");
  change(screen.getByLabelText("My letter"), "Well done!");
  click("Seal until day 100");
  await screen.findByText(/Sealed until you reach/);
  assert.equal((await act(a)).buddy.capsule, undefined);
  click("Movie ticket");
  await screen.findByText("Preference saved");
  assert.deepEqual((await act(b)).me.prefs, { hour: "19:00", weekly: 450, prize: "ticket" });
  click("Clear my vote");
  await screen.findByText("Preference cleared");
  assert.equal((await act(b)).me.prefs.prize, "none");
});
test("two desks take a complete viva in React and open the private revision card", async () => {
  const { a, b, show } = await pair();
  await show(a);
  click("Viva");
  change(screen.getByLabelText("Topic"), "Binary search");
  click("Request a viva");
  await screen.findByText(/Waiting for questions/);
  await show(b);
  click("Viva");
  const q = ["Time taken?", "Space used?", "Sorted array?"];
  q.forEach((question, i) => change(screen.getByLabelText("Question " + (i + 1)), question));
  click("Send questions");
  await screen.findByText(/Waiting for answers/);
  await show(a);
  click("Viva");
  q.forEach((question, i) =>
    change(screen.getByLabelText(question), ["log n", "Not sure", "Yes"][i]),
  );
  click("Submit answers");
  await screen.findByText(/Waiting for marks/);
  await show(b);
  click("Viva");
  ["yes", "no", "yes"].forEach((v, i) => change(screen.getByLabelText("Verdict " + (i + 1)), v));
  click("Send marks");
  await screen.findByText(/2\/3 · 10 XP/);
  await show(a);
  click("Revision");
  await screen.findByText("Space used?");
  assert.ok(screen.getByText(/0 due · 1 saved/));
});
test("two students select a study photo, request verification and award the bonus in React", async () => {
  const { a, b, show, act, state } = await pair();
  await act(a, { action: "toggle", day: state.today, id: "start-0", done: true });
  const fd = new originalForm();
  fd.set("pair", state.pair);
  fd.set(
    "image",
    new File([new Uint8Array([255, 216, 255, 217])], "example.jpg", { type: "image/jpeg" }),
  );
  await act(a, fd);
  await show(a);
  click("Verify");
  fireEvent.click(screen.getByRole("radio"));
  click("Send for review");
  await screen.findByText(/Awaiting review/);
  await show(b);
  click("Verify");
  click("Approve +5 XP");
  await screen.findByText(/Verified · \+5 XP/);
  assert.deepEqual((await act(a)).me.days[state.today].verified, ["start-0"]);
});
test("calendar export converts IST correctly before and after the selected hour", () => {
  const d = "2026-12-27";
  const text = dailyEvent(d, "00:15", Date.parse("2026-12-26T18:40:00Z"));
  assert.match(text, /DTSTART:20261226T184500Z/);
  assert.match(text, /RRULE:FREQ=DAILY/);
  assert.match(text, /BEGIN:VALARM/);
  assert.match(dailyEvent(d, "19:00", Date.parse(d + "T17:01:00Z")), /DTSTART:20261228T133000Z/);
});
