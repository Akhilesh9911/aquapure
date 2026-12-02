# AquaPure — Architecture & Contracts

AquaPure is a water-purifier e-commerce platform built for the Califnco Round 1 assignment.

```
aquapure/
├── mobile/        Expo (React Native, TypeScript) Android app — Customer + Dealer
├── admin/         Next.js admin panel + server API routes (deployed on Vercel)
├── automation/    Daily AI Instagram poster (GitHub Actions cron) + WAHA WhatsApp bonus
├── scripts/       Seed catalog, demo users, AI product-image generation
├── firebase/      firestore.rules, firestore.indexes.json
└── docs/          This file, setup guide
```

## Why this shape

* **Firebase Spark (free) has no Cloud Functions.** Anything needing a secret (Razorpay key secret,
  FCM service account, TextBee key, EmailJS private key) runs in **Next.js API routes on Vercel**.
  The admin panel and the "backend" are one deployment.
* **The server is the source of truth for money.** The app sends only `{productId, qty}`; the server
  looks up the price for the caller's role (customer vs approved dealer), computes the total, creates
  the order document and the Razorpay order. Clients can't write orders directly (rules deny it).
* **Wholesale prices are private.** `dealerPrices/{productId}` is readable only by approved dealers
  and admins, so a customer can't see wholesale pricing by inspecting traffic.
* **Realtime everywhere.** The app and admin panel use Firestore `onSnapshot`, so an order placed in
  the app appears in the admin panel instantly (the mandatory recording flow).

## Firestore schema

All timestamps are Firestore `Timestamp` (server-written) unless noted. Money is in **whole rupees** (number).

### `users/{uid}`
```ts
{
  uid: string; name: string; email: string; phone: string;      // phone with country code, e.g. "+919876543210"
  role: 'customer' | 'dealer' | 'admin';
  dealerStatus?: 'pending' | 'approved' | 'rejected';           // only for role 'dealer'
  businessName?: string; gstin?: string; city?: string;         // dealer signup fields
  address?: Address;                                            // last used / default address
  fcmToken?: string;                                            // native FCM device token (Android)
  referralCode?: string;                                        // e.g. "AQ7K2P"
  createdAt: Timestamp; updatedAt?: Timestamp;
}
type Address = {
  line1: string; line2?: string; city: string; state: string; pincode: string;
  lat?: number; lng?: number; label?: string;                   // lat/lng from OpenStreetMap picker
}
```
Clients may create their own user doc with role `customer`, or role `dealer` with `dealerStatus: 'pending'`.
Clients may never set role `admin`, change `role`, or change `dealerStatus` (admin only).

### `products/{productId}`
```ts
{
  id: string; name: string; slug: string;
  category: 'purifier' | 'dispenser' | 'pump' | 'filter' | 'spare';
  brand: string; description: string; features: string[];
  price: number;        // customer selling price (₹)
  mrp: number;          // strike-through price (₹)
  stock: number; rating: number; reviews: number;
  imageUrl: string;     // Cloudinary URL (AI-generated product photo)
  imagePrompt: string;  // prompt used to generate the image
  warrantyMonths: number;
  active: boolean;
  lastPostedAt?: Timestamp;   // set by Instagram automation
  createdAt: Timestamp;
}
```
Readable by any signed-in user. Writable by admin only.

### `dealerPrices/{productId}`
```ts
{ productId: string; price: number; minQty: number }   // wholesale price, minimum bulk qty per line
```
Readable by approved dealers and admin. Writable by admin.

### `orders/{orderId}`
```ts
{
  id: string; orderNumber: string;            // "AQ-261130-4821"
  userId: string; userName: string; userEmail: string; userPhone: string;
  role: 'customer' | 'dealer';                // pricing tier used
  items: { productId: string; name: string; imageUrl: string; unitPrice: number; qty: number; lineTotal: number }[];
  itemCount: number;
  subtotal: number; shipping: number; total: number;
  address: Address;
  payment: {
    method: 'razorpay' | 'cod';
    status: 'pending' | 'paid' | 'failed' | 'cod_pending';
    razorpayOrderId?: string; razorpayPaymentId?: string;
  };
  status: 'pending_payment' | 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  statusHistory: { status: string; at: number /* epoch ms */; note?: string }[];
  createdAt: Timestamp; updatedAt: Timestamp;
}
```
Created **only by the server** (`/api/checkout`). Owner and admin can read. Admin can update `status`,
`statusHistory`, `updatedAt`. Shipping: ₹0 if subtotal ≥ ₹999 or role is dealer, else ₹49.

