// server.js
import http from "node:http";
import crypto from "node:crypto";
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
  "UNSOLD",
];

const BOT_NAMES = [
  "AuctionBot Alpha", "TacticalAI", "DraftMaster", "WarRoom Bot",
  "ScoutEngine", "BidMatrix", "ApexManager", "GridBot", "PitchAI", "DugoutBot",
];

function getSetRank(setName) {
  const idx = STRICT_SET_ORDER.indexOf(String(setName || "").trim().toUpperCase());
  return idx === -1 ? STRICT_SET_ORDER.length : idx;
}

function getDefaultRules(maxPurse = 120) {
  return [
    { min: 0.2, max: 1.0, inc: 0.2 },
    { min: 1.0, max: 5.0, inc: 0.25 },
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

function makeToken() {
  return crypto.randomBytes(12).toString("hex");
}

function pushActivity(room, html, kind = "system") {
  room.activities.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    html,
    kind,
    createdAt: Date.now(),
  });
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
  const hostName = String(cfg.username || "").trim() || "Host";
  const hostToken = cfg.sessionToken || makeToken();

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
  const room = {
    code,
    edition: "mega_2025",
    roomType: cfg.roomType === "private" ? "private" : "public",
    host: hostName,
    originalHostName: hostName,
    originalHostToken: hostToken,
    hostToken,
    hostSocketId: socketId,
    hostOnline: true,
    hostOfflineSince: null,
    phase: "WAITING",
    isUnsoldRound: false,
    unsoldRoundAvailable: false,
    unsoldRoundTotal: 0,
    maxSquad,
    maxOverseas,
    maxPurse,
    bidTime,
    timerDurationMs: bidTime * 1000,
    timerEndsAt: null,
    timeLeft: bidTime,
    paused: false,
    resolvingLot: false,
    bidSeq: 0,
    incrementRules: sanitizeRules(cfg.incrementRules, maxPurse),
    teams: IPL_TEAMS.map((t) => ({
      ...t,
      owner: null,
      ownerToken: null,
      socketId: null,
      online: false,
      isBot: false,
      initialPurse: maxPurse,
      purse: maxPurse,
      squad: [],
      set11Layout: null,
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
    activities: [],
    timerHandle: null,
    nextLotTimeout: null,
    botTimeout: null,
  };
  pushActivity(room, `Room #${code} created.`, "system");
  return room;
}

function publicRoomsSummary() {
  return [...rooms.values()]
    .filter((r) => r.roomType === "public" && r.phase !== "ENDED")
    .map((r) => ({
      code: r.code,
      edition: "Mega Auction 2025",
      host: r.host,
      joined: r.teams.filter((t) => t.owner || t.isBot).length,
      phase: r.phase,
    }));
}

function broadcastLobby() {
  io.emit("lobby:rooms", publicRoomsSummary());
}

function getUnsoldPlayersList(room) {
  return room.players
    .filter((p) => p.status === "unsold")
    .sort((a, b) => (Number(b.basePrice) || 0) - (Number(a.basePrice) || 0));
}

function serializeRoom(room) {
  const unsoldCount = room.players.filter((p) => p.status === "unsold").length;
  return {
    code: room.code,
    edition: "mega_2025",
    roomType: room.roomType,
    host: room.host,
    originalHostName: room.originalHostName,
    hostSocketId: room.hostSocketId,
    hostOnline: room.hostOnline,
    hostOfflineSince: room.hostOfflineSince,
    phase: room.phase,
    isUnsoldRound: room.isUnsoldRound,
    unsoldRoundAvailable: !room.isUnsoldRound && unsoldCount > 0,
    unsoldRoundTotal: room.unsoldRoundTotal || 0,
    unsoldCount,
    maxSquad: room.maxSquad,
    maxOverseas: room.maxOverseas,
    maxPurse: room.maxPurse,
    bidTime: room.bidTime,
    timerDurationMs: room.timerDurationMs,
    timerEndsAt: room.timerEndsAt,
    timeLeft: room.timeLeft,
    paused: room.paused,
    bidSeq: room.bidSeq,
    incrementRules: room.incrementRules,
    teams: room.teams.map(({ socketId, ownerToken, ...rest }) => rest),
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
  if (room.botTimeout) {
    clearTimeout(room.botTimeout);
    room.botTimeout = null;
  }
}

function computeBotBidCap(room, team, player) {
  const squad = team.squad || [];
  const remainingSlots = Math.max(0, room.maxSquad - squad.length);
  if (remainingSlots <= 0) return -1;

  const osCount = squad.filter((p) => p.nationality === "Overseas").length;
  if (player.nationality === "Overseas" && osCount >= room.maxOverseas) return -1;

  const slotsAfterThis = Math.max(0, remainingSlots - 1);
  const reserveBuffer = slotsAfterThis * 0.2;
  const maxByPurse = +(team.purse - reserveBuffer).toFixed(2);
  if (maxByPurse < (Number(player.basePrice) || 0.2)) return -1;

  const xiSample = squad.slice(0, 11);
  const counts = { Batter: 0, Bowler: 0, Wicketkeeper: 0, "All-Rounder": 0 };
  for (const p of xiSample) {
    if (counts[p.role] !== undefined) counts[p.role] += 1;
  }

  let roleMult = 0.7;
  if (player.role === "Wicketkeeper") {
    if (counts.Wicketkeeper === 0) roleMult = 1.35;
    else if (counts.Wicketkeeper < 3) roleMult = 0.9;
    else roleMult = 0.35;
  } else if (player.role === "All-Rounder") {
    if (counts["All-Rounder"] < 2) roleMult = 1.3;
    else if (counts["All-Rounder"] <= 6) roleMult = 1.05;
    else roleMult = 0.45;
  } else if (player.role === "Batter") {
    if (counts.Batter < 4) roleMult = 1.25;
    else if (counts.Batter <= 6) roleMult = 0.95;
    else roleMult = 0.4;
  } else if (player.role === "Bowler") {
    if (counts.Bowler < 3) roleMult = 1.25;
    else if (counts.Bowler <= 5) roleMult = 1.0;
    else roleMult = 0.4;
  }

  const base = Number(player.basePrice) || 0.2;
  const purseFactor = Math.max(0.45, team.purse / Math.max(1, room.maxPurse));
  const rawCap = Math.max(base, base * 3.8 * roleMult * purseFactor);
  return Math.min(maxByPurse, +rawCap.toFixed(2));
}

function scheduleBotBid(room) {
  if (room.botTimeout) {
    clearTimeout(room.botTimeout);
    room.botTimeout = null;
  }
  if (room.phase !== "LIVE" || room.paused || room.resolvingLot || !room.currentPlayer) return;

  const player = room.currentPlayer;
  const bidAmount = room.highestTeamId ? room.nextBid : room.currentBid;

  const eligibleBots = room.teams.filter((t) => {
    if (!t.isBot || t.id === room.highestTeamId) return false;
    if (t.purse < bidAmount) return false;
    const cap = computeBotBidCap(room, t, player);
    return cap >= bidAmount;
  });

  if (!eligibleBots.length) return;

  const delayMs = 900 + Math.floor(Math.random() * 1400);
  room.botTimeout = setTimeout(() => {
    if (room.phase !== "LIVE" || room.paused || room.resolvingLot || !room.currentPlayer) return;
    if (room.currentPlayer.key !== player.key) return;

    const currentReq = room.highestTeamId ? room.nextBid : room.currentBid;
    const candidates = room.teams.filter((t) => {
      if (!t.isBot || t.id === room.highestTeamId) return false;
      if (t.purse < currentReq) return false;
      return computeBotBidCap(room, t, room.currentPlayer) >= currentReq;
    });
    if (!candidates.length) return;

    const bot = candidates[Math.floor(Math.random() * candidates.length)];
    applyBid(room, bot, currentReq);
  }, delayMs);
}

function applyBid(room, team, bidAmount) {
  if (!room || room.phase !== "LIVE" || room.paused || room.resolvingLot || !room.currentPlayer) {
    return { ok: false, reason: "Auction is not accepting bids." };
  }
  if (room.highestTeamId === team.id) {
    return { ok: false, reason: "Already highest bidder." };
  }

  const osCount = team.squad.filter((p) => p.nationality === "Overseas").length;
  const effectiveSquadCap = Math.min(room.maxSquad, MAX_SQUAD_CAP);
  const effectiveOsCap = Math.min(room.maxOverseas, MAX_OVERSEAS_CAP);

  if (team.squad.length >= effectiveSquadCap) {
    return { ok: false, reason: `Max players picked (${effectiveSquadCap}/${effectiveSquadCap}).` };
  }
  if (room.currentPlayer.nationality === "Overseas" && osCount >= effectiveOsCap) {
    return { ok: false, reason: `Max players picked (Overseas limit ${effectiveOsCap}/${effectiveOsCap}).` };
  }
  if (team.purse < bidAmount) {
    return { ok: false, reason: `Insufficient purse (₹${team.purse.toFixed(2)} Cr left).` };
  }

  room.bidSeq += 1;
  room.highestTeamId = team.id;
  room.currentBid = +Number(bidAmount).toFixed(2);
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

  pushActivity(
    room,
    `<strong>${team.id}</strong>${team.isBot ? " [BOT]" : ""} bid ₹${room.currentBid.toFixed(2)} Cr for <strong>${room.currentPlayer.name}</strong> (+${(actualAddedMs / 1000).toFixed(2)}s)`,
    "bid"
  );

  io.to(room.code).emit("room:state", serializeRoom(room));
  scheduleBotBid(room);
  return { ok: true };
}

function startNextLotFromDraw(room, pos) {
  clearRoomTimers(room);
  room.resolvingLot = false;

  while (pos < room.drawOrder.length) {
    const candidateIdx = room.drawOrder[pos];
    if (room.players[candidateIdx]?.status === "upcoming") break;
    pos += 1;
  }

  if (pos >= room.drawOrder.length) {
    room.phase = "ENDED";
    room.currentPlayer = null;
    room.timerEndsAt = null;
    pushActivity(room, "Auction finished!", "system");
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();

    // Prompt host to select unsold players when main round naturally ends
    if (!room.isUnsoldRound && room.hostSocketId) {
      const unsoldPlayers = getUnsoldPlayersList(room);
      if (unsoldPlayers.length > 0) {
        io.to(room.hostSocketId).emit("auction:unsoldSelectionPrompt", {
          players: unsoldPlayers,
        });
      }
    }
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
  scheduleBotBid(room);

  room.timerHandle = setInterval(() => {
    if (room.paused || room.phase !== "LIVE" || room.resolvingLot) return;
    const remMs = room.timerEndsAt ? Math.max(0, room.timerEndsAt - Date.now()) : 0;
    room.timeLeft = +(remMs / 1000).toFixed(1);
    io.to(room.code).emit("auction:tick", {
      timeLeft: room.timeLeft,
      timerEndsAt: room.timerEndsAt,
      paused: room.paused,
    });
    if (remMs <= 0) resolveCurrentLot(room);
  }, 400);
}

function startUnsoldRound(room, selectedKeys = null) {
  const keySet =
    Array.isArray(selectedKeys) && selectedKeys.length
      ? new Set(selectedKeys)
      : null;

  const unsoldIndices = room.players
    .map((p, idx) => ({ p, idx }))
    .filter(({ p }) => p.status === "unsold" && (!keySet || keySet.has(p.key)))
    .sort((a, b) => (Number(b.p.basePrice) || 0) - (Number(a.p.basePrice) || 0))
    .map(({ p, idx }) => {
      p.status = "upcoming";
      p.set = "UNSOLD";
      return idx;
    });

  if (!unsoldIndices.length) return false;

  clearRoomTimers(room);
  room.isUnsoldRound = true;
  room.unsoldRoundTotal = unsoldIndices.length;
  room.phase = "LIVE";
  room.drawOrder = unsoldIndices;
  room.drawPos = 0;
  room.bidSeq += 1;
  pushActivity(
    room,
    `Unsold players auction started! (${unsoldIndices.length} selected players, highest base price first)`,
    "system"
  );
  broadcastLobby();
  startNextLotFromDraw(room, 0);
  return true;
}

function resolveCurrentLot(room) {
  if (room.resolvingLot) return;
  room.resolvingLot = true;
  clearRoomTimers(room);

  const player = room.currentPlayer;
  if (!player) {
    room.resolvingLot = false;
    return;
  }

  room.resolvedCounter += 1;
  player.resolvedSeq = room.resolvedCounter;

  const winner = room.highestTeamId
    ? room.teams.find((t) => t.id === room.highestTeamId)
    : null;

  if (winner && player.status !== "sold") {
    const price = +Number(room.currentBid).toFixed(2);
    player.status = "sold";
    player.teamId = winner.id;
    player.soldPrice = price;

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

    const totalSpent = winner.squad.reduce((sum, item) => sum + Number(item.price || 0), 0);
    winner.purse = +Math.max(0, (winner.initialPurse ?? room.maxPurse) - totalSpent).toFixed(2);

    pushActivity(
      room,
      `SOLD: <strong>${player.name}</strong> to <strong>${winner.id}</strong>${winner.isBot ? " [BOT]" : ""} for ₹${price.toFixed(2)} Cr`,
      "sale"
    );
    io.to(room.code).emit("auction:gavel", {
      isSold: true,
      title: "SOLD!",
      detail: `${player.name} → ${winner.id} (₹${price.toFixed(2)} Cr)`,
      color: winner.color,
    });
  } else if (!winner) {
    player.status = "unsold";
    pushActivity(room, `UNSOLD: <strong>${player.name}</strong>`, "sale");
    io.to(room.code).emit("auction:gavel", {
      isSold: false,
      title: "UNSOLD",
      detail: `${player.name} went unsold`,
      color: "#ef4444",
    });
  }

  io.to(room.code).emit("room:state", serializeRoom(room));
  const nextPos = room.drawPos + 1;
  room.nextLotTimeout = setTimeout(() => {
    if (room.phase === "LIVE") startNextLotFromDraw(room, nextPos);
  }, 1450);
}

function isSocketHost(room, socket) {
  if (!room || !socket) return false;
  if (socket.data.sessionToken && room.hostToken && socket.data.sessionToken === room.hostToken) {
    room.hostSocketId = socket.id;
    room.hostOnline = true;
    room.hostOfflineSince = null;
    return true;
  }
  return room.hostSocketId === socket.id;
}

function isOriginalHost(room, socket) {
  return Boolean(room?.originalHostToken && socket?.data?.sessionToken === room.originalHostToken);
}

function restoreHostIfMatching(room, socket, cleanName) {
  if (socket.data.sessionToken && room.originalHostToken && socket.data.sessionToken === room.originalHostToken) {
    room.hostToken = room.originalHostToken;
    room.hostSocketId = socket.id;
    room.hostOnline = true;
    room.hostOfflineSince = null;
    if (cleanName) room.host = cleanName;
    socket.emit("host:status", { isHost: true, isOriginalHost: true, canReclaim: false });
    return true;
  }
  return false;
}

function findExistingTeamSeat(room, token, cleanName) {
  if (token) {
    const byToken = room.teams.find((t) => !t.isBot && t.ownerToken === token);
    if (byToken) return byToken;
  }
  if (cleanName) {
    const lower = cleanName.toLowerCase();
    const byOfflineName = room.teams.find(
      (t) => !t.isBot && !t.online && t.owner && t.owner.toLowerCase() === lower
    );
    if (byOfflineName) return byOfflineName;
  }
  return null;
}

io.on("connection", (socket) => {
  socket.emit("lobby:rooms", publicRoomsSummary());
  socket.on("ping:check", (sentAt, cb) => cb?.(sentAt));

  socket.on("room:create", (cfg = {}) => {
    const username = String(cfg.username || "").trim();
    if (!username) return socket.emit("error:msg", "Username is required to create a room.");

    const sessionToken = cfg.sessionToken || makeToken();
    const room = createRoomObject(socket.id, { ...cfg, username, sessionToken });
    rooms.set(room.code, room);
    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.data.username = username;
    socket.data.sessionToken = sessionToken;

    socket.emit("room:joined", { code: room.code, teamId: null, sessionToken });
    socket.emit("host:status", { isHost: true, isOriginalHost: true, canReclaim: false });
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("room:join", ({ code, username, sessionToken } = {}) => {
    const normalized = String(code || "").trim().toUpperCase();
    const room = rooms.get(normalized);
    if (!room) return socket.emit("error:msg", `Room #${normalized} not found.`);

    const cleanName = String(username || "").trim();
    const token = sessionToken || makeToken();

    const existing = findExistingTeamSeat(room, token, cleanName);

    if (!existing && !cleanName) {
      return socket.emit("room:needUsername", { code: room.code });
    }

    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.data.username = existing?.owner || cleanName;
    socket.data.sessionToken = existing?.ownerToken || token;

    restoreHostIfMatching(room, socket, cleanName);

    if (existing) {
      existing.owner = cleanName || existing.owner;
      existing.ownerToken = existing.ownerToken || token;
      existing.socketId = socket.id;
      existing.online = true;
      socket.emit("room:joined", { code: room.code, teamId: existing.id, sessionToken: existing.ownerToken });
    } else {
      socket.emit("room:joined", { code: room.code, teamId: null, sessionToken: socket.data.sessionToken });
    }

    socket.emit("host:status", {
      isHost: isSocketHost(room, socket),
      isOriginalHost: isOriginalHost(room, socket),
      canReclaim: isOriginalHost(room, socket) && room.hostToken !== room.originalHostToken,
    });

    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("room:rejoin", ({ code, username, sessionToken } = {}) => {
    const normalized = String(code || "").trim().toUpperCase();
    const room = rooms.get(normalized);
    if (!room) return socket.emit("room:rejoinFailed", { code: normalized });

    const cleanName = String(username || "").trim();
    const token = String(sessionToken || "").trim();
    if (!token && !cleanName) {
      return socket.emit("room:needUsername", { code: room.code });
    }

    socket.join(room.code);
    socket.data.roomCode = room.code;

    const existing = findExistingTeamSeat(room, token, cleanName);
    socket.data.sessionToken = existing?.ownerToken || token || makeToken();
    socket.data.username = existing?.owner || cleanName || "Player";

    restoreHostIfMatching(room, socket, cleanName);

    if (existing) {
      existing.socketId = socket.id;
      existing.online = true;
      existing.ownerToken = existing.ownerToken || socket.data.sessionToken;
      if (cleanName) existing.owner = cleanName;
      socket.emit("room:joined", { code: room.code, teamId: existing.id, sessionToken: existing.ownerToken });
    } else {
      socket.emit("room:joined", { code: room.code, teamId: null, sessionToken: socket.data.sessionToken });
    }

    socket.emit("host:status", {
      isHost: isSocketHost(room, socket),
      isOriginalHost: isOriginalHost(room, socket),
      canReclaim: isOriginalHost(room, socket) && room.hostToken !== room.originalHostToken,
    });

    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("set11:sync", (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.id === payload.teamId && !t.isBot);
    if (!team) return;
    if (team.socketId && team.socketId !== socket.id) return;

    team.set11Layout = {
      xiKeys: Array.isArray(payload.xiKeys) ? payload.xiKeys.slice(0, 11) : [],
      subKeys: Array.isArray(payload.subKeys) ? payload.subKeys : [],
      captainKey: payload.captainKey || null,
      viceCaptainKey: payload.viceCaptainKey || null,
      wkKey: payload.wkKey || null,
    };
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("room:claimHost", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    if (room.hostOnline) {
      return socket.emit("error:msg", "Host is currently online.");
    }
    const claimantTeam = room.teams.find((t) => !t.isBot && t.socketId === socket.id && t.online);
    if (!claimantTeam) {
      return socket.emit("error:msg", "Join/claim a team seat before taking over host control.");
    }
    const token = socket.data.sessionToken || makeToken();
    socket.data.sessionToken = token;
    room.hostToken = token;
    room.hostSocketId = socket.id;
    room.hostOnline = true;
    room.hostOfflineSince = null;
    room.host = claimantTeam.owner || socket.data.username || claimantTeam.id;

    pushActivity(
      room,
      `Host failover: <strong>${claimantTeam.id} (${room.host})</strong> took temporary host control while original host is offline.`,
      "system"
    );
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("room:reclaimHost", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    if (!isOriginalHost(room, socket)) {
      return socket.emit("error:msg", "Only the original room host can reclaim host control.");
    }
    room.hostToken = room.originalHostToken;
    room.hostSocketId = socket.id;
    room.hostOnline = true;
    room.hostOfflineSince = null;
    room.host = socket.data.username || room.originalHostName || room.host;

    pushActivity(room, `Original host <strong>${room.host}</strong> reclaimed host control.`, "system");
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("room:transferHost", ({ targetTeamId } = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    if (!isOriginalHost(room, socket)) {
      return socket.emit("error:msg", "Only the original host can transfer host control.");
    }
    const target = room.teams.find((t) => t.id === targetTeamId && !t.isBot && t.online && t.ownerToken);
    if (!target) {
      return socket.emit("error:msg", "Select an online human player to transfer host control to.");
    }
    room.hostToken = target.ownerToken;
    room.hostSocketId = target.socketId;
    room.hostOnline = true;
    room.hostOfflineSince = null;
    room.host = target.owner || target.id;

    pushActivity(
      room,
      `Host transferred: <strong>${target.id} (${room.host})</strong> is now the active room host.`,
      "system"
    );
    if (target.socketId) {
      io.to(target.socketId).emit("host:status", {
        isHost: true,
        isOriginalHost: false,
        canReclaim: false,
      });
    }
    socket.emit("host:status", {
      isHost: false,
      isOriginalHost: true,
      canReclaim: true,
    });
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("room:leave", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return socket.emit("room:left");
    const team = room.teams.find((t) => t.socketId === socket.id);
    if (team && !team.isBot) {
      team.socketId = null;
      team.online = false;
    }
    if (room.hostSocketId === socket.id) {
      room.hostSocketId = null;
      room.hostOnline = false;
      room.hostOfflineSince = Date.now();
    }
    socket.leave(room.code);
    socket.data.roomCode = null;
    socket.emit("room:left");
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("team:claim", ({ teamId, username, sessionToken } = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const claimName = String(username || socket.data.username || "").trim();
    if (!claimName) return socket.emit("error:msg", "Please enter your username first.");

    const team = room.teams.find((t) => t.id === teamId);
    if (!team) return;
    if (team.isBot) return socket.emit("error:msg", `${teamId} is currently controlled by a Bot.`);
    if (team.owner && team.socketId && team.socketId !== socket.id && team.online) {
      return socket.emit("error:msg", `${teamId} is already claimed by ${team.owner}.`);
    }

    for (const t of room.teams) {
      if (t.socketId === socket.id && t.id !== team.id && !t.isBot) {
        t.owner = null;
        t.ownerToken = null;
        t.socketId = null;
        t.online = false;
      }
    }

    const token = sessionToken || socket.data.sessionToken || makeToken();
    socket.data.username = claimName;
    socket.data.sessionToken = token;

    team.owner = claimName;
    team.ownerToken = token;
    team.socketId = socket.id;
    team.online = true;

    socket.emit("team:claimed", { teamId: team.id, sessionToken: token });
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
  });

  socket.on("bot:add", ({ teamId } = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !isSocketHost(room, socket)) {
      return socket.emit("error:msg", "Only the host can add bots.");
    }
    const team = room.teams.find((t) => t.id === teamId);
    if (!team) return;
    if (team.owner || team.isBot) {
      return socket.emit("error:msg", `${teamId} is already occupied.`);
    }

    const usedNames = new Set(room.teams.filter((t) => t.isBot).map((t) => t.owner));
    const botName = BOT_NAMES.find((n) => !usedNames.has(n)) || `Bot-${team.id}`;

    team.isBot = true;
    team.owner = botName;
    team.ownerToken = null;
    team.socketId = null;
    team.online = true;

    pushActivity(room, `Host added <strong>${botName}</strong> to <strong>${team.id}</strong>.`, "system");
    io.to(room.code).emit("room:state", serializeRoom(room));
    broadcastLobby();
    if (room.phase === "LIVE") scheduleBotBid(room);
  });

  socket.on("bot:remove", ({ teamId } = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !isSocketHost(room, socket) || room.phase !== "WAITING") {
      return socket.emit("error:msg", "Bots can only be removed by the host before starting.");
    }
    const team = room.teams.find((t) => t.id === teamId);
    if (!team || !team.isBot) return;

    const oldName = team.owner;
    team.isBot = false;
    team.owner = null;
    team.ownerToken = null;
    team.socketId = null;
    team.online = false;

    pushActivity(room, `Host removed <strong>${oldName}</strong> from <strong>${team.id}</strong>.`, "system");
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
    room.isUnsoldRound = false;
    room.unsoldRoundTotal = 0;
    pushActivity(room, "Auction started! Players are drawn in strict IPL set order.", "system");
    broadcastLobby();
    startNextLotFromDraw(room, 0);
    cb?.({ ok: true });
  });

  socket.on("auction:requestUnsoldList", (cb) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return cb?.({ ok: false, error: "Room not found." });
    if (!isSocketHost(room, socket)) {
      return cb?.({ ok: false, error: "Only the host can start the unsold auction." });
    }
    const players = getUnsoldPlayersList(room);
    if (!players.length) {
      return cb?.({ ok: false, error: "No unsold players available." });
    }
    cb?.({ ok: true, players });
  });

  socket.on("auction:startUnsold", (payload = {}, cb) => {
    const callback = typeof payload === "function" ? payload : cb;
    const selectedKeys =
      typeof payload === "object" && Array.isArray(payload?.playerKeys)
        ? payload.playerKeys
        : null;

    const room = rooms.get(socket.data.roomCode);
    if (!room) return callback?.({ ok: false, error: "Room not found." });
    if (!isSocketHost(room, socket)) {
      return callback?.({ ok: false, error: "Only the host can start the unsold auction." });
    }
    if (room.isUnsoldRound) {
      return callback?.({ ok: false, error: "Unsold auction is already in progress." });
    }

    if (room.phase === "LIVE" && room.currentPlayer && room.currentPlayer.status === "live") {
      room.resolvedCounter += 1;
      room.currentPlayer.status = "unsold";
      room.currentPlayer.resolvedSeq = room.resolvedCounter;
    }

    const started = startUnsoldRound(room, selectedKeys);
    if (!started) {
      return callback?.({ ok: false, error: "No selected unsold players available." });
    }
    callback?.({ ok: true });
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
    pushActivity(room, `SKIPPED (Host): <strong>${player.name}</strong>`, "system");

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

    pushActivity(
      room,
      `SET SKIPPED (Host): <strong>${currentSet}</strong> (${skippedCount} players skipped)`,
      "system"
    );
    io.to(room.code).emit("auction:gavel", {
      isSold: false,
      title: "SET SKIPPED",
      detail: `${currentSet} skipped by host`,
      color: "#f59e0b",
    });
    startNextLotFromDraw(room, room.drawPos + 1);
  });

  socket.on("bid:place", (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== "LIVE" || room.paused || room.resolvingLot || !room.currentPlayer) return;

    const expectedLotKey = payload?.lotKey;
    const expectedBidSeq = payload?.bidSeq;
    const expectedAmount = Number(payload?.expectedAmount);
    const currentLotKey = `${room.currentPlayer.key}-${room.drawPos}`;

    if (expectedLotKey && expectedLotKey !== currentLotKey) {
      return socket.emit("bid:alert", "Lot changed — stale bid ignored.");
    }

    const team = room.teams.find((t) => t.socketId === socket.id && !t.isBot);
    if (!team || room.highestTeamId === team.id) return;

    const bidAmount = room.highestTeamId ? room.nextBid : room.currentBid;

    if (typeof expectedBidSeq === "number") {
      if (expectedBidSeq < room.bidSeq - 1 || expectedBidSeq > room.bidSeq) {
        return socket.emit("bid:alert", "Bid updated — stale bid ignored.");
      }
    }

    if (Number.isFinite(expectedAmount) && expectedAmount > 0) {
      const step = getDynamicIncrement(room.incrementRules, bidAmount, room.maxPurse);
      const maxFairJump = Math.max(step, 0.5);
      if (bidAmount - expectedAmount > maxFairJump + 0.001) {
        return socket.emit("bid:alert", "Price jumped — stale bid ignored.");
      }
      if (expectedAmount - bidAmount > 0.001) {
        return socket.emit("bid:alert", "Stale bid ignored.");
      }
    }

    const res = applyBid(room, team, bidAmount);
    if (!res.ok) socket.emit("bid:alert", res.reason);
  });

  socket.on("auction:pause", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !isSocketHost(room, socket) || room.phase !== "LIVE") return;
    if (!room.paused) {
      room.paused = true;
      room.timeLeft = Math.max(0, +((room.timerEndsAt - Date.now()) / 1000).toFixed(1));
      room.timerEndsAt = null;
      if (room.botTimeout) {
        clearTimeout(room.botTimeout);
        room.botTimeout = null;
      }
    } else {
      room.paused = false;
      room.timerEndsAt = Date.now() + room.timeLeft * 1000;
      scheduleBotBid(room);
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

  socket.on("settings:request", (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const type = String(payload?.type || "Setting").trim();
    const note = String(payload?.note || "").trim();
    if (!note) return socket.emit("error:msg", "Enter a suggested value or reason.");
    const team = room.teams.find((t) => t.socketId === socket.id);
    const sender = team?.id || socket.data.username || "Spectator";
    pushActivity(
      room,
      `<span class="msg-tag msg-tag-req">REQUEST</span> Request from <strong>${sender}</strong> (${type}): ${note}`,
      "request"
    );
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("chat:send", (msg) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const clean = String(msg || "").trim().slice(0, 200);
    if (!clean) return;
    const team = room.teams.find((t) => t.socketId === socket.id);
    const sender = team?.id || socket.data.username || "Guest";
    pushActivity(
      room,
      `<span class="msg-tag">CHAT</span> <strong>${sender}:</strong> ${clean}`,
      "chat"
    );
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("disconnect", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.socketId === socket.id);
    if (team && !team.isBot) {
      team.socketId = null;
      team.online = false;
    }
    if (room.hostSocketId === socket.id) {
      room.hostSocketId = null;
      room.hostOnline = false;
      room.hostOfflineSince = Date.now();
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
