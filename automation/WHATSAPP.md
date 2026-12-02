# WhatsApp Status (bonus, zero cost)

Uses [WAHA](https://waha.devlike.pro) (self-hosted WhatsApp HTTP API) on your own computer.

1. `docker compose -f docker-compose.waha.yml up -d`
2. Open http://localhost:3000/dashboard, start session `default`, scan the QR with a **secondary** WhatsApp number (unofficial automation can get a number banned).
3. After the Instagram post, run `STATUS_IMAGE_URL=<cloudinary jpg url> npm run whatsapp` (the URL is in the Firestore `instagramPosts` doc / admin Automation page). If WAHA Core rejects image statuses it falls back to a text status with the same caption.
4. Schedule it daily after 10:00 IST with Windows Task Scheduler or cron.

This runs on your machine (WAHA needs a persistent WhatsApp session), so unlike the Instagram post it only fires while the computer is on.
