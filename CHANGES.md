# Security aur Dispute fixes: kya badla aur kyun

## Setup (naye .env ke saath)
1. `cp .env.example .env` kar ke `DATABASE_URL` aur `JWT_SECRET` bharein
   (secret banane ka command `.env.example` mein likha hai).
2. `npm install --legacy-peer-deps`
3. `npm run db:create` phir `npm run db:push` (database aur tables)
4. `npm run dev` (pehli baar seed data khud load hota hai)
5. Server chalta ho to dusre terminal mein `npm run test:e2e` (69 checks)

> Purana DB password `admin123` git history mein reh gaya hai. Apne PostgreSQL ka password **badal dein**.

## 1. Security fixes
| Masla | Fix | File |
|---|---|---|
| Register mein `role: "admin"` bhej kar koi bhi admin ban sakta tha | Admin registration band; password min 8, email format check | `routes.ts` |
| JWT secret, payment salts, DB password code mein likhe thay | Sab `.env` se; production mein missing ho to server start nahi hota | `auth.ts`, `paymentGateways.ts`, `db/index.ts` |
| Suspend kiya hua user 7 din tak token se chalta raha | Har request par DB se status/role dobara check | `auth.ts` |
| Koi bhi login user kisi bhi contract ki detail (emails samet) dekh sakta tha | Sirf client, freelancer ya admin | `routes.ts` |
| Chat socket authentication ke baghair; koi bhi fake message bhej sakta tha | Socket par JWT lazmi; room mein sirf participants; message server save karke broadcast karta hai | `server.ts`, `MessagesPage.tsx` |
| Koi bhi kisi bhi conversation mein message bhej sakta tha | Participant check | `routes.ts` |
| `javascript:` links (stored XSS) attachment/deliverable/evidence/portfolio mein | Sirf http(s) links | `routes.ts` |
| Brute force login | Rate limit (login/register 30 per 15 min), helmet headers, CORS band | `server.ts` |
| 500 errors mein internal error text leak hota tha | Generic message, detail sirf server log mein | `routes.ts` |

## 2. Payments (JazzCash / Easypaisa sandbox)
* `initiate` ab DB mein **pending payment** banata hai. `confirm` sirf usi pending payment par chalta hai.
* Amount hamesha milestone se aata hai, request body se nahi.
* Sirf us contract ka client fund kar sakta hai; milestone dobara fund nahi ho sakta (row lock).
* Declined payment (`responseCode` galat) par 402 aata hai aur payment `failed` ho jati hai.
* Client ka escrow balance bhi ab sahi update hota hai.
* **Abhi bhi simulation hai:** asli gateway callback + hash verification nahi hai. `PAYMENT_MODE=live` par confirm 501 deta hai.

## 3. Dispute mein paisa move karna
* **Dispute banane par:** milestone ka escrow `disputed` (frozen), contract `disputed`. Respondent contract se nikalta hai, request se nahi.
* **Admin resolve** (`refund_client` / `release_freelancer` / `split` + `splitFreelancerPct`): ek database transaction mein
  wallets, escrow ledger, milestone, contract, notifications sab update hote hain.
  Platform fee (5%) sirf freelancer ke hisse par lagti hai.
* Dispute dobara resolve nahi ho sakta (409). Admin dashboard mein ab "Split 50/50" button bhi hai.

## 4. Doosre paisay ke bugs jo mile
* Withdrawal **reject** hone par balance wapas nahi hota tha. Ab wapas hota hai, aur status transitions check hote hain.
* Do parallel withdraw requests se balance negative ho sakta tha. Ab balance check update ke andar hota hai.
* Release do baar click karne se freelancer ko do baar paisa mil sakta tha. Ab transaction + lock hai.
* Hire: milestones ka total bid ke barabar hona lazmi; job sirf `open` ho to hire; baqi proposals auto-reject.
  Default deadlines pehle hard-coded purani tareekhein thin (2026-11/12), ab aaj se +14 / +30 din.
* Contract/job ab sach mein `completed` hota hai jab sab milestones settle ho jayein; `completedJobsCount`
  ab har milestone par nahi balkay har mukammal contract par barhta hai.

## Abhi bhi baqi (is patch mein nahi)
Email verification, asli file upload, notifications ka endpoint/UI, poori Urdu, asli gateway callback,
SRS/SDD/UML/test plan/report, `POST /proposals` par job ke open hone ka check.
