# DuoDesk

[Open the live app](https://duodesk-study-beta.duodesk-campus-4827.workers.dev/) · [Try it with a friend](docs/CAMPUS.md) · [How it works](docs/WALKTHROUGH.md) · [Deploy your own copy](docs/DEPLOY.md)

DuoDesk is a study planner for two friends. Each person has a daily checklist and a focus timer. You can compete on weekly XP and build a shared streak on days when you both study.

![DuoDesk study desk at sunset](public/evening.png)

## A study session

1. **Plan.** Add a task like “Solve four binary search problems”. Set the subject to DSA and log the question count when you finish.
2. **Check in.** Complete a task or finish a focus session. Your personal streak keeps going even if your friend misses a day.
3. **Review.** Share a photo of the solution with your buddy. An approved submission earns five extra points.
4. **Try a viva.** Your buddy asks three questions. Missed questions return to your private revision deck the next day.

A pair can set a challenge such as 60 DSA problems in 30 days. The first 100-day streak unlocks a certificate, a golden avatar and a letter you wrote to yourself. The T-shirt and movie ticket options are an interest poll.

## Run locally

Use Node.js 24 or 26 with npm. The local setup includes a separate D1 database. You can test it without a Cloudflare account.

```sh
npm ci --include=dev
npm run dev
```

Open [localhost on port 8787](http://127.0.0.1:8787) in two separate browser profiles. Create a student in each one. Use **Duel → Add buddy** to exchange an invite. Save each login key privately. A buddy only needs the invite code.

## Check a change

| Command | What it checks |
| --- | --- |
| `npm run check` | TypeScript |
| `npm test` | Browser build, study rules, API permissions and React interactions |
| `npm run smoke` | Two pairs against the local Worker. Run in a second terminal while the dev server is running |
| `npm run preview:build` | Cloudflare packaging, without publishing |

GitHub Actions runs the type check and test suite on Node.js 24 and 26 for pushes and pull requests. Deployments are separate.

## Project layout

| Directory | Responsibility |
| --- | --- |
| `src/` | React screens, reminders, photo compression and PNG exports |
| `lib/` | Streaks, XP, challenge scores, revision and IST dates |
| `server/` | Cloudflare Worker, sessions, pairing, review permissions and D1 schema |
| `tests/` | SQLite fixtures, API, date boundaries and UI tests |

## Beta limits and privacy

Registration is capped at 300 accounts. Each student can keep up to five study photos. Days roll over at midnight in India. Keep personal details out of notes and pictures. The operator can access stored data. There is no email-based key recovery.

The repository includes a [configuration template](wrangler.example.jsonc) and the [database schema](server/schema.sql). Keep live settings, local databases and student data outside Git. Read the [deployment guide](docs/DEPLOY.md) before working with an existing database.

[Third-party notices](THIRD-PARTY.md) · [Geist font license](public/geist-license.txt)
