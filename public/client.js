// public/client.js
const socket = io();
const CATEGORIES = ["Batter", "Wicketkeeper", "All-Rounder", "Bowler"];
const SET11_STORAGE_KEY = "ipl_auction_set11_v1";
const USERNAME_STORAGE_KEY = "ipl_auction_username_v1";
const SESSION_STORAGE_KEY = "ipl_auction_session_v1";
const ACTIVITY_HIGHLIGHT_MS = 60000;

function defaultRulesForPurse(maxPurse = 120) {
  const cap = Number(maxPurse) || 120;
  return [
    { min: 0.2, max: 1.0, inc: 0.2 },
    { min: 1.0, max: 5.0, inc: 0.25 },
    { min: 5.0, max: cap, inc: 0.5 },
  ];
}

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveSession(patch) {
  try {
    const next = { ...loadSession(), ...patch };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

function clearRoomSession() {
  saveSession({ roomCode: null, teamId: null });
}

const savedSession = loadSession();
const savedUsername = (() => {
  try {
    return (localStorage.getItem(USERNAME_STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
})();

const clientState = {
  edition: "mega_2025",
  username: savedUsername || savedSession.username || "",
  sessionToken: savedSession.sessionToken || "",
  myTeamId: savedSession.teamId || null,
  isHostFlag: false,
  isOriginalHostFlag: false,
  canReclaimHostFlag: false,
  pendingInviteCode: null,
  selectedSquadTeamId: null,
  playerFilter: "upcoming",
  room: null,
  lastRoom: null,
  lastBidValue: null,
  lastLotKey: null,
  bidInFlight: false,
  bidCooldownUntil: 0,
  clockOffsetMs: 0,
  buzzerEnabled: true,
  lastBeepSec: null,
  audioCtx: null,
  dragKey: null,
  selectedMoveKey: null,
  pendingSkipAction: null,
  set11Layouts: {},
  summaryViews: {},
  summaryOpen: {},
  unsoldCandidates: [],
  unsoldSelectedKeys: new Set(),
  toastHandle: null,
  panelAnimHandle: null,
  creatingRoom: false,
  settingsDirty: false,
  settingsInitializedForRoom: null,
  incrementRules: defaultRulesForPurse(120),
};

const $ = (id) => document.getElementById(id);
const fmtCr = (n) => `₹${Number(n || 0).toFixed(2)} Cr`;

function normalizeRole(role) {
  const r = String(role || "").trim().toLowerCase();
  if (r.includes("wk") || r.includes("keeper")) return "Wicketkeeper";
  if (r.includes("all") || r.includes("rounder")) return "All-Rounder";
  if (r.includes("bowl") || r.includes("spin") || r.includes("fast")) return "Bowler";
  if (r.includes("bat")) return "Batter";
  return "Other";
}

function persistUsername(name) {
  const clean = String(name || "").trim();
  clientState.username = clean;
  if ($("input-username")) $("input-username").value = clean;
  try {
    if (clean) localStorage.setItem(USERNAME_STORAGE_KEY, clean);
  } catch {
    // Ignore storage errors
  }
  saveSession({ username: clean });
}

function requireUsername() {
  const inputVal = ($("input-username")?.value || "").trim();
  const name = inputVal || clientState.username.trim();
  if (!name) {
    showToast("Please enter your username first.");
    $("input-username")?.focus();
    return null;
  }
  persistUsername(name);
  return name;
}

function showToast(msg) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(clientState.toastHandle);
  clientState.toastHandle = setTimeout(() => el.classList.add("hidden"), 2500);
}

function setBidLimitAlert(msg) {
  const el = $("bid-limit-alert");
  if (!el) return;
  el.textContent = msg || "";
  el.classList.toggle("hidden", !msg);
}

function statusHTML(online, isBot = false) {
  if (isBot) return `<span class="online-dot is-bot">● Bot</span>`;
  return online
    ? `<span class="online-dot is-online">● Online</span>`
    : `<span class="online-dot is-offline">● Offline</span>`;
}

function isHost() {
  const room = clientState.room;
  if (!room) return false;
  return Boolean(clientState.isHostFlag || room.hostSocketId === socket.id);
}

function getDynamicIncrement(rules, price) {
  const sorted = [...(rules || [])].sort((a, b) => a.min - b.min);
  for (const r of sorted) {
    if (price >= r.min && price < r.max) return Number(r.inc) || 0.25;
  }
  return sorted.length ? Number(sorted[sorted.length - 1].inc) || 0.5 : 0.25;
}

function loadSet11Layouts() {
  try {
    return JSON.parse(localStorage.getItem(SET11_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function getTeamLayout(roomCode, teamId) {
  const key = `${roomCode || "default"}:${teamId}`;
  if (!clientState.set11Layouts[key]) {
    const persisted = loadSet11Layouts();
    const saved = persisted[key] || {};
    clientState.set11Layouts[key] = {
      xiKeys: Array.isArray(saved.xiKeys) ? [...saved.xiKeys] : Array.from({ length: 11 }, () => null),
      subKeys: Array.isArray(saved.subKeys) ? [...saved.subKeys] : [],
      captainKey: saved.captainKey || null,
      viceCaptainKey: saved.viceCaptainKey || null,
      wkKey: saved.wkKey || null,
    };
  }
  return clientState.set11Layouts[key];
}

function saveTeamLayout(roomCode, teamId, layout) {
  const key = `${roomCode || "default"}:${teamId}`;
  clientState.set11Layouts[key] = {
    xiKeys: [...layout.xiKeys],
    subKeys: [...layout.subKeys],
    captainKey: layout.captainKey || null,
    viceCaptainKey: layout.viceCaptainKey || null,
    wkKey: layout.wkKey || null,
  };
  try {
    const persisted = loadSet11Layouts();
    persisted[key] = clientState.set11Layouts[key];
    localStorage.setItem(SET11_STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // Ignore storage quota errors
  }
}

function syncLayoutToServer(room, team) {
  if (!room || !team || team.isBot) return;
  if (team.id !== clientState.myTeamId) return;
  socket.emit("set11:sync", {
    teamId: team.id,
    xiKeys: team.xiSlots.map((p) => (p ? p.key : null)),
    subKeys: team.subSlots.map((p) => p.key),
    captainKey: team.roles?.captainKey || null,
    viceCaptainKey: team.roles?.viceCaptainKey || null,
    wkKey: team.roles?.wkKey || null,
  });
}

function getRoleBadgesHTML(layout, playerKey) {
  if (!layout || !playerKey) return "";
  const tags = [];
  if (layout.captainKey === playerKey) tags.push(`<span class="role-tag role-tag-c">(C)</span>`);
  if (layout.viceCaptainKey === playerKey) tags.push(`<span class="role-tag role-tag-vc">(VC)</span>`);
  if (layout.wkKey === playerKey) tags.push(`<span class="role-tag role-tag-wk">(WK)</span>`);
  return tags.length ? ` ${tags.join(" ")}` : "";
}

function getRolePlainTags(layout, playerKey) {
  if (!layout || !playerKey) return "";
  const tags = [];
  if (layout.captainKey === playerKey) tags.push("(C)");
  if (layout.viceCaptainKey === playerKey) tags.push("(VC)");
  if (layout.wkKey === playerKey) tags.push("(WK)");
  return tags.length ? ` ${tags.join(" ")}` : "";
}

function playAlertBeep(urgent = false) {
  if (!clientState.buzzerEnabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!clientState.audioCtx) clientState.audioCtx = new AudioContext();
    const ctx = clientState.audioCtx;
    if (ctx.state === "suspended") ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? "sawtooth" : "triangle";
    osc.frequency.value = urgent ? 960 : 740;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // Ignore autoplay blocks
  }
}

$("btn-buzzer-toggle").onclick = () => {
  clientState.buzzerEnabled = !clientState.buzzerEnabled;
  $("btn-buzzer-toggle").textContent = clientState.buzzerEnabled ? "🔔 ON" : "🔕 OFF";
  showToast(clientState.buzzerEnabled ? "Sub-5s alert buzzer enabled." : "Sub-5s alert buzzer muted.");
};

function renderRulesInto(containerId, inputClass) {
  $(containerId).innerHTML = clientState.incrementRules
    .map(
      (r, i) => `
      <div class="rule-row">
        <div>
          <label>From (₹ Cr)</label>
          <input type="number" step="0.05" min="0" value="${r.min}" data-idx="${i}" data-field="min" class="${inputClass}" />
        </div>
        <div>
          <label>To (₹ Cr)</label>
          <input type="number" step="0.05" min="0" value="${r.max}" data-idx="${i}" data-field="max" class="${inputClass}" />
        </div>
        <div>
          <label>Increment (₹ Cr)</label>
          <input type="number" step="0.05" min="0.05" value="${r.inc}" data-idx="${i}" data-field="inc" class="${inputClass}" />
        </div>
        <button class="btn-danger btn-sm" type="button" onclick="removeRule(${i})">Remove</button>
      </div>`
    )
    .join("");
}

window.removeRule = (idx) => {
  if (clientState.incrementRules.length <= 1) return;
  clientState.incrementRules.splice(idx, 1);
  renderRulesInto("lobby-increment-rules", "lobby-rule-input");
  clientState.settingsDirty = false;
  renderRulesInto("increment-rules-container", "rule-input");
};

function readRulesFrom(inputClass) {
  const inputs = [...document.querySelectorAll(`.${inputClass}`)];
  if (!inputs.length) return clientState.incrementRules;
  const fallbackMax =
    clientState.room?.maxPurse ||
    Number($("lobby-max-purse")?.value) ||
    120;
  const map = new Map();
  for (const el of inputs) {
    const idx = Number(el.dataset.idx);
    if (!map.has(idx)) map.set(idx, { min: 0, max: fallbackMax, inc: 0.25 });
    map.get(idx)[el.dataset.field] = Math.max(0, Number(el.value) || 0);
  }
  return [...map.values()];
}

$("input-username").addEventListener("input", () => {
  persistUsername($("input-username").value);
});

$("lobby-max-purse").addEventListener("change", () => {
  const purse = Math.max(20, Math.min(250, Number($("lobby-max-purse").value) || 120));
  $("lobby-max-purse").value = purse;
  clientState.incrementRules = readRulesFrom("lobby-rule-input");
  if (clientState.incrementRules.length) {
    clientState.incrementRules[clientState.incrementRules.length - 1].max = purse;
  }
  renderRulesInto("lobby-increment-rules", "lobby-rule-input");
});

function showView(viewId) {
  ["view-lobby", "view-waiting", "view-auction", "view-summary"].forEach((id) => {
    $(id).classList.toggle("hidden", id !== viewId);
  });
}

setInterval(() => {
  if (!socket.connected) return;
  const now = performance.now();
  socket.emit("ping:check", now, (sentAt) => {
    const ms = Math.max(1, Math.round(performance.now() - sentAt));
    const el = $("ping-indicator");
    if (!el) return;
    el.textContent = `● ${ms} ms`;
    el.style.color = ms < 60 ? "var(--success)" : "var(--warning)";
  });
}, 2500);

function resetCreateButton() {
  clientState.creatingRoom = false;
  const btn = $("btn-create-room");
  if (btn) btn.disabled = false;
}

function attemptAutoRejoin() {
  const urlRoom = new URLSearchParams(location.search).get("room")?.trim().toUpperCase();

  if (!urlRoom) {
    clearRoomSession();
    showView("view-lobby");
    return;
  }

  const sess = loadSession();
  if (sess.sessionToken || clientState.username || sess.username) {
    socket.emit("room:rejoin", {
      code: urlRoom,
      username: clientState.username || sess.username || "",
      sessionToken: sess.sessionToken || clientState.sessionToken || "",
    });
    return;
  }

  clientState.pendingInviteCode = urlRoom;
  $("modal-room-code-label").textContent = `Room ${urlRoom}`;
  $("modal-username-input").value = clientState.username || "";
  $("modal-username").classList.remove("hidden");
}

$("btn-cancel-username-modal").onclick = () => {
  clientState.pendingInviteCode = null;
  $("modal-username").classList.add("hidden");
};

$("btn-confirm-username-modal").onclick = () => {
  const name = ($("modal-username-input").value || "").trim();
  if (!name) return showToast("Please enter a username.");
  persistUsername(name);
  const code = clientState.pendingInviteCode;
  clientState.pendingInviteCode = null;
  $("modal-username").classList.add("hidden");
  if (code) {
    socket.emit("room:join", {
      code,
      username: name,
      sessionToken: clientState.sessionToken,
    });
  }
};

socket.on("connect", () => {
  attemptAutoRejoin();
});

socket.on("host:status", ({ isHost: h, isOriginalHost: orig, canReclaim: rec }) => {
  clientState.isHostFlag = Boolean(h);
  clientState.isOriginalHostFlag = Boolean(orig);
  clientState.canReclaimHostFlag = Boolean(rec);
  if (clientState.room) renderAuction(clientState.room);
});

socket.on("room:needUsername", ({ code }) => {
  clientState.pendingInviteCode = code;
  $("modal-room-code-label").textContent = `Room ${code}`;
  $("modal-username-input").value = clientState.username || "";
  $("modal-username").classList.remove("hidden");
});

socket.on("room:rejoinFailed", () => {
  clearRoomSession();
  showView("view-lobby");
});

socket.on("connect_error", () => {
  resetCreateButton();
  showToast("Cannot reach auction server. Check that it is running.");
});

socket.on("disconnect", () => {
  resetCreateButton();
  clientState.bidInFlight = false;
});

socket.on("error:msg", (msg) => {
  resetCreateButton();
  clientState.bidInFlight = false;
  $("btn-start-game").disabled = false;
  showToast(msg);
});

socket.on("bid:alert", (msg) => {
  clientState.bidInFlight = false;
  setBidLimitAlert(msg);
});

socket.on("lobby:rooms", (rooms) => {
  const el = $("public-rooms-list");
  if (!rooms || !rooms.length) {
    el.innerHTML = `<p class="muted">No open public rooms right now. Create one above.</p>`;
    return;
  }
  el.innerHTML = rooms
    .map(
      (r) => `
      <div class="list-item">
        <div><strong>#${r.code}</strong> <span class="muted">• ${r.edition || "Mega Auction 2025"} • Host: ${r.host} • ${r.joined}/10 teams • ${r.phase}</span></div>
        <button class="btn-primary btn-sm" onclick="joinRoomByCode('${r.code}')">Join</button>
      </div>`
    )
    .join("");
});

window.joinRoomByCode = (code) => {
  const username = requireUsername();
  if (!username) return;
  socket.emit("room:join", {
    code,
    username,
    sessionToken: clientState.sessionToken,
  });
};

$("btn-lobby-add-rule").onclick = () => {
  clientState.incrementRules = readRulesFrom("lobby-rule-input");
  const last = clientState.incrementRules[clientState.incrementRules.length - 1];
  const start = last ? last.max : 0;
  clientState.incrementRules.push({ min: start, max: start + 5, inc: 0.5 });
  renderRulesInto("lobby-increment-rules", "lobby-rule-input");
};

$("btn-create-room").onclick = () => {
  if (clientState.creatingRoom) return;
  if (!socket.connected) {
    return showToast("Disconnected from server. Reconnecting...");
  }
  const username = requireUsername();
  if (!username) return;

  clientState.incrementRules = readRulesFrom("lobby-rule-input");
  const maxSquad = Math.max(11, Math.min(25, Number($("lobby-max-squad").value) || 25));
  const maxOverseas = Math.max(1, Math.min(8, Number($("lobby-max-os").value) || 8));
  const maxPurse = Math.max(20, Math.min(250, Number($("lobby-max-purse").value) || 120));
  const bidTime = Math.max(5, Math.min(25, Number($("lobby-bid-time").value) || 15));

  $("lobby-max-squad").value = maxSquad;
  $("lobby-max-os").value = maxOverseas;
  $("lobby-max-purse").value = maxPurse;
  $("lobby-bid-time").value = bidTime;

  clientState.creatingRoom = true;
  $("btn-create-room").disabled = true;

  socket.emit("room:create", {
    edition: "mega_2025",
    username,
    sessionToken: clientState.sessionToken,
    roomType: $("select-room-type").value,
    maxSquad,
    maxOverseas,
    maxPurse,
    bidTime,
    incrementRules: clientState.incrementRules,
  });
};

$("btn-join-room").onclick = () => {
  const code = $("input-join-code").value.trim().toUpperCase();
  if (!code) return showToast("Enter a room code first.");
  window.joinRoomByCode(code);
};

$("btn-copy-link").onclick = () => {
  navigator.clipboard?.writeText($("invite-link-input").value);
  showToast("Invite link copied to clipboard!");
};

$("btn-back-lobby").onclick = () => {
  clearRoomSession();
  socket.emit("room:leave");
};

socket.on("room:left", () => {
  resetCreateButton();
  clientState.room = null;
  clientState.lastRoom = null;
  clientState.myTeamId = null;
  clientState.isHostFlag = false;
  clientState.isOriginalHostFlag = false;
  clientState.canReclaimHostFlag = false;
  clientState.selectedMoveKey = null;
  clientState.lastLotKey = null;
  clientState.bidInFlight = false;
  clientState.settingsDirty = false;
  clientState.settingsInitializedForRoom = null;
  setBidLimitAlert("");
  syncActivitiesTabDot(null);
  $("panel-lot-anim")?.classList.add("hidden");
  $("bid-bar-wrap")?.classList.remove("lot-resolved");
  const url = new URL(location.href);
  url.searchParams.delete("room");
  history.replaceState(null, "", url.toString());
  showView("view-lobby");
});

socket.on("room:joined", ({ code, teamId, sessionToken }) => {
  resetCreateButton();
  if (sessionToken) clientState.sessionToken = sessionToken;
  clientState.myTeamId = teamId || null;
  saveSession({
    roomCode: code,
    teamId: teamId || null,
    sessionToken: clientState.sessionToken,
    username: clientState.username,
  });
  const url = new URL(location.href);
  url.searchParams.set("room", code);
  history.replaceState(null, "", url.toString());
});

socket.on("team:claimed", ({ teamId, sessionToken }) => {
  if (sessionToken) clientState.sessionToken = sessionToken;
  clientState.myTeamId = teamId;
  saveSession({ teamId, sessionToken: clientState.sessionToken, username: clientState.username });
  showToast(`Joined as ${teamId}!`);
});

// Selective Unsold Auction Modal
socket.on("auction:unsoldSelectionPrompt", ({ players = [] }) => {
  if (!isHost() || !players.length) return;
  clientState.unsoldCandidates = players;
  clientState.unsoldSelectedKeys = new Set(players.map((p) => p.key));
  renderUnsoldSelectionModal();
  $("modal-unsold-select")?.classList.remove("hidden");
});

function renderUnsoldSelectionModal() {
  const listEl = $("unsold-select-list");
  const countEl = $("unsold-select-count");
  if (!listEl || !countEl) return;

  const total = clientState.unsoldCandidates.length;
  const selected = clientState.unsoldSelectedKeys.size;
  countEl.textContent = `${selected} / ${total} selected`;

  listEl.innerHTML = clientState.unsoldCandidates
    .map((p) => {
      const checked = clientState.unsoldSelectedKeys.has(p.key) ? "checked" : "";
      const osTag = p.nationality === "Overseas" ? ` <span class="badge badge-os">OS</span>` : "";
      return `
        <label class="unsold-check-row">
          <span class="row" style="gap: 8px; flex: 1; min-width: 0;">
            <input type="checkbox" data-unsold-key="${p.key}" ${checked} />
            <span><strong>${p.name}</strong>${osTag} <span class="muted">• ${p.role}</span></span>
          </span>
          <span class="mono" style="color: var(--gold);">Base ${fmtCr(p.basePrice)}</span>
        </label>`;
    })
    .join("");

  listEl.querySelectorAll("input[data-unsold-key]").forEach((cb) => {
    cb.addEventListener("change", () => {
      const key = cb.dataset.unsoldKey;
      if (cb.checked) clientState.unsoldSelectedKeys.add(key);
      else clientState.unsoldSelectedKeys.delete(key);
      countEl.textContent = `${clientState.unsoldSelectedKeys.size} / ${total} selected`;
    });
  });
}

$("btn-unsold-select-all")?.addEventListener("click", () => {
  clientState.unsoldSelectedKeys = new Set(clientState.unsoldCandidates.map((p) => p.key));
  renderUnsoldSelectionModal();
});

$("btn-unsold-clear-all")?.addEventListener("click", () => {
  clientState.unsoldSelectedKeys = new Set();
  renderUnsoldSelectionModal();
});

$("btn-cancel-unsold-select")?.addEventListener("click", () => {
  $("modal-unsold-select")?.classList.add("hidden");
});

$("btn-confirm-unsold-select")?.addEventListener("click", () => {
  const keys = [...clientState.unsoldSelectedKeys];
  if (!keys.length) return showToast("Select at least one unsold player.");
  $("modal-unsold-select")?.classList.add("hidden");
  socket.emit("auction:startUnsold", { playerKeys: keys }, (res) => {
    if (res && res.ok === false) showToast(res.error || "Unable to start unsold auction.");
  });
});

socket.on("auction:gavel", ({ isSold, title, detail, color }) => {
  clientState.lastBeepSec = null;
  clientState.bidInFlight = false;
  const wrap = $("bid-bar-wrap");
  const overlay = $("panel-lot-anim");
  const stamp = $("panel-lot-stamp");
  const sub = $("panel-lot-sub");
  if (!wrap || !overlay || !stamp || !sub) return;

  const stampColor = isSold ? color || "#facc15" : "#ef4444";
  overlay.style.setProperty("--stamp-color", stampColor);

  stamp.style.animation = "none";
  sub.style.animation = "none";
  void stamp.offsetWidth;
  stamp.style.animation = "";
  sub.style.animation = "";

  stamp.textContent = title;
  sub.textContent = detail;

  wrap.classList.add("lot-resolved");
  overlay.classList.remove("hidden");

  clearTimeout(clientState.panelAnimHandle);
  clientState.panelAnimHandle = setTimeout(() => {
    overlay.classList.add("hidden");
    wrap.classList.remove("lot-resolved");
  }, 1550);
});

socket.on("auction:tick", ({ timeLeft, timerEndsAt, paused }) => {
  if (!clientState.room) return;
  clientState.room.timeLeft = timeLeft;
  clientState.room.timerEndsAt = timerEndsAt;
  clientState.room.paused = paused;
});

socket.on("room:state", (room) => {
  resetCreateButton();
  clientState.room = room;
  clientState.lastRoom = room;
  clientState.bidInFlight = false;
  clientState.incrementRules = room.incrementRules || clientState.incrementRules;
  clientState.isHostFlag = room.hostSocketId === socket.id;

  const mineBySocket = room.teams.find((t) => !t.isBot && t.socketId === socket.id);
  if (mineBySocket) {
    clientState.myTeamId = mineBySocket.id;
    saveSession({ roomCode: room.code, teamId: mineBySocket.id });
  }

  if (room.phase === "WAITING") {
    showView("view-waiting");
    renderWaiting(room);
  } else if (room.phase === "LIVE") {
    showView("view-auction");
    renderAuction(room);
  } else if (room.phase === "ENDED") {
    showView("view-summary");
    renderSummary(room);
  }
});

function renderTimerFrame() {
  const room = clientState.room;
  if (!room || room.phase !== "LIVE") {
    requestAnimationFrame(renderTimerFrame);
    return;
  }

  const durationMs = Math.max(1000, room.timerDurationMs || room.bidTime * 1000 || 15000);
  let remainingMs;

  if (room.paused || !room.timerEndsAt) {
    remainingMs = Math.max(0, (room.timeLeft || 0) * 1000);
  } else {
    const serverNow = Date.now() + clientState.clockOffsetMs;
    remainingMs = Math.max(0, room.timerEndsAt - serverNow);
  }

  const pct = Math.max(0, Math.min(1, remainingMs / durationMs));
  const secs = (remainingMs / 1000).toFixed(1);
  const wholeSec = Math.ceil(remainingMs / 1000);

  if (!room.paused && remainingMs > 0 && remainingMs < 5000 && wholeSec !== clientState.lastBeepSec) {
    clientState.lastBeepSec = wholeSec;
    playAlertBeep(wholeSec <= 2);
  }

  const pill = $("timer-display");
  pill.textContent = room.paused ? `Paused (${secs}s)` : `${secs}s`;
  pill.classList.toggle("timer-danger", remainingMs <= 5000 && !room.paused);

  const fill = $("timer-fill");
  fill.style.transform = `scaleX(${pct})`;
  if (pct > 0.5) fill.style.backgroundColor = "#22c55e";
  else if (pct > 0.25) fill.style.backgroundColor = "#f59e0b";
  else fill.style.backgroundColor = "#ef4444";

  requestAnimationFrame(renderTimerFrame);
}
requestAnimationFrame(renderTimerFrame);

function renderWaiting(room) {
  $("room-title").textContent = `Room Code: ${room.code}`;
  $("room-meta").textContent = `Mega Auction 2025 • ${room.roomType === "public" ? "Public" : "Private"} • Purse: ₹${room.maxPurse}Cr • Max Squad: ${room.maxSquad} • Max OS: ${room.maxOverseas} • Timer: ${room.bidTime}s`;
  $("invite-link-input").value = `${location.origin}${location.pathname}?room=${room.code}`;

  const joinedCount = room.teams.filter((t) => t.owner || t.isBot).length;
  $("joined-count-badge").textContent = `${joinedCount} / 10 Teams Joined`;
  const host = isHost();

  $("waiting-teams-grid").innerHTML = room.teams
    .map((t) => {
      const isMine = t.id === clientState.myTeamId;
      const cls = `team-tile ${isMine ? "selected" : ""} ${t.owner && !isMine ? "taken" : ""}`;
      const label = t.owner ? t.owner : "Open";
      let botAction = "";
      if (host && !t.owner && !t.isBot) {
        botAction = `<button type="button" class="btn-ghost btn-sm bot-btn" onclick="event.stopPropagation(); addBot('${t.id}')">+ Bot</button>`;
      } else if (host && t.isBot) {
        botAction = `<button type="button" class="btn-danger btn-sm bot-btn" onclick="event.stopPropagation(); removeBot('${t.id}')">Remove Bot</button>`;
      }
      return `
        <div class="${cls}" onclick="claimTeam('${t.id}')">
          <div class="team-code">
            <span class="dot" style="background:${t.color};color:${t.color}"></span>
            <span>${t.id}</span>
            ${t.owner ? statusHTML(t.online, t.isBot) : ""}
          </div>
          <div class="muted" style="font-size:0.66rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${label}</div>
          ${botAction ? `<div style="margin-top:4px;">${botAction}</div>` : ""}
        </div>`;
    })
    .join("");

  $("btn-start-game").classList.toggle("hidden", !host);
  $("btn-start-game").disabled = !host;
}

window.addBot = (teamId) => socket.emit("bot:add", { teamId });
window.removeBot = (teamId) => socket.emit("bot:remove", { teamId });

window.claimTeam = (teamId) => {
  const username = requireUsername();
  if (!username) return;
  socket.emit("team:claim", { teamId, username, sessionToken: clientState.sessionToken });
};

function requestAuctionStart() {
  $("btn-start-game").disabled = true;
  socket.emit("auction:start", (res) => {
    if (res && res.ok === false) {
      $("btn-start-game").disabled = false;
      showToast(res.error || "Unable to start auction.");
    }
  });
}

$("btn-start-game").onclick = () => {
  const room = clientState.room;
  if (!room) return showToast("Room state not ready yet.");
  if (!isHost()) return showToast("Only the room host can start the auction.");
  if (!clientState.myTeamId) return showToast("Please pick a team first!");
  const joinedCount = room.teams.filter((t) => t.owner || t.isBot).length;
  if (joinedCount < 10) {
    $("modal-warning-text").textContent = `Only ${joinedCount} teams joined. Are you sure you want to start the game?`;
    $("modal-warning").classList.remove("hidden");
  } else {
    requestAuctionStart();
  }
};

$("btn-cancel-start").onclick = () => $("modal-warning").classList.add("hidden");
$("btn-confirm-start").onclick = () => {
  $("modal-warning").classList.add("hidden");
  requestAuctionStart();
};

function openSkipConfirm(action) {
  if (!isHost() || !clientState.room?.currentPlayer) return;
  clientState.pendingSkipAction = action;
  if (action === "player") {
    $("skip-modal-title").textContent = "Skip Current Player?";
    $("skip-modal-text").textContent = `Are you sure you want to skip ${clientState.room.currentPlayer.name}? They will be marked unsold.`;
  } else {
    $("skip-modal-title").textContent = "Skip Current Set?";
    $("skip-modal-text").textContent = `Are you sure you want to skip all remaining players in "${clientState.room.currentPlayer.set}"?`;
  }
  $("modal-skip-confirm").classList.remove("hidden");
}

$("btn-settings-skip-player").onclick = () => openSkipConfirm("player");
$("btn-settings-skip-set").onclick = () => openSkipConfirm("set");

function openUnsoldConfirm() {
  const room = clientState.room;
  if (!room || !isHost()) return;
  socket.emit("auction:requestUnsoldList", (res) => {
    if (res?.ok && Array.isArray(res.players) && res.players.length) {
      clientState.unsoldCandidates = res.players;
      clientState.unsoldSelectedKeys = new Set(res.players.map((p) => p.key));
      renderUnsoldSelectionModal();
      $("modal-unsold-select")?.classList.remove("hidden");
    } else {
      showToast(res?.error || "No unsold players available.");
    }
  });
}

$("btn-settings-start-unsold")?.addEventListener("click", openUnsoldConfirm);
$("btn-summary-start-unsold")?.addEventListener("click", openUnsoldConfirm);

$("btn-cancel-skip").onclick = () => {
  clientState.pendingSkipAction = null;
  $("modal-skip-confirm").classList.add("hidden");
};

$("btn-confirm-skip").onclick = () => {
  const action = clientState.pendingSkipAction;
  clientState.pendingSkipAction = null;
  $("modal-skip-confirm").classList.add("hidden");
  if (action === "player") socket.emit("auction:skipPlayer");
  if (action === "set") socket.emit("auction:skipSet");
};

function renderAnalytics(room, p, myTeam) {
  const isLeading = Boolean(myTeam && room.highestTeamId === myTeam.id);
  const targetBid = isLeading ? room.currentBid : room.nextBid;

  const myLabelEl = $("an-my-label");
  const myPurseEl = $("an-my-purse");
  const mySlotsEl = $("an-my-slots");
  const afterBox = $("an-after-box");
  const afterBuyEl = $("an-after-buy");
  const afterNoteEl = $("an-after-note");

  if (!myTeam) {
    if (myLabelEl) myLabelEl.textContent = "Your Purse";
    if (myPurseEl) myPurseEl.textContent = "—";
    if (mySlotsEl) mySlotsEl.textContent = "Spectator";
    if (afterBox) afterBox.className = "analytic-box";
    if (afterBuyEl) afterBuyEl.textContent = "—";
    if (afterNoteEl) afterNoteEl.textContent = "Claim a team";
  } else {
    const squad = Array.isArray(myTeam.squad) ? myTeam.squad : [];
    const osCount = squad.filter((pl) => pl.nationality === "Overseas").length;
    const squadCap = Math.min(room.maxSquad || 25, 25);
    const osCap = Math.min(room.maxOverseas || 8, 8);
    const afterBuy = +(Number(myTeam.purse || 0) - Number(targetBid || 0)).toFixed(2);
    const canAffordNext = Number(myTeam.purse || 0) >= Number(room.nextBid || 0);
    const atSquadCap = squad.length >= squadCap;
    const atOsCap = Boolean(p && p.nationality === "Overseas" && osCount >= osCap);

    if (myLabelEl) myLabelEl.textContent = `${myTeam.id} Purse`;
    if (myPurseEl) myPurseEl.textContent = fmtCr(myTeam.purse);
    if (mySlotsEl) mySlotsEl.textContent = `${squad.length}/${squadCap} • OS ${osCount}/${osCap}`;

    if (isLeading) {
      if (afterBox) afterBox.className = "analytic-box highlight-ok";
      if (afterBuyEl) afterBuyEl.textContent = fmtCr(afterBuy);
      if (afterNoteEl) afterNoteEl.textContent = `Leading ${fmtCr(room.currentBid)}`;
    } else if (atSquadCap) {
      if (afterBox) afterBox.className = "analytic-box highlight-warn";
      if (afterBuyEl) afterBuyEl.textContent = "Squad Full";
      if (afterNoteEl) afterNoteEl.textContent = `${squadCap}/${squadCap} cap`;
    } else if (atOsCap) {
      if (afterBox) afterBox.className = "analytic-box highlight-warn";
      if (afterBuyEl) afterBuyEl.textContent = "OS Full";
      if (afterNoteEl) afterNoteEl.textContent = `${osCap}/${osCap} OS cap`;
    } else if (canAffordNext) {
      if (afterBox) afterBox.className = "analytic-box highlight-ok";
      if (afterBuyEl) afterBuyEl.textContent = fmtCr(afterBuy);
      if (afterNoteEl) afterNoteEl.textContent = `At ${fmtCr(room.nextBid)}`;
    } else {
      if (afterBox) afterBox.className = "analytic-box highlight-warn";
      if (afterBuyEl) afterBuyEl.textContent = "Low Purse";
      if (afterNoteEl) afterNoteEl.textContent = `Need ${fmtCr(Number(room.nextBid || 0) - Number(myTeam.purse || 0))}`;
    }
  }

  const opp =
    room.highestTeamId && room.highestTeamId !== myTeam?.id
      ? room.teams.find((t) => t.id === room.highestTeamId)
      : null;

  const oppLabelEl = $("an-opp-label");
  const oppPurseEl = $("an-opp-purse");
  const oppSubEl = $("an-opp-sub");

  if (opp) {
    const oppSquad = Array.isArray(opp.squad) ? opp.squad : [];
    const oppOs = oppSquad.filter((pl) => pl.nationality === "Overseas").length;
    if (oppLabelEl) oppLabelEl.textContent = `${opp.id} Purse`;
    if (oppPurseEl) oppPurseEl.textContent = fmtCr(opp.purse);
    if (oppSubEl) oppSubEl.textContent = `${oppSquad.length}/${room.maxSquad} • OS ${oppOs}/${room.maxOverseas}`;
  } else if (isLeading) {
    if (oppLabelEl) oppLabelEl.textContent = "Opponent";
    if (oppPurseEl) oppPurseEl.textContent = "You lead";
    if (oppSubEl) oppSubEl.textContent = "Awaiting bid";
  } else {
    if (oppLabelEl) oppLabelEl.textContent = "Opponent";
    if (oppPurseEl) oppPurseEl.textContent = "—";
    if (oppSubEl) oppSubEl.textContent = `—/${room.maxSquad} • OS —/${room.maxOverseas}`;
  }
}

function renderAuction(room) {
  const host = isHost();
  const canClaimHost = !host && !room.hostOnline && Boolean(clientState.myTeamId);
  const canReclaimHost = !host && clientState.canReclaimHostFlag;

  $("btn-top-pause").classList.toggle("hidden", !host);
  $("btn-top-end").classList.toggle("hidden", !host);
  $("btn-top-pause").textContent = room.paused ? "Resume" : "Pause";
  $("stage-room-code").textContent = `Code: ${room.code}`;

  const hostRecoveryEl = $("host-recovery-banner");
  if (hostRecoveryEl) {
    if (canReclaimHost) {
      hostRecoveryEl.classList.remove("hidden");
      hostRecoveryEl.innerHTML = `<button type="button" class="btn-warning btn-sm" onclick="socket.emit('room:reclaimHost')">Reclaim Host</button>`;
    } else if (canClaimHost) {
      hostRecoveryEl.classList.remove("hidden");
      hostRecoveryEl.innerHTML = `<button type="button" class="btn-warning btn-sm" onclick="socket.emit('room:claimHost')">Take Host Control</button>`;
    } else {
      hostRecoveryEl.classList.add("hidden");
    }
  }

  const p = room.currentPlayer;
  const lotKey = p ? `${p.key}-${room.currentIndex}` : null;
  if (lotKey !== clientState.lastLotKey) {
    clientState.lastLotKey = lotKey;
    clientState.bidInFlight = false;
    setBidLimitAlert("");
  }

  if (p) {
    $("stage-set").textContent = p.set;
    const roundTotal = room.isUnsoldRound
      ? room.unsoldRoundTotal || room.totalPlayers
      : room.totalPlayers;
    $("stage-num").textContent = `${room.currentIndex + 1} / ${roundTotal}`;
    $("stage-name").textContent = p.name;
    $("stage-country-age").textContent = `(${p.country} • Age: ${p.age})`;
    $("stage-nat").textContent = p.nationality;
    $("stage-nat").className = `badge ${p.nationality === "IND" ? "badge-ind" : "badge-os"}`;
    $("stage-role").textContent = p.role;
    $("stage-base").textContent = fmtCr(p.basePrice);
  }

  const inc = getDynamicIncrement(room.incrementRules, room.currentBid);
  $("next-inc-label").textContent = room.highestTeamId ? `+${fmtCr(inc)}` : "Base Price";

  const myTeam = room.teams.find((t) => t.id === clientState.myTeamId && !t.isBot);
  const osCount = myTeam ? myTeam.squad.filter((pl) => pl.nationality === "Overseas").length : 0;
  const squadCap = Math.min(room.maxSquad, 25);
  const osCap = Math.min(room.maxOverseas, 8);
  const blockedByOS = p && myTeam && p.nationality === "Overseas" && osCount >= osCap;
  const blockedBySquad = myTeam && myTeam.squad.length >= squadCap;
  const insufficientPurse = myTeam && myTeam.purse < room.nextBid;

  let limitMsg = "";
  if (myTeam) {
    if (blockedBySquad) {
      limitMsg = `Max players picked (${squadCap}/${squadCap} squad limit reached).`;
    } else if (blockedByOS) {
      limitMsg = `Max players picked (${osCap}/${osCap} overseas limit reached).`;
    } else if (insufficientPurse) {
      limitMsg = `Insufficient purse (${fmtCr(myTeam.purse)} left).`;
    }
  }
  setBidLimitAlert(limitMsg);

  $("btn-bid").textContent = `BID ${fmtCr(room.nextBid)}`;
  $("btn-bid").disabled =
    !myTeam ||
    room.paused ||
    clientState.bidInFlight ||
    Date.now() < clientState.bidCooldownUntil ||
    insufficientPurse ||
    room.highestTeamId === myTeam.id ||
    blockedByOS ||
    blockedBySquad;
  $("my-team-label").textContent = myTeam ? myTeam.id : "Spectator";

  const priceEl = $("current-bid-price");
  priceEl.textContent = fmtCr(room.currentBid);
  if (clientState.lastBidValue !== null && clientState.lastBidValue !== room.currentBid) {
    clientState.lastBeepSec = null;
    priceEl.classList.remove("pop");
    void priceEl.offsetWidth;
    priceEl.classList.add("pop");
  }
  clientState.lastBidValue = room.currentBid;

  if (room.highestTeamId) {
    const ht = room.teams.find((t) => t.id === room.highestTeamId);
    const glow = ht?.color || "#38bdf8";
    document.documentElement.style.setProperty("--team-glow", glow);
    const teamCode = ht?.id || room.highestTeamId;
    $("current-bid-team").innerHTML = ht
      ? `<strong>${teamCode}</strong> ${statusHTML(ht.online, ht.isBot)}`
      : `<strong>${teamCode}</strong>`;
  } else {
    document.documentElement.style.setProperty("--team-glow", "#38bdf8");
    $("current-bid-team").textContent = "—";
  }

  renderAnalytics(room, p, myTeam);
  renderAuctionTeams(room);
  renderActivities(room);
  renderSet11(room);
  renderSettings(room);
  renderPlayersModal(room);
}

$("btn-bid").onclick = () => {
  const room = clientState.room;
  if (!room || room.phase !== "LIVE" || room.paused || !room.currentPlayer) return;
  const now = Date.now();
  if (clientState.bidInFlight || now < clientState.bidCooldownUntil) return;

  const myTeam = room.teams.find((t) => t.id === clientState.myTeamId && !t.isBot);
  if (!myTeam || room.highestTeamId === myTeam.id) return;

  const expectedAmount = room.highestTeamId ? room.nextBid : room.currentBid;
  const lotKey = `${room.currentPlayer.key}-${room.currentIndex}`;

  clientState.bidInFlight = true;
  clientState.bidCooldownUntil = now + 220;
  $("btn-bid").disabled = true;

  socket.emit("bid:place", {
    lotKey,
    bidSeq: room.bidSeq,
    expectedAmount,
  });

  setTimeout(() => {
    clientState.bidInFlight = false;
    if (clientState.room) renderAuction(clientState.room);
  }, 850);
};

$("btn-top-pause").onclick = () => socket.emit("auction:pause");
$("btn-top-end").onclick = () => {
  if (confirm("Are you sure you want to end the auction now?")) socket.emit("auction:end");
};
$("btn-back-lobby-summary").onclick = () => {
  clearRoomSession();
  socket.emit("room:leave");
};

function toggleSquadDropdown(teamId) {
  if (clientState.selectedSquadTeamId === teamId) {
    clientState.selectedSquadTeamId = null;
    const room = clientState.lastRoom;
    if (room) renderAuctionTeams(room);
    return;
  }
  if (typeof window.viewSquad === "function") {
    window.viewSquad(teamId);
  } else {
    clientState.selectedSquadTeamId = teamId;
  }
  const room = clientState.lastRoom;
  if (room) renderAuctionTeams(room);
}

function renderAuctionTeams(room) {
  clientState.lastRoom = room;

  const onlineCount = room.teams.filter((t) => t.online || t.isBot).length;
  if ($("squads-online-count")) {
    $("squads-online-count").textContent = `Online ${onlineCount}/${room.teams.length} Teams`;
  }

  const grid = $("auction-teams-grid");
  if (!grid) return;

  const layoutRoomCode = room.code;

  grid.innerHTML = room.teams
    .map((t) => {
      const isOpen = clientState.selectedSquadTeamId === t.id;
      const ownerText = t.owner
        ? `<span class="muted" style="font-size:0.7rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t.owner}</span>`
        : `<span class="muted" style="font-size:0.7rem;">Open</span>`;

      const squad = Array.isArray(t.squad) ? t.squad : [];
      const layout = typeof getTeamLayout === "function" ? getTeamLayout(layoutRoomCode, t.id) : null;

      let squadRows = `<div class="muted">No players bought yet.</div>`;
      if (squad.length) {
        const buckets = {
          Batter: [],
          Wicketkeeper: [],
          "All-Rounder": [],
          Bowler: [],
          Other: [],
        };

        squad.forEach((p, idx) => {
          const cat = typeof normalizeRole === "function" ? normalizeRole(p.role || p.category) : "Other";
          (buckets[cat] || buckets.Other).push({ ...p, _idx: idx });
        });

        squadRows = Object.entries(buckets)
          .filter(([, players]) => players.length > 0)
          .map(([cat, players]) => {
            const heading = cat === "Other" ? `Other (${players.length})` : `${cat}s (${players.length})`;
            const rows = players
              .map((p) => {
                const role = p.role || p.category || "Player";
                const price = p.soldPrice ?? p.price;
                const priceText = typeof price === "number" ? fmtCr(price) : price || "";
                const roleBadges =
                  typeof getRoleBadgesHTML === "function" && layout
                    ? getRoleBadgesHTML(layout, p.key || p.id || `${p.name}-${p._idx}`)
                    : "";
                const osTag = p.nationality === "Overseas" ? ` <span class="badge badge-os">Overseas ✈️</span>` : "";
                return `
                  <div class="list-item">
                    <span><strong>${p.name}</strong>${roleBadges}${osTag} <span class="muted">(${role})</span></span>
                    <span class="mono" style="color:var(--gold);">${priceText}</span>
                  </div>`;
              })
              .join("");
            return `<div class="category-header">${heading}</div>${rows}`;
          })
          .join("");
      }

      return `
        <div class="squad-accordion-item${isOpen ? " open" : ""}" style="border-top: 3px solid ${t.color};">
          <button type="button" class="squad-accordion-header" onclick="toggleSquadDropdown('${t.id}')">
            <span class="squad-acc-left">
              <span class="dot" style="background:${t.color};color:${t.color}"></span>
              <strong style="font-size:0.88rem;">${t.id}</strong>
              ${statusHTML(t.online, t.isBot)}
              ${ownerText}
            </span>
            <span class="squad-acc-right mono">
              <span>${fmtCr(t.purse)} • ${squad.length}/${room.maxSquad}</span>
              <span class="squad-acc-chevron">▼</span>
            </span>
          </button>
          <div class="squad-accordion-body">
            ${squadRows}
          </div>
        </div>`;
    })
    .join("");

  if (clientState.selectedSquadTeamId && typeof window.viewSquad === "function") {
    window.viewSquad(clientState.selectedSquadTeamId);
  }
}

window.viewSquad = (teamId) => {
  const room = clientState.room;
  if (!room) return;
  clientState.selectedSquadTeamId = teamId;
  const t = room.teams.find((x) => x.id === teamId);
  if (!t) return;
  ensureSquadSlots(t);
  const layout = getTeamLayout(room.code, t.id);
  const osCount = t.squad.filter((p) => p.nationality === "Overseas").length;
  const ownerTag = t.owner ? ` • ${t.owner}${t.isBot ? " [BOT]" : ""}` : "";
  $("squad-view-title").textContent = `${t.name} (${t.id}${ownerTag}) — Purse: ${fmtCr(t.purse)} • OS: ${osCount}/${room.maxOverseas}`;
  if (!t.squad.length) {
    $("squad-view-list").innerHTML = '<span class="muted">No players bought yet.</span>';
    return;
  }

  const buckets = {
    Batter: [],
    Wicketkeeper: [],
    "All-Rounder": [],
    Bowler: [],
    Other: [],
  };
  for (const p of t.squad) {
    const key = normalizeRole(p.role);
    (buckets[key] || buckets.Other).push(p);
  }

  let html = "";
  Object.entries(buckets).forEach(([cat, group]) => {
    if (!group.length) return;
    html += `<div class="category-header">${cat}s (${group.length})</div>`;
    html += group
      .map(
        (p) => `
        <div class="list-item">
          <span><strong>${p.name}</strong>${getRoleBadgesHTML(layout, p.key)} <span class="muted">• ${p.nationality === "Overseas" ? "Overseas ✈️" : p.country || "India"}, ${p.age || "?"}y</span></span>
          <strong class="mono" style="color:var(--gold);">${fmtCr(p.price)}</strong>
        </div>`
      )
      .join("");
  });
  $("squad-view-list").innerHTML = html;
};

function hasRecentUserActivity(room, now = Date.now()) {
  const list = Array.isArray(room?.activities) ? room.activities : [];
  return list.some((item) => {
    if (!item || typeof item === "string") return false;
    const isUserMsg = item.kind === "chat" || item.kind === "request";
    return isUserMsg && now - Number(item.createdAt || 0) < ACTIVITY_HIGHLIGHT_MS;
  });
}

function syncActivitiesTabDot(room) {
  const tabBtn = document.querySelector('.tab-btn[data-tab="activities"]');
  if (!tabBtn) return;

  let dot = tabBtn.querySelector(".tab-alert-dot");
  const showDot = hasRecentUserActivity(room);

  if (showDot && !dot) {
    dot = document.createElement("span");
    dot.className = "tab-alert-dot";
    dot.setAttribute("aria-label", "New user message or request");
    tabBtn.appendChild(dot);
  } else if (!showDot && dot) {
    dot.remove();
  }
}

function renderActivities(room) {
  const now = Date.now();
  const list = Array.isArray(room.activities) ? room.activities : [];
  const feedEl = $("activity-feed");
  if (!feedEl) return;

  syncActivitiesTabDot(room);

  const recentUserMsgs = list.filter((item) => {
    if (!item || typeof item === "string") return false;
    const isUserMsg = item.kind === "chat" || item.kind === "request";
    return isUserMsg && now - Number(item.createdAt || 0) < ACTIVITY_HIGHLIGHT_MS;
  });

  let bannerEl = $("activity-user-highlights");
  if (!bannerEl && feedEl.parentElement) {
    bannerEl = document.createElement("div");
    bannerEl.id = "activity-user-highlights";
    bannerEl.className = "user-highlights-strip hidden";
    feedEl.parentElement.insertBefore(bannerEl, feedEl);
  }

  if (bannerEl) {
    if (recentUserMsgs.length) {
      bannerEl.classList.remove("hidden");
      bannerEl.innerHTML =
        `<div class="user-highlights-title">Pinned User Messages &amp; Requests (60s)</div>` +
        recentUserMsgs
          .slice(-4)
          .map((item) => {
            const secLeft = Math.max(
              1,
              Math.ceil((ACTIVITY_HIGHLIGHT_MS - (now - Number(item.createdAt || 0))) / 1000)
            );
            return `<div class="feed-line feed-${item.kind} feed-highlight">${item.html} <span class="mono muted" style="float:right;">${secLeft}s</span></div>`;
          })
          .join("");
    } else {
      bannerEl.classList.add("hidden");
      bannerEl.innerHTML = "";
    }
  }

  feedEl.innerHTML = list
    .map((item) => {
      if (typeof item === "string") {
        return `<div class="feed-line">${item}</div>`;
      }
      const isUserMsg = item.kind === "chat" || item.kind === "request";
      const isRecent = isUserMsg && now - Number(item.createdAt || 0) < ACTIVITY_HIGHLIGHT_MS;
      const cls = [
        "feed-line",
        item.kind === "chat" ? "feed-chat" : "",
        item.kind === "request" ? "feed-request" : "",
        isRecent ? "feed-highlight" : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `<div class="${cls}">${item.html}</div>`;
    })
    .join("");
}

setInterval(() => {
  if (!clientState.room) return;
  syncActivitiesTabDot(clientState.room);
  if (!$("tab-activities")?.classList.contains("hidden")) {
    renderActivities(clientState.room);
  }
}, 2000);

$("btn-send-chat").onclick = () => {
  const input = $("chat-input");
  const msg = input.value.trim();
  if (!msg) return;
  socket.emit("chat:send", msg);
  input.value = "";
};

function ensureSquadSlots(team) {
  const squad = team.squad || [];
  const roomCode = clientState.room?.code;
  const localLayout = getTeamLayout(roomCode, team.id);

  // Prefer server-synced layout when available (keeps Playing XI order accurate for ALL teams in summary)
  const serverLayout = team.set11Layout || null;
  const hasServerLayout =
    serverLayout &&
    Array.isArray(serverLayout.xiKeys) &&
    serverLayout.xiKeys.some(Boolean);
  const layout = hasServerLayout ? serverLayout : localLayout;

  squad.forEach((p, idx) => {
    if (!p.key) p.key = p.id || `${p.name}-${idx}`;
  });

  const byKey = new Map(squad.map((p) => [p.key, p]));
  const used = new Set();

  const xiSlots = Array.from({ length: 11 }, (_, i) => {
    const k = layout.xiKeys?.[i];
    if (k && byKey.has(k) && !used.has(k)) {
      used.add(k);
      return byKey.get(k);
    }
    return null;
  });

  const subSlots = [];
  for (const k of layout.subKeys || []) {
    if (k && byKey.has(k) && !used.has(k)) {
      used.add(k);
      subSlots.push(byKey.get(k));
    }
  }

  for (const p of squad) {
    if (used.has(p.key)) continue;
    const emptyIdx = xiSlots.findIndex((slot) => slot === null);
    if (emptyIdx !== -1) {
      xiSlots[emptyIdx] = p;
    } else {
      subSlots.push(p);
    }
    used.add(p.key);
  }

  const captainKey = layout.captainKey && byKey.has(layout.captainKey) ? layout.captainKey : null;
  const viceCaptainKey = layout.viceCaptainKey && byKey.has(layout.viceCaptainKey) ? layout.viceCaptainKey : null;
  const wkKey = layout.wkKey && byKey.has(layout.wkKey) ? layout.wkKey : null;

  team.xiSlots = xiSlots;
  team.subSlots = subSlots;
  team.roles = { captainKey, viceCaptainKey, wkKey };
  saveTeamLayout(roomCode, team.id, {
    xiKeys: xiSlots.map((p) => (p ? p.key : null)),
    subKeys: subSlots.map((p) => p.key),
    captainKey,
    viceCaptainKey,
    wkKey,
  });
}

window.toggleTeamRole = (teamId, playerKey, roleType) => {
  const room = clientState.room;
  const team = room?.teams.find((t) => t.id === teamId);
  if (!team) return;
  ensureSquadSlots(team);

  const field = roleType === "C" ? "captainKey" : roleType === "VC" ? "viceCaptainKey" : "wkKey";
  const next = team.roles[field] === playerKey ? null : playerKey;

  if (next && roleType === "C" && team.roles.viceCaptainKey === next) {
    team.roles.viceCaptainKey = null;
  }
  if (next && roleType === "VC" && team.roles.captainKey === next) {
    team.roles.captainKey = null;
  }

  team.roles[field] = next;
  saveTeamLayout(room.code, team.id, {
    xiKeys: team.xiSlots.map((p) => (p ? p.key : null)),
    subKeys: team.subSlots.map((p) => p.key),
    ...team.roles,
  });
  syncLayoutToServer(room, team);
  renderSet11(room);
};

function renderRoleButtonsHTML(teamId, layout, playerKey) {
  const isC = layout.captainKey === playerKey;
  const isVC = layout.viceCaptainKey === playerKey;
  const isWK = layout.wkKey === playerKey;
  return `
    <div class="xi-actions" onmousedown="event.stopPropagation()">
      <button type="button" class="role-pill-btn ${isC ? "active-c" : ""}" onclick="toggleTeamRole('${teamId}','${playerKey}','C')" title="Captain">C</button>
      <button type="button" class="role-pill-btn ${isVC ? "active-vc" : ""}" onclick="toggleTeamRole('${teamId}','${playerKey}','VC')" title="Vice-Captain">VC</button>
      <button type="button" class="role-pill-btn ${isWK ? "active-wk" : ""}" onclick="toggleTeamRole('${teamId}','${playerKey}','WK')" title="Wicketkeeper">WK</button>
    </div>`;
}

function renderSet11(room) {
  const team = room.teams.find((t) => t.id === clientState.myTeamId && !t.isBot);
  if (!team) {
    $("xi-heading").textContent = "Team - Playing XI";
    $("xi-team-badge").textContent = "Spectator";
    $("btn-download-xi-pdf").disabled = true;
    $("btn-copy-xi-text").disabled = true;
    $("set11-container").innerHTML = '<p class="muted">Claim a team to manage your Playing 11.</p>';
    return;
  }

  $("xi-heading").textContent = `${team.name} - Playing XI`;
  $("xi-team-badge").textContent = team.id;
  $("btn-download-xi-pdf").disabled = false;
  $("btn-copy-xi-text").disabled = false;
  ensureSquadSlots(team);
  const layout = getTeamLayout(room.code, team.id);

  const allKeys = new Set([
    ...team.xiSlots.filter(Boolean).map((p) => p.key),
    ...team.subSlots.map((p) => p.key),
  ]);
  if (clientState.selectedMoveKey && !allKeys.has(clientState.selectedMoveKey)) {
    clientState.selectedMoveKey = null;
  }

  const filledCount = team.xiSlots.filter(Boolean).length;
  let html = `<div class="category-header">Playing XI Positions 1–11 (${filledCount} / 11 filled)</div>`;

  for (let i = 0; i < 11; i++) {
    const p = team.xiSlots[i];
    if (p) {
      const selectedCls = clientState.selectedMoveKey === p.key ? " selected-move" : "";
      html += `
        <div class="xi-slot${selectedCls}" draggable="true" data-key="${p.key}" data-zone="xi" data-pos="${i}">
          <div class="row">
            <span class="xi-pos mono">${i + 1}</span>
            <div>
              <strong>${p.name}</strong>${getRoleBadgesHTML(layout, p.key)}
              <div class="muted" style="font-size:0.74rem;">${p.role} • ${p.nationality === "Overseas" ? "Overseas ✈️" : "Indian"}</div>
            </div>
          </div>
          ${renderRoleButtonsHTML(team.id, layout, p.key)}
        </div>`;
    } else {
      html += `
        <div class="xi-slot empty" data-zone="xi" data-pos="${i}">
          <div class="row">
            <span class="xi-pos mono">${i + 1}</span>
            <span class="muted">Empty — drop or tap to move here</span>
          </div>
        </div>`;
    }
  }

  html += `<div class="category-header" data-drop-zone="sub">Substitutes (${team.subSlots.length}) — Drag or tap to move to substitutes</div>`;
  html += `<div id="set11-subs-zone" data-zone="sub" style="min-height: 54px; padding: 6px; border: 1px dashed var(--border); border-radius: 10px;">`;

  if (!team.subSlots.length) {
    html += `<div class="muted" style="padding: 8px; text-align: center;">No substitutes yet — drag or tap any player here.</div>`;
  } else {
    team.subSlots.forEach((p, idx) => {
      const selectedCls = clientState.selectedMoveKey === p.key ? " selected-move" : "";
      html += `
        <div class="xi-slot${selectedCls}" draggable="true" data-key="${p.key}" data-zone="sub" data-pos="${idx}">
          <div class="row">
            <span class="xi-pos mono" style="color:var(--muted);">S${idx + 1}</span>
            <div>
              <strong>${p.name}</strong>${getRoleBadgesHTML(layout, p.key)}
              <div class="muted" style="font-size:0.74rem;">${p.role} • ${p.nationality === "Overseas" ? "Overseas ✈️" : "Indian"}</div>
            </div>
          </div>
          ${renderRoleButtonsHTML(team.id, layout, p.key)}
        </div>`;
    });
  }
  html += `</div>`;

  $("set11-container").innerHTML = html;
  bindSet11DragAndDrop(team);
}

window.copyTeamPlaying11 = async (teamId) => {
  const room = clientState.room;
  const team = room?.teams.find((t) => t.id === teamId);
  if (!team) return showToast("Team not found.");

  ensureSquadSlots(team);
  const layout = getTeamLayout(room.code, team.id);
  const lines = [`${team.name} Playing XI`];

  for (let i = 0; i < 11; i++) {
    const p = team.xiSlots[i];
    if (p) {
      const roleTag = getRolePlainTags(layout, p.key);
      const osIcon = p.nationality === "Overseas" ? " ✈️" : "";
      lines.push(`${i + 1}. ${p.name}${roleTag}${osIcon}`);
    } else {
      lines.push(`${i + 1}. Empty Slot`);
    }
  }

  lines.push("Substitute:");
  if (!team.subSlots.length) {
    lines.push("None");
  } else {
    team.subSlots.forEach((p, idx) => {
      const roleTag = getRolePlainTags(layout, p.key);
      const osIcon = p.nationality === "Overseas" ? " ✈️" : "";
      lines.push(`Sub${idx + 1} - ${p.name}${roleTag}${osIcon}`);
    });
  }

  const text = lines.join("\n");
  try {
    await navigator.clipboard.writeText(text);
    showToast(`${team.id} Playing XI copied!`);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast(`${team.id} Playing XI copied!`);
  }
};

$("btn-copy-xi-text").onclick = () => {
  if (!clientState.myTeamId) return showToast("Claim a team first.");
  window.copyTeamPlaying11(clientState.myTeamId);
};

$("btn-download-xi-pdf").onclick = () => {
  const room = clientState.room;
  const team = room?.teams.find((t) => t.id === clientState.myTeamId && !t.isBot);
  if (!team) return showToast("Claim a team first to download your Playing 11.");

  ensureSquadSlots(team);
  const layout = getTeamLayout(room.code, team.id);
  const userName = team.owner || clientState.username || "Player";
  const squadSize = (team.squad || []).length;
  const osCount = (team.squad || []).filter((p) => p.nationality === "Overseas").length;
  const totalSpent = +(team.squad || []).reduce((sum, p) => sum + Number(p.price || 0), 0).toFixed(2);
  const amountLeft = +Number(team.purse || 0).toFixed(2);

  const jsPDF = window.jspdf?.jsPDF;
  if (jsPDF) {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    let y = 48;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text(`${team.name} (${team.id})`, 40, y);
    y += 20;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Owner: ${userName}`, 40, y);
    y += 16;
    doc.text(`Squad Size: ${squadSize}/${room.maxSquad}   |   Overseas: ${osCount}/${room.maxOverseas}`, 40, y);
    y += 16;
    doc.text(`Total Purse Spent: Rs.${totalSpent.toFixed(2)} Cr   |   Purse Left: Rs.${amountLeft.toFixed(2)} Cr`, 40, y);
    y += 24;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Playing XI", 40, y);
    y += 18;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    for (let i = 0; i < 11; i++) {
      const p = team.xiSlots[i];
      if (p) {
        const osTag = p.nationality === "Overseas" ? " [OS]" : "";
        doc.text(`${i + 1}. ${p.name}${getRolePlainTags(layout, p.key)}${osTag}`, 44, y);
      } else {
        doc.text(`${i + 1}. Empty Slot`, 44, y);
      }
      y += 19;
    }

    y += 12;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Substitute:", 40, y);
    y += 18;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    if (!team.subSlots.length) {
      doc.text("None", 44, y);
    } else {
      team.subSlots.forEach((p, idx) => {
        if (y > 760) {
          doc.addPage();
          y = 50;
        }
        const osTag = p.nationality === "Overseas" ? " [OS]" : "";
        doc.text(`Sub${idx + 1} - ${p.name}${getRolePlainTags(layout, p.key)}${osTag}`, 44, y);
        y += 18;
      });
    }

    doc.save(`${team.id}-Playing-XI-${room.code}.pdf`);
    showToast(`Downloaded ${team.id}-Playing-XI-${room.code}.pdf`);
  }
};

function movePlayerSlot(team, sourceKey, targetZone, targetPos) {
  ensureSquadSlots(team);
  if (!sourceKey) return;

  let moving = null;
  for (let i = 0; i < 11; i++) {
    if (team.xiSlots[i]?.key === sourceKey) {
      moving = team.xiSlots[i];
      team.xiSlots[i] = null;
      break;
    }
  }
  if (!moving) {
    const subIdx = team.subSlots.findIndex((p) => p.key === sourceKey);
    if (subIdx !== -1) {
      moving = team.subSlots.splice(subIdx, 1)[0];
    }
  }
  if (!moving) return;

  if (targetZone === "sub") {
    const insertAt = Math.max(0, Math.min(team.subSlots.length, Number(targetPos) ?? team.subSlots.length));
    team.subSlots.splice(insertAt, 0, moving);
  } else {
    const pos = Math.max(0, Math.min(10, Number(targetPos) || 0));
    const existing = team.xiSlots[pos];
    team.xiSlots[pos] = moving;
    if (existing && existing.key !== moving.key) {
      const openSlot = team.xiSlots.findIndex((slot) => slot === null);
      if (openSlot !== -1) {
        team.xiSlots[openSlot] = existing;
      } else {
        team.subSlots.unshift(existing);
      }
    }
  }

  const roomCode = clientState.room?.code;
  saveTeamLayout(roomCode, team.id, {
    xiKeys: team.xiSlots.map((p) => (p ? p.key : null)),
    subKeys: team.subSlots.map((p) => p.key),
    ...team.roles,
  });
  syncLayoutToServer(clientState.room, team);
  renderSet11(clientState.room);
}

function bindSet11DragAndDrop(team) {
  const draggables = [...document.querySelectorAll('#set11-container .xi-slot[draggable="true"]')];
  draggables.forEach((el) => {
    const key = el.dataset.key;
    el.addEventListener("dragstart", (e) => {
      clientState.dragKey = key;
      clientState.selectedMoveKey = null;
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", key);
      }
      el.classList.add("dragging");
    });
    el.addEventListener("dragend", () => {
      clientState.dragKey = null;
      el.classList.remove("dragging");
      document.querySelectorAll(".drag-over").forEach((node) => node.classList.remove("drag-over"));
    });
  });

  const xiTargets = [...document.querySelectorAll('#set11-container .xi-slot[data-zone="xi"]')];
  xiTargets.forEach((target) => {
    target.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      target.classList.add("drag-over");
    });
    target.addEventListener("dragleave", () => target.classList.remove("drag-over"));
    target.addEventListener("drop", (e) => {
      e.preventDefault();
      target.classList.remove("drag-over");
      const sourceKey = e.dataTransfer?.getData("text/plain") || clientState.dragKey;
      movePlayerSlot(team, sourceKey, "xi", Number(target.dataset.pos));
      clientState.dragKey = null;
    });

    target.addEventListener("click", (e) => {
      if (e.target.closest(".role-pill-btn")) return;
      const clickedKey = target.dataset.key || null;
      const pos = Number(target.dataset.pos);

      if (!clientState.selectedMoveKey) {
        if (!clickedKey) return;
        clientState.selectedMoveKey = clickedKey;
        renderSet11(clientState.room);
        showToast("Tap another slot or Substitutes to move.");
        return;
      }

      if (clientState.selectedMoveKey === clickedKey) {
        clientState.selectedMoveKey = null;
        renderSet11(clientState.room);
        return;
      }

      const movingKey = clientState.selectedMoveKey;
      clientState.selectedMoveKey = null;
      movePlayerSlot(team, movingKey, "xi", pos);
    });
  });

  const subsZone = $("set11-subs-zone");
  const subHeader = document.querySelector('#set11-container [data-drop-zone="sub"]');
  [subsZone, subHeader].filter(Boolean).forEach((zone) => {
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      subsZone?.classList.add("drag-over");
    });
    zone.addEventListener("dragleave", () => subsZone?.classList.remove("drag-over"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      subsZone?.classList.remove("drag-over");
      const sourceKey = e.dataTransfer?.getData("text/plain") || clientState.dragKey;
      movePlayerSlot(team, sourceKey, "sub", team.subSlots.length);
      clientState.dragKey = null;
    });

    zone.addEventListener("click", (e) => {
      if (e.target.closest(".role-pill-btn")) return;
      if (!clientState.selectedMoveKey) return;
      const movingKey = clientState.selectedMoveKey;
      clientState.selectedMoveKey = null;
      movePlayerSlot(team, movingKey, "sub", team.subSlots.length);
    });
  });
}

function isEditingSettingsInput() {
  const active = document.activeElement;
  if (!active || !$("tab-settings")) return false;
  return $("tab-settings").contains(active) && (active.tagName === "INPUT" || active.tagName === "SELECT");
}

function renderSettings(room) {
  const host = isHost();
  const hasPlayer = Boolean(room.currentPlayer);
  $("role-badge").textContent = host ? "Host" : "Member";
  $("settings-host-view").classList.toggle("hidden", !host);
  $("settings-member-view").classList.toggle("hidden", host);
  $("btn-settings-skip-player").disabled = !host || !hasPlayer;
  $("btn-settings-skip-set").disabled = !host || !hasPlayer;

  const unsoldBtn = $("btn-settings-start-unsold");
  if (unsoldBtn) {
    unsoldBtn.disabled = !host || !room.unsoldRoundAvailable;
  }

  const transferWrap = $("host-transfer-wrap");
  const transferSelect = $("select-transfer-host");
  if (transferWrap && transferSelect) {
    const candidates = room.teams.filter(
      (t) => !t.isBot && t.online && t.socketId !== room.hostSocketId
    );
    transferWrap.classList.toggle("hidden", !clientState.isOriginalHostFlag);
    transferSelect.innerHTML = candidates.length
      ? candidates
          .map((t) => `<option value="${t.id}">${t.id} — ${t.owner || "Player"}</option>`)
          .join("")
      : `<option value="">No other online players</option>`;
  }

  $("readonly-rules-summary").innerHTML = `
    <strong>Current Rules (Host Only):</strong> Timer: <strong>${room.bidTime}s</strong> •
    Increments: ${room.incrementRules.map((r) => `₹${r.min}–${r.max} Cr → +₹${r.inc} Cr`).join(" | ")}
  `;

  if (isEditingSettingsInput() || clientState.settingsDirty) return;

  const isFirstForRoom = clientState.settingsInitializedForRoom !== room.code;
  if (isFirstForRoom) {
    clientState.settingsInitializedForRoom = room.code;
    $("setting-bid-time").value = room.bidTime;
    renderRulesInto("increment-rules-container", "rule-input");
  }
}

$("btn-transfer-host")?.addEventListener("click", () => {
  const targetTeamId = $("select-transfer-host")?.value;
  if (!targetTeamId) return showToast("Select an online player first.");
  socket.emit("room:transferHost", { targetTeamId });
});

$("increment-rules-container").addEventListener("input", () => {
  clientState.settingsDirty = true;
});
$("setting-bid-time").addEventListener("input", () => {
  clientState.settingsDirty = true;
});

$("btn-save-timer").onclick = () => {
  const val = Math.max(5, Math.min(25, Number($("setting-bid-time").value) || 15));
  $("setting-bid-time").value = val;
  clientState.settingsDirty = false;
  socket.emit("settings:update", { bidTime: val });
  showToast(`Timer updated to ${val}s!`);
};

$("btn-add-rule").onclick = () => {
  clientState.incrementRules = readRulesFrom("rule-input");
  const last = clientState.incrementRules[clientState.incrementRules.length - 1];
  const start = last ? last.max : 0;
  clientState.incrementRules.push({ min: start, max: start + 5, inc: 0.5 });
  clientState.settingsDirty = false;
  renderRulesInto("increment-rules-container", "rule-input");
};

$("btn-save-rules").onclick = () => {
  const nextRules = readRulesFrom("rule-input");
  clientState.incrementRules = nextRules;
  clientState.settingsDirty = false;
  socket.emit("settings:update", { incrementRules: nextRules });
  showToast("Increment rules saved!");
};

$("btn-send-setting-req").onclick = () => {
  const note = $("req-note").value.trim();
  if (!note) return showToast("Enter a suggested value or reason.");
  socket.emit("settings:request", { type: $("req-type").value, note });
  $("req-note").value = "";
  showToast("Request sent to host in Activities!");
};

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
    btn.classList.add("active");
    $(`tab-${btn.dataset.tab}`).classList.remove("hidden");
    if (btn.dataset.tab === "activities" && clientState.room) {
      renderActivities(clientState.room);
    }
  };
});

$("btn-open-players-drawer").onclick = () => {
  if (clientState.room) renderPlayersModal(clientState.room);
  $("modal-players").classList.remove("hidden");
};
$("btn-close-players-modal").onclick = () => $("modal-players").classList.add("hidden");

document.querySelectorAll("[data-filter]").forEach((btn) => {
  btn.onclick = () => {
    clientState.playerFilter = btn.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((b) => {
      b.className = b === btn ? "btn-primary btn-sm" : "btn-ghost btn-sm";
    });
    if (clientState.room) renderPlayersModal(clientState.room);
  };
});

function renderPlayersModal(room) {
  const container = $("players-list-container");
  const players = room.players || [];

  const soldCount = players.filter((p) => p.status === "sold").length;
  const unsoldCount = players.filter((p) => p.status === "unsold").length;
  const soldBtn = document.querySelector('[data-filter="sold"]');
  const unsoldBtn = document.querySelector('[data-filter="unsold"]');
  if (soldBtn) soldBtn.textContent = `Sold (${soldCount})`;
  if (unsoldBtn) unsoldBtn.textContent = `Unsold (${unsoldCount})`;

  if (clientState.playerFilter === "upcoming") {
    const upcoming = players.filter((p) => {
      if (p.status !== "upcoming") return false;
      if (room.isUnsoldRound) return p.set === "UNSOLD";
      return true;
    });
    if (!upcoming.length) {
      container.innerHTML = '<p class="muted">No upcoming players remaining.</p>';
      return;
    }

    const setOrder = [];
    const grouped = new Map();
    for (const p of upcoming) {
      const setName = p.set || "Main Set";
      if (!grouped.has(setName)) {
        setOrder.push(setName);
        grouped.set(setName, []);
      }
      grouped.get(setName).push(p);
    }

    container.innerHTML = setOrder
      .map((setName) => {
        const group = grouped.get(setName);
        const rows = group
          .map(
            (p) => `
            <div class="list-item">
              <div><strong>${p.name}</strong> <span class="muted">• ${p.country}, ${p.age}y • ${p.role}</span></div>
              <span class="badge mono">Base ${fmtCr(p.basePrice)}</span>
            </div>`
          )
          .join("");
        return `<div class="category-header">${setName} Set (${group.length})</div>${rows}`;
      })
      .join("");
    return;
  }

  if (clientState.playerFilter === "sold") {
    const sold = players
      .filter((p) => p.status === "sold")
      .sort((a, b) => (b.resolvedSeq || 0) - (a.resolvedSeq || 0));

    if (!sold.length) {
      container.innerHTML = '<p class="muted">No players sold yet.</p>';
      return;
    }
    container.innerHTML = sold
      .map(
        (p) => `
        <div class="list-item">
          <div><strong>${p.name}</strong> <span class="muted">• ${p.role}</span></div>
          <span class="badge badge-sold mono">${p.teamId} • ${fmtCr(p.soldPrice)}</span>
        </div>`
      )
      .join("");
    return;
  }

  if (clientState.playerFilter === "unsold") {
    const unsold = players
      .filter((p) => p.status === "unsold")
      .sort((a, b) => (Number(b.basePrice) || 0) - (Number(a.basePrice) || 0));

    if (!unsold.length) {
      container.innerHTML = '<p class="muted">No unsold players yet.</p>';
      return;
    }
    container.innerHTML = unsold
      .map(
        (p) => `
        <div class="list-item">
          <div><strong>${p.name}</strong> <span class="muted">• ${p.role}</span></div>
          <span class="badge badge-unsold mono">Base ${fmtCr(p.basePrice)}</span>
        </div>`
      )
      .join("");
    return;
  }

  const topPicks = players
    .filter((p) => p.status === "sold")
    .sort((a, b) => b.soldPrice - a.soldPrice || (b.resolvedSeq || 0) - (a.resolvedSeq || 0));

  if (!topPicks.length) {
    container.innerHTML = '<p class="muted">No top picks yet.</p>';
    return;
  }
  container.innerHTML = topPicks
    .map(
      (p) => `
      <div class="list-item">
        <div><strong>${p.name}</strong> <span class="muted">• ${p.role}</span></div>
        <span class="badge badge-sold mono">${p.teamId} • ${fmtCr(p.soldPrice)}</span>
      </div>`
    )
    .join("");
}

window.toggleSummaryTeamCard = (teamId) => {
  clientState.summaryOpen[teamId] = !clientState.summaryOpen[teamId];
  if (clientState.room) renderSummary(clientState.room);
};

window.setSummaryTeamView = (teamId, mode) => {
  clientState.summaryViews[teamId] = mode;
  clientState.summaryOpen[teamId] = true;
  if (clientState.room) renderSummary(clientState.room);
};

function renderSummary(room) {
  const summaryUnsoldBtn = $("btn-summary-start-unsold");
  if (summaryUnsoldBtn) {
    summaryUnsoldBtn.classList.toggle("hidden", !isHost() || !room.unsoldRoundAvailable);
  }

  const summaryCategories = [
    { key: "Wicketkeeper", label: "WK (Wicketkeepers)" },
    { key: "Batter", label: "BAT (Batters)" },
    { key: "Bowler", label: "BOW (Bowlers)" },
    { key: "All-Rounder", label: "AL (All-Rounders)" },
  ];

  $("summary-teams-grid").innerHTML = room.teams
    .map((t) => {
      ensureSquadSlots(t);
      const layout = getTeamLayout(room.code, t.id);
      const mode = clientState.summaryViews[t.id] || "squad";
      const isOpen = Boolean(clientState.summaryOpen[t.id]);
      const osCount = t.squad.filter((p) => p.nationality === "Overseas").length;
      const ownerTag = t.owner
        ? ` <span class="muted" style="font-size:0.78rem;font-weight:600;">(${t.owner}${t.isBot ? " [BOT]" : ""})</span>`
        : "";

      let bodyHtml = "";
      if (mode === "playing11") {
        const xiHtml = t.xiSlots
          .map((p, i) => {
            if (!p) return `<div class="list-item"><span class="muted">${i + 1}. Empty Slot</span></div>`;
            const osIcon = p.nationality === "Overseas" ? ' <span class="badge badge-os">✈️ OS</span>' : "";
            return `
              <div class="list-item">
                <span><strong>${i + 1}. ${p.name}</strong>${getRoleBadgesHTML(layout, p.key)}${osIcon} <span class="muted">(${p.role})</span></span>
                <strong class="mono" style="color:var(--gold);">${fmtCr(p.price)}</strong>
              </div>`;
          })
          .join("");

        const subsHtml = t.subSlots.length
          ? t.subSlots
              .map(
                (p, idx) => `
                <div class="list-item">
                  <span><strong>S${idx + 1}. ${p.name}</strong>${getRoleBadgesHTML(layout, p.key)} <span class="muted">(${p.role})</span></span>
                  <strong class="mono" style="color:var(--gold);">${fmtCr(p.price)}</strong>
                </div>`
              )
              .join("")
          : '<p class="muted">No substitutes assigned.</p>';

        bodyHtml = `<div class="category-header">Playing XI</div>${xiHtml}<div class="category-header">Substitutes</div>${subsHtml}`;
      } else if (!t.squad.length) {
        bodyHtml = '<p class="muted">No players bought.</p>';
      } else {
        bodyHtml = summaryCategories
          .map(({ key, label }) => {
            const group = t.squad.filter((p) => p.role === key);
            if (!group.length) return "";
            const rows = group
              .map(
                (p) => `
                <div class="list-item">
                  <span><strong>${p.name}</strong>${getRoleBadgesHTML(layout, p.key)} <span class="muted">• ${p.nationality === "Overseas" ? "✈️ OS" : "IND"}</span></span>
                  <strong class="mono" style="color:var(--gold);">${fmtCr(p.price)}</strong>
                </div>`
              )
              .join("");
            return `<div class="category-header">${label} (${group.length})</div>${rows}`;
          })
          .join("");
      }

      return `
        <div class="card summary-team-card${isOpen ? " open" : ""}" style="border-top: 3px solid ${t.color};">
          <button type="button" class="summary-team-header" onclick="toggleSummaryTeamCard('${t.id}')">
            <h3 style="margin:0; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="dot" style="background:${t.color};color:${t.color}"></span>${t.id} — ${t.name}${ownerTag}
            </h3>
            <span class="row" style="flex-shrink:0; gap:6px;">
              ${statusHTML(t.online, t.isBot)}
              <span class="summary-team-chevron">▼</span>
            </span>
          </button>

          <div class="analytics-grid mono" style="margin-top:8px; margin-bottom: 4px; text-align:center; background:rgba(5,9,18,0.78); padding:8px; border-radius:10px;">
            <div><div class="muted" style="font-size:0.7rem;">Players</div><strong>${t.squad.length}/${room.maxSquad}</strong></div>
            <div><div class="muted" style="font-size:0.7rem;">Overseas</div><strong>${osCount}/${room.maxOverseas}</strong></div>
            <div><div class="muted" style="font-size:0.7rem;">Purse Left</div><strong style="color:var(--gold);">${fmtCr(t.purse)}</strong></div>
          </div>

          <div class="summary-team-body">
            <div class="row" style="justify-content: space-between; margin-bottom: 8px;">
              <div class="row">
                <button type="button" class="${mode === "squad" ? "btn-primary" : "btn-ghost"} btn-sm" onclick="setSummaryTeamView('${t.id}','squad')">Squad</button>
                <button type="button" class="${mode === "playing11" ? "btn-primary" : "btn-ghost"} btn-sm" onclick="setSummaryTeamView('${t.id}','playing11')">Playing 11</button>
              </div>
              <button type="button" class="btn-ghost btn-sm" onclick="copyTeamPlaying11('${t.id}')">Copy 11</button>
            </div>
            ${bodyHtml}
          </div>
        </div>`;
    })
    .join("");
}

if ($("input-username") && clientState.username) {
  $("input-username").value = clientState.username;
}
renderRulesInto("lobby-increment-rules", "lobby-rule-input");
const prefillRoom = new URLSearchParams(location.search).get("room");
const joinInput = $("input-join-code");
if (prefillRoom && joinInput) joinInput.value = prefillRoom.toUpperCase();