### `serviceRequests/{requestId}`
```ts
{
  id: string; ticketNumber: string;           // "SR-261130-1934"
  userId: string; userName: string; userPhone: string;
  type: 'installation' | 'repair' | 'filter_change' | 'amc' | 'inspection';
  productName: string; preferredDate: string /* YYYY-MM-DD */; timeSlot: string /* "10:00–12:00" */;
  address: Address; notes?: string;
  status: 'open' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  technician?: string; adminNote?: string;
  createdAt: Timestamp; updatedAt: Timestamp;
}
```
Created by the customer (rules validate `userId == auth.uid` and `status == 'open'`). Owner and admin read.
Owner may cancel (status → `cancelled`) while `open`. Admin may update anything.

### `users/{uid}/notifications/{id}`
```ts
{ title: string; body: string; type: 'order' | 'service' | 'dealer' | 'promo'; refId?: string; read: boolean; createdAt: Timestamp }
```
Written by the server; the owner can read and mark `read`.

### `instagramPosts/{id}`
```ts
{ productId: string; productName: string; caption: string; hashtags: string[]; imageUrl: string;
  imageProvider: string; captionModel: string; igMediaId?: string; permalink?: string;
  status: 'published' | 'failed' | 'dry_run'; error?: string; createdAt: Timestamp }
```
Written by the automation (service account). Admin reads (Automation page).

## Server API (Next.js on Vercel)

Every request carries `Authorization: Bearer <Firebase ID token>` and JSON body. Errors: `{ error: string }` with 4xx/5xx.

| Method & path | Who | Body | Response |
|---|---|---|---|
| `POST /api/checkout` | customer / approved dealer | `{ items: {productId, qty}[], address: Address, paymentMethod: 'razorpay'\|'cod' }` | `{ orderId, orderNumber, total, razorpay?: { keyId, orderId, amount /*paise*/, currency: 'INR', name, description, prefill: {name,email,contact} } }` |
| `POST /api/payments/verify` | order owner | `{ orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }` | `{ ok: true, status: 'placed' }` |
| `POST /api/payments/failed` | order owner | `{ orderId, reason? }` | `{ ok: true }` |
| `POST /api/events/service-created` | request owner | `{ requestId }` | `{ ok: true }` (sends confirmation push/inbox/SMS) |
| `POST /api/notify` | admin | `{ userId, title, body, type, refId?, channels?: ('push'\|'email'\|'sms')[] }` | `{ ok: true, results }` |
| `GET /api/health` | anyone | — | `{ ok: true, configured: {...} }` which integrations have env vars |

Checkout rules: COD orders go straight to `placed` with `payment.status = 'cod_pending'`; Razorpay orders
start `pending_payment` and become `placed` after signature verification
(`HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, KEY_SECRET)`). Dealers must be `approved`,
and each line must meet `minQty`. Stock is decremented in a transaction when the order is placed.

On **order placed** the server sends: FCM push + inbox entry, EmailJS order-confirmation email, TextBee SMS.
Every channel is best-effort: a missing env var or provider error is logged and skipped, never fails the order.

## Mobile → server configuration
`mobile/.env` → `EXPO_PUBLIC_API_BASE_URL=https://your-admin.vercel.app` and the `EXPO_PUBLIC_FIREBASE_*` web config.

## Notifications
* **Push:** the app gets the native FCM token with `expo-notifications` `getDevicePushTokenAsync()` and stores
  it in `users/{uid}.fcmToken`. The server sends with `firebase-admin` `messaging().send()`.
* **Email:** EmailJS REST API (`https://api.emailjs.com/api/v1.0/email/send`) using public key + private key
  (access token) — "Allow EmailJS API for non-browser applications" must be enabled in EmailJS.
* **SMS:** TextBee (`POST https://api.textbee.dev/api/v1/gateway/devices/{deviceId}/send-sms`, header `x-api-key`,
  body `{ recipients: [phone], message }`). It uses an Android phone running the TextBee app as the gateway.

## AI automation
GitHub Actions cron (daily 04:30 UTC = 10:00 IST, plus manual "Run workflow") runs `automation/post-daily.mjs`:
pick the active product with the oldest `lastPostedAt` → Groq LLM writes caption + hashtags + image prompt →
Cloudflare Workers AI FLUX.1-schnell generates the image (fallbacks: Hugging Face, Pollinations) →
upload to Cloudinary (public URL) → Instagram Graph API container + publish → log to `instagramPosts`
and set `products.lastPostedAt`.
