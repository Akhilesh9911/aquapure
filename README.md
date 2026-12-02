# AquaPure — Califnco Round 1 (Software Developer)

Water-purifier commerce platform: **Android app** (customer + dealer), **web admin panel**, and a **daily AI Instagram poster**.

| Folder | What it is | Runs on |
|---|---|---|
| `mobile/` | Expo (React Native + TypeScript) Android app | APK via EAS |
| `admin/` | Next.js admin panel **and** server API (checkout, Razorpay verify, push/email/SMS) | Vercel (free) |
| `automation/` | Daily Instagram post: Groq caption → AI image → Cloudinary → Instagram | GitHub Actions cron (free) |
| `scripts/` | 55-product catalog, AI image generation, Firestore seed, demo users | your laptop, once |
| `firebase/` | Firestore security rules + indexes | Firebase Spark (free) |
| `docs/ARCHITECTURE.md` | Data model + API contract | — |

**Everything uses free tiers.** No paid service is required.

## What's implemented

* **Customer:** sign up / login (persisted), 55-product catalog with AI images, search, category filter, sort, product detail with pinch-zoom, cart (persisted per account), checkout with **Razorpay (test mode)** or COD, order history with live status timeline, service booking (date + slot, cancel while open), profile, referral code, dark mode, **OpenStreetMap address picker** with GPS, in-app notification inbox, FCM push.
* **Dealer:** separate sign-up with business details → *pending* screen → admin approves → **wholesale prices + minimum bulk quantities** (wholesale prices are in a Firestore collection only approved dealers can read), bulk cart, free shipping.
* **Admin panel:** live dashboard, realtime orders (new orders flash in), status updates that notify the customer, dealer approve/reject, service desk (assign technician, status, notes), product price/stock/dealer-price editing, customers, Instagram automation log.
* **Security:** orders are created **only by the server**, which re-prices every line from Firestore (clients can't tamper with prices); Razorpay signatures verified with HMAC; role/approval fields can't be edited by users (see `firebase/firestore.rules`).
* **Automation:** one product per day, AI caption + hashtags + AI image, published with the Instagram Graph API (labelled `is_ai_generated`), logged in Firestore and visible in the admin panel. Bonus: WhatsApp Status via WAHA.

## Setup (≈ 90 minutes) — do in this order

You need accounts (all free): Firebase, Cloudinary, Vercel, GitHub, Expo, Razorpay (test), Groq, Cloudflare, Meta developers. Optional: EmailJS, TextBee.

### 1. Firebase
1. [console.firebase.google.com](https://console.firebase.google.com) → *Add project* (Spark plan).
2. **Build → Authentication → Sign-in method → Email/Password → Enable.**
3. **Build → Firestore Database → Create database** (production mode, any region).
4. Deploy the rules: **Firestore → Rules** tab → paste the contents of `firebase/firestore.rules` → *Publish*. Then **Indexes** → add the two composite indexes from `firebase/firestore.indexes.json` (or run `npx firebase-tools deploy --only firestore` after `npx firebase-tools login`). *If an index is missing, the app logs a link that creates it in one click.*
5. **Project settings → General → Your apps → Add web app** → copy the config (used in `mobile/` and `admin/`).
6. **Project settings → General → Add Android app**, package name `com.aquapure.store` → download **`google-services.json`** into `mobile/` (needed for push notifications).
7. **Project settings → Service accounts → Generate new private key** → save as `scripts/service-account.json` (never commit it).

### 2. Cloudinary + AI image keys
* [cloudinary.com](https://cloudinary.com) → Dashboard → copy *cloud name, API key, API secret*.
* *(Recommended)* Cloudflare → *Workers AI* → create an API token (permission *Workers AI: Read/Edit*) and note your Account ID. Without it the image generator falls back to Pollinations (anonymous, ~16 s per image).

### 3. Generate images and seed the database
```bash
cd automation && npm install && cd ../scripts && npm install
cp .env.example .env     # fill in: GOOGLE_APPLICATION_CREDENTIALS=./service-account.json, CLOUDINARY_*, CLOUDFLARE_* (optional)
npm run validate         # checks the 55-product catalog
npm run images           # AI image per product → Cloudinary → saved into data/products.json  (resumable; re-run if some fail)
npm run seed             # products + wholesale prices + demo accounts in Firestore
```
Spot-check a few images; regenerate any odd one with `npm run images -- --only <product-id> --force` then `npm run seed -- --products-only`.

Demo accounts (password `Demo@1234`): `admin@aquapure.demo`, `customer@aquapure.demo`, `dealer@aquapure.demo` (approved), `newdealer@aquapure.demo` (pending — use it to demo approval).

### 4. Deploy admin + API to Vercel
1. Push this repo to GitHub (public).
2. [vercel.com](https://vercel.com) → *Add New Project* → import it → **Root Directory: `admin`**.
3. Add environment variables from `admin/.env.example` (Firebase web config, Firebase Admin service account, `RAZORPAY_KEY_ID/SECRET`; EmailJS/TextBee optional). For `FIREBASE_PRIVATE_KEY` paste the key including the `\n` characters.
4. Deploy. Open `https://<your-app>.vercel.app/api/health` — it shows which integrations are configured. Log in at the root URL with `admin@aquapure.demo`.

### 5. Razorpay (test mode)
Razorpay Dashboard → switch to **Test Mode** → *Account & Settings → API Keys → Generate*. Test card: `4111 1111 1111 1111`, any future expiry/CVV; UPI test id `success@razorpay`.

### 6. Build the Android APK
```bash
cd mobile
npm install
# edit eas.json → build.preview.env : replace every REPLACE_ME (Firebase web config + your Vercel URL)
npx eas-cli@latest login
npx eas-cli@latest init                    # links an Expo project
npx eas-cli@latest build -p android --profile preview
```
Download the `.apk` from the link EAS prints, upload it to Google Drive (*Anyone with the link can view*). For local testing: `cp .env.example .env`, fill it in, `npx expo start` (note: push tokens need the built APK, not Expo Go).

### 7. Instagram automation
1. Convert your Instagram to a **Professional (Creator/Business)** account.
2. [developers.facebook.com](https://developers.facebook.com) → *Create app* → add **Instagram → API setup with Instagram login** → add your account as a tester/role, generate a token with `instagram_business_basic` + `instagram_business_content_publish`. Note the **Instagram user ID** and **access token** (long-lived tokens last 60 days).
3. [console.groq.com](https://console.groq.com) → create an API key (free).
4. GitHub repo → *Settings → Secrets and variables → Actions* → add the secrets listed at the top of `.github/workflows/daily-instagram.yml`.
5. *Actions → Daily Instagram Post → Run workflow* (try `dry_run` first, then a real run). It then runs by itself every day at 10:00 IST.

Local test without any accounts: `cd automation && npm run post:mock`. Unit tests: `npm test` in `automation/` and `admin/`.

### 8. Optional extras
* **Email (EmailJS):** create a service + template using variables `to_email, to_name, subject, message, order_number, total`; enable *"Allow EmailJS API for non-browser applications"* in Account → Security.
* **SMS (TextBee):** install the TextBee app on an Android phone, register a device, put API key + device id in Vercel env.
* **WhatsApp Status (bonus):** see `automation/WHATSAPP.md`.

## Recording checklist (required by the assignment)
1. **App walkthrough:** customer login → browse/zoom → add to cart → pay (Razorpay test) → order → service booking → dealer login (wholesale prices) → admin panel.
2. **Core flow proof:** place an order in the app → show it **appearing live** in the admin panel → show the same document in Firestore console → change status in admin and show the app update.
3. **Automation:** GitHub Actions run → generated image + caption → the live Instagram post.

## Tests & quality
* `admin`: `npm test` (11 tests: pricing, tiers, order numbers, Razorpay signature, input validation), `npm run lint`, `npx tsc --noEmit`, `npm run build`.
* `automation`: `npm test` (Cloudinary signing, product picking, caption parsing), `npm run post:mock` runs the whole pipeline offline.
* `mobile`: `npx tsc --noEmit`; the Android JS bundle builds with `npx expo export --platform android`.
