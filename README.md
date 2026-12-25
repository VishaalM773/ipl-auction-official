# 🏏 IPL Auction Arena

A real-time multiplayer IPL auction web app with live bidding, purse tracking, squad limits, and a drag-and-drop Playing XI builder with PDF export.

**Play Live:** [Open IPL Auction Arena](https://ipl-auction-official.onrender.com)

> *Note: Hosted on Render's free tier, so the first load may take ~30–60 seconds to wake up.*

## Features
* **Live Multiplayer Rooms:** Create public or private rooms with custom purse, squad size, overseas cap, timer, and bid-increment rules.
* **Real-Time Bidding:** Dynamic bid increments, live countdown timer with sub-5s alert buzzer, and host controls (Pause/Resume, Skip Player, Skip Set, End Auction).
* **Purse Analytics:** Instant readout of your current purse, **Post-Buy Purse**, and opponent purse.
* **Playing XI Builder:** Drag-and-drop or tap to arrange your Playing XI and substitutes, assign `(C)`, `(VC)`, and `(WK)` roles, and export your squad as a PDF.
* **Live Chat & Squads:** View all 10 teams' categorized squads and chat in real time during the auction.

## Tech Stack
* **Frontend:** HTML, CSS, JavaScript (`public/index.html`, `public/styles.css`, `public/client.js`)
* **Backend:** Node.js, Socket.IO (`server.js`)
* **PDF Export:** jsPDF

## Run Locally
```bash
git clone [https://github.com/VishaalM773/ipl-auction-official.git](https://github.com/VishaalM773/ipl-auction-official.git)
cd ipl-auction-official
npm install
npm start
