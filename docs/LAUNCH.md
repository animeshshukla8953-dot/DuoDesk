# DuoDesk launch checklist

[Buddy test, new features and sponsor poll](CAMPUS.md) · Run the two-person checks before sharing the link. The reward poll is optional. Only digital unlocks are live.

## First day

1. Purane project ki backup apne paas rakho. Purane folder mein `npm run backup` se local SQLite copy ban sakti hai. Use GitHub, class group ya Cloudflare mein upload mat karo.
2. Cloud beta deploy karne ke baad khud aur ek trusted friend mobile data se site open karo. Dono **New student** se apni key alag save karo. Key kisi group mein mat daalo.
3. Pehla student Duel → Add buddy → Invite khole. Doosra apne account se Duel → Add buddy → Join mein 16-character code daale. Pairing link privately share kar sakte ho.
4. Ek DSA task tick karne par first task +10 XP. Doosre device par reload ya visible tab par roughly 60 seconds wait karo. Personal bookmark sirf owner ko dikhna chahiye.
5. Dummy notes ki photo post karo. Do aur students ko ek separate pair banaane do. Dono pairs ke photos alag hone chahiye. Sign out karke saved key se sign in dobara test karo.
6. Laptop aur purana cloudflared tunnel band hone ke baad bhi mobile data se workers.dev link test karo. Smoke test pass ho tab pehle 10 pairs ko onboard karo.
7. Pehle din sign-in, photo access ya missing data ka problem ho toh group sharing rok do. MAX_STUDENTS ko "0" karke redeploy karne se naye signups pause hote hain. Existing accounts active rahenge.

## Group mein kya share karo

Profile → Copy public app link se clean URL milta hai. Isse apne class ya coding group mein group rules ke hisaab se share karo. Private pairing links mein #join= hota hai. Woh sirf chosen buddy ko bhejna hai.

> Kal se 7-day study challenge try kar raha hoon. Ek buddy choose karo, roz ek task complete karo aur Sunday ko weekly XP compare karo. DuoDesk mobile browser mein khulta hai. New student select karke apni login key save kar lena. Feedback welcome hai, especially agar login ya pairing confusing lage.
>
> App link yahan paste karo

## Day 2 se 7

- Daily errors aur D1 usage review karo. Students se poochho “Kahan atke?”, “Kal wapas aaye?” aur “Kaunsa feature missing laga?” Screenshots mein codes, keys, faces aur IDs hide karne ko bolo.
- Report queue ko daily monitor karo. Project root se `npm run cloud:reports` internal reported account IDs aur counts dikhata hai. Reports automatic removal ya email alert trigger nahi karti hain. Pair turant disconnect hota hai. Reports ko private rakho. Public share se pehle support contact class group mein do.
- Account create karne wale kitne log pair hue aur return kar rahe hain, isko small group se directly measure karo. First week ka suggested target 10 pairs mein se 5 pairs 3 alag din activity karein. Ye metric ek suggestion hai.
- Agar testing stable hai toh next section se 20 aur pairs invite karo. Bade groups mein rollout se pehle abuse reports, key loss aur storage usage ka review karo.

## Source and deployment

Pushing to GitHub runs the test workflow. It does not publish the Worker. Keep your configured wrangler.jsonc, .wrangler directory, backups and login keys out of Git. See the [deployment guide](DEPLOY.md) for deployment steps.
