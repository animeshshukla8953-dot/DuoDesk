# DuoDesk 1.1 · Campus beta

Do students, ek shared study challenge. Har student ka alag account hai aur ek time par ek buddy. Aaj ka plan, focus timer, study photos, weekly XP aur 100-day certificate included hain.

**[Features aur buddy test guide](CAMPUS.md)** · DSA battles, proof review, friendship streak, three-question viva, spaced revision, reminders, a letter to day 100, recap cards and an optional future reward poll.

## Existing Cloudflare beta ko upgrade karna ho

Agar pehle se Free Beta deploy kiya hai toh purana configured folder aur apna D1 backup sambhal kar rakho. Purane campus project ki configured `wrangler.jsonc` ko apne naye project ke root folder mein rakho. Ye local file Git mein ignore hoti hai. File mein apna Worker name aur existing `d1_databases` ka `database_id` check karo. Same account aur same D1 binding honi chahiye. Purana Worker update hoga. Fresh DB create mat karo. Launcher existing ID milne par creation skip karta hai. DB schema same hai. Existing students ke naye fields automatically initialize hote hain. Naya friendship counter pehli sync se chalta hai.

![DuoDesk illustration](../public/evening.png)

## First launch · Windows quick start

Ye independent cloud edition hai. Purana laptop wala DuoDesk folder waise hi rehne do. Purani .env, login keys, photos aur database yahan copy mat karo. Pehli baar cloud deployment fresh accounts ke saath start hota hai. Purana Start-DuoDesk.cmd aur temporary tunnel is version mein use nahi hote.

**Launch ke liye** Windows 64-bit par Node.js 24 ya 26 with npm, internet aur ek Cloudflare Free account chahiye. GitHub aur paid domain optional hain. Sirf Free plan choose karo. Billing ya paid upgrade ki screen aaye toh ruk kar plan check karo.

