// server.js
import http from "node:http";
import path from "node:path";
import express from "express";
import { Server } from "socket.io";
import { createAuctionQueue } from "./players.js";

const PORT = Number(process.env.PORT) || 3000;
const MAX_SQUAD_CAP = 25;
const MAX_OVERSEAS_CAP = 8;
const MIN_BID_TIME = 5;
const MAX_BID_TIME = 25;

const STRICT_SET_ORDER = [
  "M1", "M2",
  "BA1", "AL1", "WK1", "FA1", "SP1", "UBA1", "UAL1", "UWK1", "UFA1", "USP1",
  "BA2", "AL2", "WK2", "FA2", "SP2", "UBA2", "UAL2", "UWK2", "UFA2", "USP2",
  "BA3", "AL3", "WK3", "FA3", "SP3", "UBA3", "UAL3", "UWK3", "UFA3", "USP3",
  "BA4", "AL4", "WK4", "FA4", "SP4", "UBA4", "UAL4", "UWK4", "UFA4", "USP4",
  "BA5", "AL5", "WK5", "FA5", "SP5", "UBA5", "UAL5", "UWK5", "UFA5", "USP5",
];

function getSetRank(setName) {
  const idx = STRICT_SET_ORDER.indexOf(String(setName || "").trim().toUpperCase());
  return idx === -1 ? STRICT_SET_ORDER.length : idx;
}

function getDefaultRules(maxPurse = 120) {
  return [
    { min: 0.2, max: 2.0, inc: 0.2 },
    { min: 2.0, max: 5.0, inc: 0.25 },
    { min: 5.0, max: Number(maxPurse) || 120, inc: 0.5 },
  ];
}

function sanitizeRules(rules, maxPurse = 120) {
  if (!Array.isArray(rules) || !rules.length) return getDefaultRules(maxPurse);
  const cleaned = rules
    .map((r) => {
      const min = Number(r?.min);
      const max = Number(r?.max);
      const inc = Number(r?.inc);
      if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(inc)) return null;
      return {
        min: Math.max(0, min),
        max: Math.max(0, max),
        inc: Math.max(0.05, inc),
      };
    })
    .filter(Boolean);
  return cleaned.length ? cleaned : getDefaultRules(maxPurse);
}

function getRecoveryRatio(bidTime) {
  if (bidTime <= 6) return 0.6;
  if (bidTime <= 15) return 0.45;
  return 0.4;
}

const IPL_TEAMS = [
  { id: "CSK", name: "Chennai Super Kings", color: "#facc15" },
  { id: "MI", name: "Mumbai Indians", color: "#38bdf8" },
  { id: "RCB", name: "Royal Challengers Bengaluru", color: "#ef4444" },
  { id: "KKR", name: "Kolkata Knight Riders", color: "#a855f7" },
  { id: "DC", name: "Delhi Capitals", color: "#2563eb" },
  { id: "RR", name: "Rajasthan Royals", color: "#ec4899" },
  { id: "SRH", name: "Sunrisers Hyderabad", color: "#f97316" },
  { id: "PBKS", name: "Punjab Kings", color: "#fb7185" },
  { id: "GT", name: "Gujarat Titans", color: "#14b8a6" },
  { id: "LSG", name: "Lucknow Super Giants", color: "#06b6d4" },
];

