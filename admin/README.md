# AquaPure Admin + Server API (Next.js)

Admin web panel (orders, dealers, service desk, products, automation log) and the server routes the mobile app
calls (`/api/checkout`, `/api/payments/*`, `/api/notify`, …). Deploy to Vercel with **Root Directory = `admin`**.

```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
npm test                     # pricing, order numbers, Razorpay signature, input validation
```

See `../docs/ARCHITECTURE.md` for the API contract and `../README.md` for the full setup.