1. ZIP extract karo. Folder mein Deploy-DuoDesk.cmd aur package.json ek saath hone chahiye.
2. [Cloudflare Dashboard](https://dash.cloudflare.com/) mein sign in karo. Workers & Pages mein pehle se duodesk-study-beta naam ka koi unrelated Worker ya duodesk-study-db naam ki database ho toh same naam par deploy mat karo. Pehle alag names configure karo.
3. **Aaj test** karna hai toh Deploy-DuoDesk.cmd double-click karo. First question par Y. Ye local dependencies install karke tests aur dry run karta hai. Second question par N select karo. Local browser test ke liye next section dekho.
4. **Launch ke time** wahi file dobara chalao. Dono questions par Y. Login browser tab mein expected Cloudflare account aur permissions review karo. Authorized account hi use karo. Command window khuli rakho.
5. D1 create step binding automatically add karta hai. Schema apply ka prompt aaye toh target duodesk-study-db check karo. Worker deploy par subdomain choose karna pade toh ek available name select karo. Agar command fail ho toh neeche recovery dekho.
6. Last mein jo HTTPS workers.dev link aaye, use apne mobile data pe kholo. Address ke end mein /api/health add karne par {"ok":true} dikhna chahiye. Base address par wapas aao. New student se fresh account banao aur **login key save karo**. Ye ek baar dikhti hai. Koi email reset service nahi hai.
7. Profile → Copy public app link se app URL lo. Apna laptop aur purana tunnel band karke bhi link mobile data par khulna chahiye. [Day-one checklist aur share message](LAUNCH.md) follow karo.

## Local test without publishing

Windows Command Prompt mein isi folder se run karo.

```sh
npm ci --include=dev
npm run dev
```

[127.0.0.1:8787](http://127.0.0.1:8787) kholo. Do students ke liye separate browser profiles use karo. Ek doosre Command Prompt se isi folder mein `npm run smoke` chalane par four temporary accounts ke through local API test hota hai. Local dev server ko public tunnel se expose mat karo. Stop karne ke liye Ctrl+C. Local records .wrangler folder mein rehte hain.

## Terminal se deploy karna ho

Ye Windows launcher ka alternative hai. Dono methods repeat karne ki zarurat nahi hai. Pehli baar hi cloud:create chalana hai. Naye deployment ke liye wrangler.example.jsonc ki copy wrangler.jsonc naam se root folder mein rakho. Windows launcher ye step automatically karta hai. Existing binding ko overwrite mat karo.

```sh
npm ci --include=dev
npm run check
npm test
npm run preview:build
npm run cloud:login
npm run cloud:create
npm run cloud:setup
npm run cloud:deploy
```

- **preview:build** local configuration se dry-run karta hai. Kuch publish nahi karta.
- **cloud:login** browser mein Cloudflare OAuth kholta hai. Password ya token kisi ko mat bhejo.
- **cloud:create** ek D1 database banata hai. Binding ka naam DB hai. Wrangler database_id ko wrangler.jsonc mein likhta hai. Yeh file sambhal kar rakhna.
- **cloud:setup** server/schema.sql ko D1 par apply karta hai. Is file mein sirf CREATE IF NOT EXISTS statements hain. Apni local database upload nahi hoti.
- **cloud:deploy** checks, tests aur build ke baad public URL publish karta hai. Dashboard mein existing Worker ho toh check karo ki woh isi project ka hai.

Future code updates ke liye wahi configured folder use karo. Login expire ho toh cloud:login aur phir cloud:deploy chalao. Database ko dobara create mat karo.

## Recovery

- **Cloudflare login browser nahi khula** · CMD mein Wrangler ka diya hua OAuth link apne hi browser mein kholo. Multiple Cloudflare accounts hain toh sahi account select karo.
- **Database already exists ya configuration missing** · Dashboard ke D1 section mein confirm karo ki ye tumhari DuoDesk beta DB hai. Uski asli Database ID copy karo. wrangler.jsonc mein agar d1_databases field missing hai toh top-level par neeche wali array add karo. Existing field ho toh sirf use correct karo. JSON comma sahi rakho. Iske baad cloud:setup aur cloud:deploy chalao. wrangler.local.json ka dummy ID kabhi use mat karo.
- **Login ke baad blank screen** · /api/health check karo. DB binding aur schema confirm karo. HTTPS aur browser cookies enabled rakho. Workers & Pages mein latest deployment logs dekho. Keys ko screenshot mein mat dikhao.
- **Login fail** · Purani laptop key, local test key aur online key alag hoti hain. Pairing code se login nahi hota. Rate limit message aaye toh ek minute baad retry karo.
- **Deploy step pe error** · Existing files ko delete karne ya naya database banaane se pehle failing command identify karo. Earlier steps successful the toh usi configured folder mein failing command se continue karo.

```json
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "duodesk-study-db",
    "database_id": "PASTE_YOUR_REAL_D1_UUID_HERE"
  }
]
```

## Free plan aur limits

Is beta ka MAX_STUDENTS 300 accounts hai. Ye project ki initial registration limit hai. Simultaneous usage ka guarantee nahi hai. Account cap hit hone par current accounts login kar sakte hain. Registrations pause karni ho toh wrangler.jsonc mein MAX_STUDENTS ko string "0" karke cloud:deploy chalao. Abuse ya capacity issue mein ye useful hai.

- Current plan ka dynamic request budget Dashboard par check karo. Visible screen roughly har 60 seconds sync hoti hai. 100 students × 60 minutes × 1 poll = lagbhag 6,000 background sync requests. Logins, tab changes, photo loads aur actions additional hain.
- Current D1 storage, read aur write allowances launch se pehle Dashboard par verify karo. Rows aur HTTP requests alag metrics hain. Daily quota khatam hone par requests fail ho sakti hain.
- 5 photos per account, 150,000 bytes per compressed image aur 500,000 bytes per student history cap hai. 300 × 5 × 150,000 = 225 MB maximum image bytes. Other data, database indexes aur overhead extra hain. High resolution originals apne device par rakho.
- Dashboard mein daily requests, CPU errors, database size aur row operations monitor karo. Self-service signups mein abuse risk hai. New students ke liye 15 attempts per minute per IP per entry route ka rate limit same campus Wi-Fi par logon ko briefly affect kar sakta hai. Rate limits location-specific hain.
- Pilot ke liye workers.dev link use karo. Large public rollout se pehle scalable storage, stronger identity/recovery, report handling, privacy review and actual load tests plan karo.

## Release test

Source checks, 36 automated tests, a local Workers + D1 two-pair test and an unpublished deploy dry run cover the included build. Real phones, the Windows launcher, the live Cloudflare account, notification delivery and high traffic need a separate check. [Test steps and limitations](CAMPUS.md) explain what to check.

## Code reading

[How the app works](WALKTHROUGH.md) · [Release checklist](LAUNCH.md) · [Third-party notices](../THIRD-PARTY.md) · [Geist font license](../public/geist-license.txt)

## Official docs

[Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) · [Wrangler D1](https://developers.cloudflare.com/workers/wrangler/commands/d1/) · [workers.dev addresses](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