const app = express();
const publicDir = path.resolve("public");
app.use(express.static(publicDir, { etag: false, maxAge: 0 }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const rooms = new Map();

function makeCode() {
  return `IPL-${Math.floor(1000 + Math.random() * 9000)}`;
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildSetShuffledDrawOrder(players) {
  const buckets = new Map();
  players.forEach((p, idx) => {
    const setName = p.set || "Main Set";
    if (!buckets.has(setName)) buckets.set(setName, []);
    buckets.get(setName).push(idx);
  });

  const orderedSets = [...buckets.keys()].sort((a, b) => {
    const rankDiff = getSetRank(a) - getSetRank(b);
    return rankDiff !== 0 ? rankDiff : a.localeCompare(b);
  });

  const drawOrder = [];
  for (const setName of orderedSets) {
    const indices = buckets.get(setName);
    shuffleInPlace(indices);
    drawOrder.push(...indices);
  }
  return drawOrder;
}

function getDynamicIncrement(rules, price, maxPurse = 120) {
  const sorted = [...sanitizeRules(rules, maxPurse)].sort((a, b) => a.min - b.min);
  for (const r of sorted) {
    if (price >= r.min && price < r.max) return Number(r.inc) || 0.25;
  }
  return sorted.length ? Number(sorted[sorted.length - 1].inc) || 0.5 : 0.25;
}

function clampSquad(val) {
  return Math.max(11, Math.min(MAX_SQUAD_CAP, Number(val) || MAX_SQUAD_CAP));
}

function clampOverseas(val) {
  return Math.max(1, Math.min(MAX_OVERSEAS_CAP, Number(val) || MAX_OVERSEAS_CAP));
}

function clampBidTime(val) {
  return Math.max(MIN_BID_TIME, Math.min(MAX_BID_TIME, Number(val) || 15));
}

function createRoomObject(socketId, cfg = {}) {
  const code = makeCode();
  const maxPurse = Math.max(20, Math.min(250, Number(cfg.maxPurse) || 120));
  const bidTime = clampBidTime(cfg.bidTime);
  const maxSquad = clampSquad(cfg.maxSquad);
  const maxOverseas = clampOverseas(cfg.maxOverseas);

  const players = createAuctionQueue()
    .map((p, idx) => ({
      ...p,
      key: `p-${p.id ?? idx + 1}`,
      originalIndex: idx,
      status: "upcoming",
      teamId: null,
      soldPrice: null,
      resolvedSeq: 0,
    }))
    .sort((a, b) => {
      const rankDiff = getSetRank(a.set) - getSetRank(b.set);
      return rankDiff !== 0 ? rankDiff : a.originalIndex - b.originalIndex;
    });

  const drawOrder = buildSetShuffledDrawOrder(players);

  return {
    code,
    edition: cfg.edition || "mega_2025",
    roomType: cfg.roomType === "private" ? "private" : "public",
    host: cfg.username || "Host",
    hostSocketId: socketId,
    phase: "WAITING",
    maxSquad,
    maxOverseas,
    maxPurse,
    bidTime,
    timerDurationMs: bidTime * 1000,
    timerEndsAt: null,
    timeLeft: bidTime,
    paused: false,
    incrementRules: sanitizeRules(cfg.incrementRules, maxPurse),
    teams: IPL_TEAMS.map((t) => ({
      ...t,
      owner: null,
      socketId: null,
      online: false,
      purse: maxPurse,
      squad: [],
    })),
    players,
    drawOrder,
    drawPos: 0,
    currentIndex: 0,
    currentPlayer: null,
    currentBid: 0,
    nextBid: 0,
    highestTeamId: null,
    resolvedCounter: 0,
    activities: [`Room #${code} created.`],
    timerHandle: null,
    nextLotTimeout: null,
  };
}

function publicRoomsSummary() {
  return [...rooms.values()]
    .filter((r) => r.roomType === "public" && r.phase !== "ENDED")
    .map((r) => ({
      code: r.code,
      edition: "Mega Auction 2025",
      host: r.host,
      joined: r.teams.filter((t) => t.owner).length,
      phase: r.phase,
    }));
}

function broadcastLobby() {
  io.emit("lobby:rooms", publicRoomsSummary());
}

function serializeRoom(room) {
  return {
    code: room.code,
    edition: room.edition,
    roomType: room.roomType,
    host: room.host,
    hostSocketId: room.hostSocketId,
    phase: room.phase,
    maxSquad: room.maxSquad,
    maxOverseas: room.maxOverseas,
    maxPurse: room.maxPurse,
    bidTime: room.bidTime,
    timerDurationMs: room.timerDurationMs,
    timerEndsAt: room.timerEndsAt,
    timeLeft: room.timeLeft,
    paused: room.paused,
    incrementRules: room.incrementRules,
    teams: room.teams.map(({ socketId, ...rest }) => rest),
    players: room.players,
    totalPlayers: room.players.length,
    currentIndex: room.drawPos,
    currentPlayer: room.currentPlayer,
    currentBid: room.currentBid,
    nextBid: room.nextBid,
    highestTeamId: room.highestTeamId,
    activities: room.activities.slice(-80),
  };
}

function clearRoomTimers(room) {
  if (room.timerHandle) {
    clearInterval(room.timerHandle);
    room.timerHandle = null;
  }
  if (room.nextLotTimeout) {
    clearTimeout(room.nextLotTimeout);
    room.nextLotTimeout = null;
  }
}

function startNextLotFromDraw(room, pos) {
  clearRoomTimers(room);

  while (pos < room.drawOrder.length) {
    const candidateIdx = room.drawOrder[pos];
    if (room.players[candidateIdx]?.status === "upcoming") break;
    pos += 1;
  }

  if (pos >= room.drawOrder.length) {
    room.phase = "ENDED";
    room.currentPlayer = null;
    room.timerEndsAt = null;
    room.activities.push("Auction finished!");
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
    return;
  }

  const playerIdx = room.drawOrder[pos];
  const player = room.players[playerIdx];
  player.status = "live";
  room.drawPos = pos;
  room.currentIndex = playerIdx;
  room.currentPlayer = player;
  room.currentBid = Number(player.basePrice) || 0.2;
  room.nextBid = room.currentBid;
  room.highestTeamId = null;
  room.paused = false;
  room.timerDurationMs = room.bidTime * 1000;
  room.timerEndsAt = Date.now() + room.timerDurationMs;
  room.timeLeft = room.bidTime;

  io.to(room.code).emit("room:state", serializeRoom(room));

  room.timerHandle = setInterval(() => {
    if (room.paused || room.phase !== "LIVE") return;
    const remMs = Math.max(0, room.timerEndsAt - Date.now());
    room.timeLeft = +(remMs / 1000).toFixed(1);
    io.to(room.code).emit("auction:tick", {
      timeLeft: room.timeLeft,
      timerEndsAt: room.timerEndsAt,
      paused: room.paused,
    });
    if (remMs <= 0) resolveCurrentLot(room);
  }, 500);
}

function resolveCurrentLot(room) {
  clearRoomTimers(room);
  const player = room.currentPlayer;
  if (!player) return;

  room.resolvedCounter += 1;
  player.resolvedSeq = room.resolvedCounter;

  const winner = room.highestTeamId
    ? room.teams.find((t) => t.id === room.highestTeamId)
    : null;

  if (winner) {
    const price = Number(room.currentBid);
    player.status = "sold";
    player.teamId = winner.id;
    player.soldPrice = price;

    winner.purse = +(winner.purse - price).toFixed(2);
    winner.squad.push({
      key: player.key,
      id: player.id,
      name: player.name,
      country: player.country,
      age: player.age,
      role: player.role,
      nationality: player.nationality,
      price,
    });

    room.activities.push(
      `SOLD: <strong>${player.name}</strong> to <strong>${winner.id}</strong> for ₹${price.toFixed(2)} Cr`
    );
    io.to(room.code).emit("auction:gavel", {
      isSold: true,
      title: "SOLD!",
      detail: `${player.name} → ${winner.id} (₹${price.toFixed(2)} Cr)`,
      color: winner.color,
    });
  } else {
    player.status = "unsold";
    room.activities.push(`UNSOLD: <strong>${player.name}</strong>`);
    io.to(room.code).emit("auction:gavel", {
      isSold: false,
      title: "UNSOLD",
      detail: `${player.name} went unsold`,
      color: "#ef4444",
    });
  }

  io.to(room.code).emit("room:state", serializeRoom(room));
  room.nextLotTimeout = setTimeout(() => {
    if (room.phase === "LIVE") startNextLotFromDraw(room, room.drawPos + 1);
  }, 1450);
}

function isSocketHost(room, socket) {
  if (room.hostSocketId !== socket.id && socket.data.username === room.host) {
    room.hostSocketId = socket.id;
  }
  return room.hostSocketId === socket.id;
}

io.on("connection", (socket) => {
  socket.emit("lobby:rooms", publicRoomsSummary());
  socket.on("ping:check", (sentAt, cb) => cb?.(sentAt));

  socket.on("room:create", (cfg = {}) => {
    const room = createRoomObject(socket.id, cfg);
    rooms.set(room.code, room);
    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.data.username = cfg.username || "Host";
    socket.emit("room:joined", { code: room.code, teamId: null });
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("room:join", ({ code, username } = {}) => {
    const normalized = String(code || "").trim().toUpperCase();
    const room = rooms.get(normalized);
    if (!room) return socket.emit("error:msg", `Room #${normalized} not found.`);

    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.data.username = username || "Player";
    if (socket.data.username === room.host) room.hostSocketId = socket.id;

    const existing = room.teams.find((t) => t.owner === socket.data.username);
    if (existing) {
      existing.socketId = socket.id;
      existing.online = true;
      socket.emit("room:joined", { code: room.code, teamId: existing.id });
    } else {
      socket.emit("room:joined", { code: room.code, teamId: null });
    }
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("room:leave", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return socket.emit("room:left");
    const team = room.teams.find((t) => t.socketId === socket.id);
    if (team) {
      team.socketId = null;
      team.online = false;
    }
    socket.leave(room.code);
    socket.data.roomCode = null;
    socket.emit("room:left");
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("team:claim", ({ teamId, username } = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.id === teamId);
    if (!team) return;
    if (team.owner && team.socketId && team.socketId !== socket.id && team.online) {
      return socket.emit("error:msg", `${teamId} is already claimed by ${team.owner}.`);
    }

    for (const t of room.teams) {
      if (t.socketId === socket.id && t.id !== team.id) {
        t.owner = null;
        t.socketId = null;
        t.online = false;
      }
    }

    const claimName = username || socket.data.username || "Manager";
    socket.data.username = claimName;
    if (claimName === room.host) room.hostSocketId = socket.id;

    team.owner = claimName;
    team.socketId = socket.id;
    team.online = true;

    socket.emit("team:claimed", { teamId: team.id });
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("auction:start", (cb) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) {
      socket.emit("error:msg", "Room not found. Rejoin the room first.");
      return cb?.({ ok: false, error: "Room not found." });
    }
    if (!isSocketHost(room, socket)) {
      socket.emit("error:msg", "Only the host can start the auction.");
      return cb?.({ ok: false, error: "Only the host can start the auction." });
    }
    if (room.phase === "LIVE") return cb?.({ ok: true });

    room.phase = "LIVE";
    room.activities.push("Auction started! Players are drawn in strict IPL set order.");
    broadcastLobby();
    startNextLotFromDraw(room, 0);
    cb?.({ ok: true });
  });

  socket.on("auction:skipPlayer", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== "LIVE" || !isSocketHost(room, socket)) return;
    const player = room.currentPlayer;
    if (!player) return;

    clearRoomTimers(room);
    room.resolvedCounter += 1;
    player.status = "unsold";
    player.resolvedSeq = room.resolvedCounter;
    room.activities.push(`SKIPPED (Host): <strong>${player.name}</strong>`);

    io.to(room.code).emit("auction:gavel", {
      isSold: false,
      title: "SKIPPED",
      detail: `${player.name} skipped by host`,
      color: "#f59e0b",
    });
    startNextLotFromDraw(room, room.drawPos + 1);
  });

  socket.on("auction:skipSet", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== "LIVE" || !isSocketHost(room, socket)) return;
    const currentSet = room.currentPlayer?.set;
    if (!currentSet) return;

    clearRoomTimers(room);
    let skippedCount = 0;
    for (const p of room.players) {
      if (p.set === currentSet && (p.status === "upcoming" || p.status === "live")) {
        room.resolvedCounter += 1;
        p.status = "unsold";
        p.resolvedSeq = room.resolvedCounter;
        skippedCount += 1;
      }
    }

    room.activities.push(
      `SET SKIPPED (Host): <strong>${currentSet}</strong> (${skippedCount} players skipped)`
    );
    io.to(room.code).emit("auction:gavel", {
      isSold: false,
      title: "SET SKIPPED",
      detail: `${currentSet} skipped by host`,
      color: "#f59e0b",
    });
    startNextLotFromDraw(room, room.drawPos + 1);
  });

  socket.on("bid:place", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== "LIVE" || room.paused || !room.currentPlayer) return;

    const team = room.teams.find((t) => t.socketId === socket.id);
    if (!team || room.highestTeamId === team.id) return;

    const bidAmount = room.highestTeamId ? room.nextBid : room.currentBid;
    const osCount = team.squad.filter((p) => p.nationality === "Overseas").length;
    const effectiveSquadCap = Math.min(room.maxSquad, MAX_SQUAD_CAP);
    const effectiveOsCap = Math.min(room.maxOverseas, MAX_OVERSEAS_CAP);

    if (team.squad.length >= effectiveSquadCap) {
      return socket.emit("bid:alert", `Max players picked (${effectiveSquadCap}/${effectiveSquadCap}).`);
    }
    if (room.currentPlayer.nationality === "Overseas" && osCount >= effectiveOsCap) {
      return socket.emit("bid:alert", `Max players picked (Overseas limit ${effectiveOsCap}/${effectiveOsCap}).`);
    }
    if (team.purse < bidAmount) {
      return socket.emit("bid:alert", `Insufficient purse (₹${team.purse.toFixed(2)} Cr left).`);
    }

    room.highestTeamId = team.id;
    room.currentBid = bidAmount;
    const inc = getDynamicIncrement(room.incrementRules, room.currentBid, room.maxPurse);
    room.nextBid = +(room.currentBid + inc).toFixed(2);

    const now = Date.now();
    const maxMs = room.bidTime * 1000;
    const currentRemMs = room.timerEndsAt
      ? Math.max(0, room.timerEndsAt - now)
      : (room.timeLeft || 0) * 1000;
    const ratio = getRecoveryRatio(room.bidTime);
    const addMs = Math.round(maxMs * ratio);
    const newRemMs = Math.min(maxMs, currentRemMs + addMs);
    const actualAddedMs = Math.max(0, newRemMs - currentRemMs);

    room.timerEndsAt = now + newRemMs;
    room.timerDurationMs = maxMs;
    room.timeLeft = +(newRemMs / 1000).toFixed(2);

    room.activities.push(
      `<strong>${team.id}</strong> bid ₹${bidAmount.toFixed(2)} Cr for <strong>${room.currentPlayer.name}</strong> (+${(actualAddedMs / 1000).toFixed(2)}s)`
    );

    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("auction:pause", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !isSocketHost(room, socket) || room.phase !== "LIVE") return;
    if (!room.paused) {
      room.paused = true;
      room.timeLeft = Math.max(0, +((room.timerEndsAt - Date.now()) / 1000).toFixed(1));
      room.timerEndsAt = null;
    } else {
      room.paused = false;
      room.timerEndsAt = Date.now() + room.timeLeft * 1000;
    }
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("auction:end", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !isSocketHost(room, socket)) return;
    clearRoomTimers(room);
    room.phase = "ENDED";
    room.currentPlayer = null;
    room.timerEndsAt = null;
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("settings:update", (patch = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !isSocketHost(room, socket)) return;
    if (patch.bidTime !== undefined) {
      room.bidTime = clampBidTime(patch.bidTime);
      room.timerDurationMs = room.bidTime * 1000;
      const now = Date.now();
      if (room.timerEndsAt) {
        room.timerEndsAt = Math.min(room.timerEndsAt, now + room.timerDurationMs);
        room.timeLeft = Math.max(0, +((room.timerEndsAt - now) / 1000).toFixed(2));
      } else if (room.timeLeft > room.bidTime) {
        room.timeLeft = room.bidTime;
      }
    }
    if (Array.isArray(patch.incrementRules) && patch.incrementRules.length) {
      room.incrementRules = sanitizeRules(patch.incrementRules, room.maxPurse);
    }
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("settings:request", ({ type, note } = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.socketId === socket.id);
    room.activities.push(`Request from <strong>${team?.id || "Spectator"}</strong> (${type}): ${note}`);
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("chat:send", (msg) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.socketId === socket.id);
    room.activities.push(`<strong>${team?.id || socket.data.username || "Guest"}:</strong> ${String(msg).slice(0, 200)}`);
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("disconnect", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.socketId === socket.id);
    if (team) {
      team.socketId = null;
      team.online = false;
    }
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });
});

app.get("/healthz", (_req, res) => {
  res.status(200).json({ ok: true });
});

function shutdown(signal) {
  console.log(`[SERVER] Received ${signal}, closing...`);
  server.close(() => process.exit(0));
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

server.listen(PORT, () => {
  console.log(`[SERVER] IPL Auction Arena running at http://localhost:${PORT}`);
});
