# What changed in the campus beta

The laptop edition had two pre-created logins. This edition runs on a Cloudflare Worker with D1. Each person registers with a nickname, receives a one-time display of a random 256-bit private login key and can link one buddy at a time. There is no automated email or forgotten-key recovery. Do not use this pilot for sensitive work.

| File | Purpose |
| --- | --- |
| src/main.tsx | Registration, login and the one-time key screen |
| src/desk.tsx | Tasks, focus timer, study wall, duel, sharing, reports and account deletion |
| lib/study.ts | IST dates, streaks, checklists, XP and timer rules |
| src/Campus.tsx | Duel tabs, challenge forms, proof cards, viva turns and private revision |
| src/Journey.tsx | Recap views, PNG, optional poll, letter, alerts and calendar export |
| lib/campus.ts | Paired streaks, six challenge metrics, journey totals and reminders |
| server/campus.ts | Pair roles, proof reviews, viva grading and accepted challenges |
| lib/queue.ts | Ordered writes for fast task toggles |
| src/files.ts | In-browser photo resizing and personalized PNG certificates |
| server/worker.mjs | Session cookies, random keys, entry limits, registration and account deletion |
| server/desk.ts | Permission checks, pairing, daily progress, photo access and unpairing |
| server/schema.sql | D1 tables for students, photos, sessions and blocks |
| wrangler.example.jsonc | Template for the ignored local wrangler.jsonc. The DB binding is added on first cloud:create |
| wrangler.local.json | Separate local test configuration. Its dummy DB ID is for local use only |
| tests | Business rules, API checks, two-pair data isolation, upload limits and deletion |

## A task from click to save

React sends the day, task ID and target done state. The Worker verifies the session and X-Seat header. The API loads the student record, applies the action and checks the record version before saving. A conflicting update can retry up to three attempts. dayReport() derives XP from completed tasks, minutes, verified tasks and correct viva answers. Sending done=true twice for the same task still counts it once.

An active day needs one completed task or credited focus minutes. A photo or break alone does not count. Each day awards 10 points per task up to five tasks and one per focus minute up to 120 minutes. So 2 tasks + 25 minutes = 45 XP. Each of the first three verified tasks and each correct viva answer adds 5 XP. With one three-question viva per day the maximum is 200 XP. A focus session counts once on its end date, even if the next sync is later. Weeks run Monday to Sunday in IST. Calendar dates are sorted to compute current and best streaks. The day-100 badge and certificate use the best run.

## How two accounts collaborate

Every paired action carries the current pair ID. The Worker verifies it against the session, chooses the record to update and checks the version and pair again in SQL. A photo submission and an approval also check that the author owns the posted image within that pair. Proof results store task IDs in the study day so reloading cannot add more XP. A failed review leaves the normal task intact. There is no automated image grading.

The learner owns the viva record. Their buddy asks and marks. Missed answers become private revision items. The student with the lexicographically smaller internal ID holds the pair's single challenge list. Both callers see scores calculated on the server from the full task records before historical task names are removed. Pair-only records are cleared on disconnect. Previous cloud records require no SQL schema migration. The new fields live in the existing JSON column.

The calendar export generates a UTC event corresponding to the selected IST time. Optional browser notifications run while the desk is open. No external notification provider is required. A sealed future letter is stored in D1. The API omits its text until the owner reaches the milestone, and always omits it from the buddy response. The optional sponsor preference is also owner-only in the student UI. The founder can count votes with the read-only aggregate query in `npm run cloud:interest`.

## Privacy limits

Login keys and cookie tokens are stored as hashes. The seven-day cookie is HttpOnly, SameSite=Lax and Secure on HTTPS. A new pairing receives a fresh ID. A photo is readable by its author and by the current buddy only for the same pairing. Personal notes and rewards are excluded from the peer response. Other days share study statistics with a buddy, while today includes task titles. Treat titles as shared. A server operator can read the database. There is no end-to-end encryption.

Report and block records an account flag and prevents those two accounts from pairing again. This feature does not stop someone using a new identity. Use the report command regularly. Deleting an account requires its login key and removes that account, sessions, posts and related block records from the live database. A buddy retains their own data. Saved personal copies and provider backups can outlast deletion.

## Testing

Run `npm run check`, `npm test` and `npm run preview:build` before a release. The automated route tests use a local SQLite substitute for D1. For an additional integration check with the Workers runtime, start `npm run dev` and in a second terminal run `npm run smoke`. It uses four synthetic local students, a simulated JPEG byte payload and cleans them up. The two-pair test is separate from a real-device photo and layout check. Mocked dates exercise day 100. React form tests use jsdom and the Worker with a temporary SQLite database. They cover screen interactions and state changes. Use a real device for final browser layout, camera and notification checks.
