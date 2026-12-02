# Submission form — copy/paste answers

**3. Mobile Framework Used:** React Native / Expo

**10. Alternative Tools Used & Reason**
Firebase Spark has no Cloud Functions, so server logic (price calculation, Razorpay order + signature verification, FCM push, email, SMS) runs as Next.js API routes on Vercel alongside the admin panel. Used the free OpenStreetMap/Leaflet + Nominatim instead of Google Maps (no billing account needed), Cloudflare Workers AI (FLUX.1-schnell) with Pollinations fallback for images, Groq for captions, Cloudinary for image hosting, and a scheduled GitHub Actions workflow instead of n8n so the daily Instagram post runs without a computer being on.

**11. Approach & Notes (2–3 lines)**
One Firestore backend with a strict, role-based security model: orders are created only by the server, which re-prices every line (retail vs approved-dealer wholesale, wholesale prices readable only by approved dealers) and verifies Razorpay HMAC signatures, so the client can never tamper with amounts. The app and admin panel both use realtime listeners, so orders and status changes sync instantly. Trade-off: server logic lives in Vercel routes instead of Cloud Functions to stay 100% free; key learning was keeping every third-party integration best-effort so a failing SMS/email never blocks an order.

**Links to fill in:** GitHub repo, APK (Drive), screen recording, Vercel admin URL, automation recording.
