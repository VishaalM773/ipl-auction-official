// auction.js
// Auction state manager and bidding loop built on top of players.js

import { createAuctionQueue, createUnsoldQueue } from "./players.js";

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

const DEFAULT_RULES = {
  maxSquadSize: 25,
  maxOverseas: 8,
  bidIncrement: 25, // in lakhs (e.g., 25 = ₹25L)
  reservePerSlot: 20, // minimum purse to keep per remaining open slot
};

export class AuctionEngine {
  constructor(teams, options = {}) {
    this.rules = { ...DEFAULT_RULES, ...options };
    this.reset(teams);
  }

  reset(teams) {
    this.teams = teams.map((t) => ({
      id: t.id,
      name: t.name,
      purse: t.purse, // in lakhs
      squad: [],
      overseasCount: 0,
    }));

    this.queue = createAuctionQueue().sort((a, b) => {
      const rankDiff = getSetRank(a.set) - getSetRank(b.set);
      return rankDiff !== 0 ? rankDiff : String(a.id).localeCompare(String(b.id));
    });
    this.currentIndex = 0;
    this.phase = "MAIN"; // "MAIN" | "ACCELERATED" | "FINISHED"
    this.currentBid = null;
    this.highestBidderId = null;
    this.sold = [];
    this.unsold = [];
    this.history = [];

    this._loadCurrentLot();
  }

  getCurrentPlayer() {
    if (this.phase === "FINISHED") return null;
    return this.queue[this.currentIndex] || null;
  }

  getTeam(teamId) {
    return this.teams.find((t) => t.id === teamId) || null;
  }

  _loadCurrentLot() {
    const player = this.getCurrentPlayer();
    if (!player) {
      this.currentBid = null;
      this.highestBidderId = null;
      return;
    }
    this.currentBid = player.basePrice;
    this.highestBidderId = null;
  }

  getNextBidAmount() {
    const player = this.getCurrentPlayer();
    if (!player) return null;
    if (this.highestBidderId === null) {
      return player.basePrice;
    }
    return this.currentBid + this.rules.bidIncrement;
  }

  canBid(teamId, amount = this.getNextBidAmount()) {
    const player = this.getCurrentPlayer();
    const team = this.getTeam(teamId);

    if (!player || this.phase === "FINISHED") {
      return { ok: false, reason: "Auction is not active." };
    }
    if (!team) {
      return { ok: false, reason: "Team not found." };
    }
    if (team.id === this.highestBidderId) {
      return { ok: false, reason: "Team is already the highest bidder." };
    }

    const minRequired = this.getNextBidAmount();
    if (amount < minRequired) {
      return { ok: false, reason: `Minimum bid is ${minRequired} lakhs.` };
    }

    if (team.squad.length >= this.rules.maxSquadSize) {
      return { ok: false, reason: "Squad is full." };
    }

    const isOverseas = player.country !== "IND";
    if (isOverseas && team.overseasCount >= this.rules.maxOverseas) {
      return { ok: false, reason: "Overseas player limit reached." };
    }

    const remainingSlotsAfterBuy = Math.max(
      0,
      this.rules.maxSquadSize - (team.squad.length + 1)
    );
    const maxAffordable =
      team.purse - remainingSlotsAfterBuy * this.rules.reservePerSlot;
    if (amount > maxAffordable) {
      return { ok: false, reason: "Insufficient purse after slot reserve." };
    }

    return { ok: true, amount };
  }

  placeBid(teamId, amount = this.getNextBidAmount()) {
    const check = this.canBid(teamId, amount);
    if (!check.ok) return check;

    this.currentBid = amount;
    this.highestBidderId = teamId;

    this.history.push({
      type: "BID",
      playerId: this.getCurrentPlayer().id,
      teamId,
      amount,
      phase: this.phase,
    });

    return { ok: true, teamId, bidAmount: amount };
  }

  hammer() {
    const player = this.getCurrentPlayer();
    if (!player || this.phase === "FINISHED") {
      return { ok: false, reason: "No active player." };
    }

    let result;
    if (this.highestBidderId !== null) {
      const team = this.getTeam(this.highestBidderId);
      const finalPrice = this.currentBid;
      const isOverseas = player.country !== "IND";

      team.purse -= finalPrice;
      if (isOverseas) team.overseasCount += 1;

      const record = {
        ...player,
        status: "sold",
        soldTo: team.id,
        soldToName: team.name,
        soldPrice: finalPrice,
      };

      team.squad.push(record);
      this.sold.push(record);
      this.history.push({
        type: "SOLD",
        playerId: player.id,
        teamId: team.id,
        amount: finalPrice,
      });
      result = { ok: true, status: "sold", record };
    } else {
      const record = {
        ...player,
        status: "unsold",
        soldTo: null,
        soldPrice: null,
      };
      this.unsold.push(record);
      this.history.push({
        type: "UNSOLD",
        playerId: player.id,
        phase: this.phase,
      });
      result = { ok: true, status: "unsold", record };
    }

    this._advanceQueue();
    return result;
  }

  _advanceQueue() {
    this.currentIndex += 1;

    if (this.currentIndex < this.queue.length) {
      this._loadCurrentLot();
      return;
    }

    if (this.phase === "MAIN" && this.unsold.length > 0) {
      const pool = [...this.unsold];
      this.unsold = [];
      this.queue = createUnsoldQueue(pool);
      this.currentIndex = 0;
      this.phase = "ACCELERATED";
      this._loadCurrentLot();
      return;
    }

    this.phase = "FINISHED";
    this.currentBid = null;
    this.highestBidderId = null;
  }

  toJSON() {
    return {
      rules: this.rules,
      teams: this.teams,
      queue: this.queue,
      currentIndex: this.currentIndex,
      phase: this.phase,
      currentBid: this.currentBid,
      highestBidderId: this.highestBidderId,
      sold: this.sold,
      unsold: this.unsold,
      history: this.history,
    };
  }

  static fromJSON(data) {
    const engine = new AuctionEngine(data.teams, data.rules);
    engine.teams = data.teams;
    engine.queue = data.queue;
    engine.currentIndex = data.currentIndex;
    engine.phase = data.phase;
    engine.currentBid = data.currentBid;
    engine.highestBidderId = data.highestBidderId;
    engine.sold = data.sold;
    engine.unsold = data.unsold;
    engine.history = data.history;
    return engine;
  }
}
