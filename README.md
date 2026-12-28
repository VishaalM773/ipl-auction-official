# 🏏 IPL Auction Arena

A real-time multiplayer IPL auction web app with live bidding, purse tracking, squad limits, host-controlled AI bots, and a drag-and-drop Playing XI builder with PDF and text export.

**Play Live:** [Open IPL Auction Arena](https://ipl-auction-official.onrender.com)

> *Note: Hosted on Render's free tier, so the first load may take ~30–60 seconds to wake up.*

## Features
* **Live Multiplayer Rooms:** Create public or private rooms with separate **Join with Code** support, shareable `?room=CODE` invite links, and custom purse, squad size, overseas cap, timer, and bid-increment rules.
* **Session Persistence & Auto-Rejoin:** Required usernames and session tokens are saved in `localStorage`, so refreshing or reconnecting drops you straight back into your seat and host controls.
* **Host-Controlled AI Bots:** Add or remove smart bots on empty teams. Bots bid independently based on purse reserves, overseas limits, and Playing XI role balance (`4–6` Batters, `3–5` Bowlers, `1–3` Wicketkeepers, `1–6` All-Rounders).
* **Real-Time Bidding:** Dynamic bid increments (default: `0.2–1.0` `+0.2`, `1.0–5.0` `+0.25`, `5.0–maxPurse` `+0.5`), live countdown timer with sub-5s alert buzzer, and host controls (Pause/Resume, Skip Player, Skip Set, End Auction).
* **Purse Analytics:** Instant readout of your current purse, **Post-Buy Purse**, and opponent purse with atomic server-side purse tracking.
* **Playing XI Builder:** Drag-and-drop or tap to arrange your Playing XI and substitutes, assign `(C)`, `(VC)`, and `(WK)` roles, **Copy 11** as plain text, or export your squad as a **PDF**.
* **Mobile-First Live Chat & Squads:** View all 10 teams' categorized squads in a 4-column mobile grid with online status indicators (`Online X/10 Teams`), chat in real time, and edit settings smoothly on mobile.

## Tech Stack
* **Frontend:** HTML, CSS, JavaScript (`public/index.html`, `public/styles.css`, `public/client.js`)
* **Backend:** Node.js, Express, Socket.IO (`server.js`)
* **PDF Export:** jsPDF

## Run Locally
```bash
git clone [https://github.com/VishaalM773/ipl-auction-official.git](https://github.com/VishaalM773/ipl-auction-official.git)
cd ipl-auction-official
npm install
npm start
