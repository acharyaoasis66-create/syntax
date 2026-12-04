import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';
import type {
  ActivityItem,
  BlackjackRoundState,
  DiceBetType,
  FloorSnapshot,
  GameTable,
  PlayerProfile,
  PlayingCard,
  Rank,
  RouletteBet,
  Suit,
  TableStatus,
} from './src/types/casino.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const STARTING_CHIPS = 2500;
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'casino-state.json');

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

interface InternalBlackjackHand {
  tableId: string;
  bet: number;
  deck: PlayingCard[];
  playerHand: PlayingCard[];
  dealerHand: PlayingCard[];
  status: BlackjackRoundState['status'];
}

interface PersistedState {
  tables: Omit<GameTable, 'status'>[];
  players: PlayerProfile[];
  recentActivity: ActivityItem[];
}

const activeBlackjackHands = new Map<string, InternalBlackjackHand>();
const sseClients = new Set<express.Response>();

function computeTableStatus(occupied: number, maxSeats: number): TableStatus {
  if (occupied >= maxSeats) return 'Full';
  if (maxSeats - occupied <= 2) return 'Filling Fast';
  return 'Open';
}

function createSeedState(): PersistedState {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  const players: PlayerProfile[] = [
    {
      id: 'p_maya',
      name: 'Maya Chen',
      handle: 'maya_ee26',
      house: 'Engineering',
      chips: 6850,
      startingChips: STARTING_CHIPS,
      handsPlayed: 24,
      biggestWin: 1800,
      rebuyUsed: false,
      currentTableId: 'tbl_bj_high',
      createdAt: minsAgo(95),
      lastActiveAt: minsAgo(2),
    },
    {
      id: 'p_arjun',
      name: 'Arjun Patel',
      handle: 'arjun_fin27',
      house: 'Business',
      chips: 5420,
      startingChips: STARTING_CHIPS,
      handsPlayed: 19,
      biggestWin: 1200,
      rebuyUsed: false,
      currentTableId: 'tbl_roulette',
      createdAt: minsAgo(88),
      lastActiveAt: minsAgo(4),
    },
    {
      id: 'p_sofia',
      name: 'Sofia Alvarez',
      handle: 'sofia_arch',
      house: 'Design',
      chips: 4790,
      startingChips: STARTING_CHIPS,
      handsPlayed: 16,
      biggestWin: 1400,
      rebuyUsed: false,
      currentTableId: 'tbl_bj_classic',
      createdAt: minsAgo(74),
      lastActiveAt: minsAgo(5),
    },
    {
      id: 'p_liam',
      name: 'Liam O’Connor',
      handle: 'liam_phys',
      house: 'Arts & Sciences',
      chips: 3960,
      startingChips: STARTING_CHIPS,
      handsPlayed: 14,
      biggestWin: 800,
      rebuyUsed: false,
      currentTableId: 'tbl_bj_classic',
      createdAt: minsAgo(69),
      lastActiveAt: minsAgo(7),
    },
    {
      id: 'p_nadia',
      name: 'Nadia Kim',
      handle: 'nadia_cs',
      house: 'Engineering',
      chips: 3450,
      startingChips: STARTING_CHIPS,
      handsPlayed: 11,
      biggestWin: 750,
      rebuyUsed: false,
      currentTableId: 'tbl_dice',
      createdAt: minsAgo(61),
      lastActiveAt: minsAgo(6),
    },
    {
      id: 'p_devon',
      name: 'Devon Brooks',
      handle: 'dbrooks_track',
      house: 'Athletics',
      chips: 3100,
      startingChips: STARTING_CHIPS,
      handsPlayed: 12,
      biggestWin: 600,
      rebuyUsed: false,
      currentTableId: 'tbl_roulette',
      createdAt: minsAgo(55),
      lastActiveAt: minsAgo(9),
    },
    {
      id: 'p_priya',
      name: 'Priya Nair',
      handle: 'priya_bio',
      house: 'Arts & Sciences',
      chips: 2875,
      startingChips: STARTING_CHIPS,
      handsPlayed: 9,
      biggestWin: 500,
      rebuyUsed: false,
      currentTableId: 'tbl_bj_classic',
      createdAt: minsAgo(42),
      lastActiveAt: minsAgo(11),
    },
    {
      id: 'p_marco',
      name: 'Marco Rossi',
      handle: 'marco_mba',
      house: 'Business',
      chips: 2625,
      startingChips: STARTING_CHIPS,
      handsPlayed: 8,
      biggestWin: 450,
      rebuyUsed: false,
      currentTableId: 'tbl_bj_classic',
      createdAt: minsAgo(36),
      lastActiveAt: minsAgo(12),
    },
    {
      id: 'p_tessa',
      name: 'Tessa Wright',
      handle: 'tessa_id',
      house: 'Design',
      chips: 2150,
      startingChips: STARTING_CHIPS,
      handsPlayed: 7,
      biggestWin: 350,
      rebuyUsed: false,
      currentTableId: 'tbl_bj_classic',
      createdAt: minsAgo(29),
      lastActiveAt: minsAgo(15),
    },
    {
      id: 'p_omar',
      name: 'Omar Hassan',
      handle: 'omar_row',
      house: 'Athletics',
      chips: 1840,
      startingChips: STARTING_CHIPS,
      handsPlayed: 10,
      biggestWin: 400,
      rebuyUsed: false,
      currentTableId: 'tbl_dice',
      createdAt: minsAgo(21),
      lastActiveAt: minsAgo(8),
    },
  ];

  const seatFor = (p: PlayerProfile) => ({
    id: p.id,
    name: p.name,
    handle: p.handle,
    house: p.house,
    seatedAt: p.lastActiveAt,
  });

  const tables: Omit<GameTable, 'status'>[] = [
    {
      id: 'tbl_bj_classic',
      name: 'Classic Blackjack',
      gameType: 'blackjack',
      room: 'Grand Union Main Hall',
      dealerName: 'Dealer Elena',
      minBet: 25,
      maxBet: 500,
      minStackRequired: 25,
      maxSeats: 7,
      seatedPlayers: players
        .filter((p) => p.currentTableId === 'tbl_bj_classic')
        .map(seatFor),
      imageUrl: '/src/assets/images/table_blackjack_felt_1796367391701.jpg',
      summary: 'Beat the dealer to 21 without busting in fast six-deck fest play.',
      rules: [
        'Get a higher total than the dealer without exceeding 21.',
        'Number cards count at face value; J, Q, K count as 10; Aces count as 1 or 11.',
        'Dealer draws to 16 and stands on all 17s. Natural Blackjack pays 3:2.',
      ],
      payoutNote: 'Blackjack 3:2 · Standard Win 1:1',
    },
    {
      id: 'tbl_roulette',
      name: 'European Roulette',
      gameType: 'roulette',
      room: 'West Alcove',
      dealerName: 'Croupier Julian',
      minBet: 10,
      maxBet: 500,
      minStackRequired: 10,
      maxSeats: 8,
      seatedPlayers: players
        .filter((p) => p.currentTableId === 'tbl_roulette')
        .map(seatFor),
      imageUrl: '/src/assets/images/table_roulette_wheel_1796367391551.jpg',
      summary: 'Single-zero wheel with straight numbers, dozens, and even-money bets.',
      rules: [
        'Place play chips on Red/Black, Even/Odd, Low/High, Dozens, or any number 0–36.',
        'Multiple bets can be stacked on a single spin before releasing the ivory ball.',
        'Green 0 wins only for players with chips placed directly on 0.',
      ],
      payoutNote: 'Straight 35:1 · Dozens 2:1 · Even Money 1:1',
    },
    {
      id: 'tbl_dice',
      name: 'Crimson Dice',
      gameType: 'dice',
      room: 'Mezzanine Lounge',
      dealerName: 'Boxman Sam',
      minBet: 10,
      maxBet: 300,
      minStackRequired: 10,
      maxSeats: 6,
      seatedPlayers: players
        .filter((p) => p.currentTableId === 'tbl_dice')
        .map(seatFor),
      imageUrl: '/src/assets/images/table_dice_lounge_1796367392400.jpg',
      summary: 'Quick-fire two-dice call on Under 7, Exact 7, or Over 7.',
      rules: [
        'Pick Under 7 (totals 2–6), Exact 7, or Over 7 (totals 8–12) before the roll.',
        'Two fair six-sided dice are rolled simultaneously onto the felt.',
        'Under 7 and Over 7 pay 1:1; calling Exact 7 pays 4:1.',
      ],
      payoutNote: 'Under / Over 1:1 · Exact 7 4:1',
    },
    {
      id: 'tbl_bj_high',
      name: 'Founders High-Limit 21',
      gameType: 'blackjack',
      room: 'Founders Gallery',
      dealerName: 'Dealer Marcus',
      minBet: 100,
      maxBet: 1000,
      minStackRequired: 500,
      maxSeats: 5,
      seatedPlayers: players
        .filter((p) => p.currentTableId === 'tbl_bj_high')
        .map(seatFor),
      summary: 'Elevated play-chip limits for players holding 500+ chips.',
      rules: [
        'Requires at least 500 play chips in your stack to take a seat.',
        'Double Down is available on any opening two-card hand.',
        'Dealer stands on all 17s. Natural Blackjack pays 3:2 in fest chips.',
      ],
      payoutNote: 'Blackjack 3:2 · Double Down Allowed',
    },
  ];

  const recentActivity: ActivityItem[] = [
    {
      id: 'act_1',
      playerName: 'Maya Chen',
      handle: 'maya_ee26',
      tableName: 'Founders High-Limit 21',
      outcomeText: 'Natural Blackjack',
      chipDelta: 900,
      timestamp: minsAgo(2),
    },
    {
      id: 'act_2',
      playerName: 'Arjun Patel',
      handle: 'arjun_fin27',
      tableName: 'European Roulette',
      outcomeText: 'Hit 17 Black + Red/Odd split',
      chipDelta: 720,
      timestamp: minsAgo(4),
    },
    {
      id: 'act_3',
      playerName: 'Nadia Kim',
      handle: 'nadia_cs',
      tableName: 'Crimson Dice',
      outcomeText: 'Called Exact 7 (3 + 4)',
      chipDelta: 400,
      timestamp: minsAgo(6),
    },
  ];

  return {tables, players, recentActivity};
}

function loadState(): PersistedState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.tables) && Array.isArray(parsed.players)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read persisted casino state, recreating seed:', err);
  }
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

function saveState(state: PersistedState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

let state: PersistedState = loadState();

function getFloorSnapshot(): FloorSnapshot {
  const tables: GameTable[] = state.tables.map((t) => ({
    ...t,
    status: computeTableStatus(t.seatedPlayers.length, t.maxSeats),
  }));

  const leaderboard = [...state.players].sort((a, b) => {
    if (b.chips !== a.chips) return b.chips - a.chips;
    return b.biggestWin - a.biggestWin;
  });

  const totalSeats = tables.reduce((acc, t) => acc + t.maxSeats, 0);
  const occupiedSeats = tables.reduce((acc, t) => acc + t.seatedPlayers.length, 0);
  const totalChipsInPlay = state.players.reduce((acc, p) => acc + p.chips, 0);
  const openTableCount = tables.filter((t) => t.status !== 'Full').length;

  return {
    tables,
    leaderboard,
    stats: {
      totalPlayers: state.players.length,
      totalOpenSeats: Math.max(0, totalSeats - occupiedSeats),
      totalSeats,
      totalChipsInPlay,
      openTableCount,
    },
    recentActivity: state.recentActivity.slice(0, 12),
  };
}

function broadcastFloorUpdate(): void {
  const snapshot = getFloorSnapshot();
  const payload = `data: ${JSON.stringify(snapshot)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function pushActivity(item: Omit<ActivityItem, 'id' | 'timestamp'>): void {
  state.recentActivity.unshift({
    ...item,
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  });
  if (state.recentActivity.length > 20) {
    state.recentActivity = state.recentActivity.slice(0, 20);
  }
}

function createShuffledDeck(): PlayingCard[] {
  const suits: Suit[] = ['♠', '♥', '♦', '♣'];
  const ranks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const deck: PlayingCard[] = [];
  for (let d = 0; d < 4; d++) {
    for (const suit of suits) {
      for (const rank of ranks) {
        deck.push({suit, rank});
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function calculateHandTotal(cards: PlayingCard[]): number {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === 'A') {
      aces += 1;
      total += 11;
    } else if (['K', 'Q', 'J'].includes(card.rank)) {
      total += 10;
    } else {
      total += Number(card.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function serializeBlackjackState(
  hand: InternalBlackjackHand,
  player: PlayerProfile,
  payout: number,
  netDelta: number
): BlackjackRoundState {
  const revealDealer = hand.status !== 'playing';
  const dealerCards = hand.dealerHand.map((card, idx) =>
    !revealDealer && idx === 1 ? {...card, hidden: true} : {...card, hidden: false}
  );
  return {
    tableId: hand.tableId,
    bet: hand.bet,
    playerHand: hand.playerHand,
    dealerHand: dealerCards,
    playerTotal: calculateHandTotal(hand.playerHand),
    dealerTotal: revealDealer ? calculateHandTotal(hand.dealerHand) : null,
    status: hand.status,
    payout,
    netDelta,
    canDouble:
      hand.status === 'playing' &&
      hand.playerHand.length === 2 &&
      player.chips >= hand.bet,
    newBalance: player.chips,
  };
}

function formatRouletteBetLabel(bet: RouletteBet): string {
  switch (bet.type) {
    case 'red':
      return 'Red';
    case 'black':
      return 'Black';
    case 'even':
      return 'Even';
    case 'odd':
      return 'Odd';
    case 'low':
      return '1–18';
    case 'high':
      return '19–36';
    case 'dozen1':
      return '1st 12';
    case 'dozen2':
      return '2nd 12';
    case 'dozen3':
      return '3rd 12';
    case 'straight':
      return `#${bet.number ?? 0}`;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/floor', (_req, res) => {
    res.json(getFloorSnapshot());
  });

  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(`data: ${JSON.stringify(getFloorSnapshot())}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  app.post('/api/players/signup', (req, res) => {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawHandle = typeof req.body?.handle === 'string' ? req.body.handle.trim() : '';
    const rawHouse = typeof req.body?.house === 'string' ? req.body.house.trim() : 'Engineering';

    const cleanHandle = rawHandle.replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_]/g, '');

    if (rawName.length < 2 || rawName.length > 40) {
      res.status(400).json({error: 'Display name must be between 2 and 40 characters.'});
      return;
    }
    if (cleanHandle.length < 2 || cleanHandle.length > 24) {
      res.status(400).json({
        error: 'Campus handle must be 2–24 letters, numbers, or underscores.',
      });
      return;
    }

    const existing = state.players.find((p) => p.handle.toLowerCase() === cleanHandle);
    if (existing) {
      res.status(409).json({
        error: `Handle @${cleanHandle} is already registered. Use "Resume Existing Pass" to sign back in.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const player: PlayerProfile = {
      id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: rawName,
      handle: cleanHandle,
      house: rawHouse || 'General',
      chips: STARTING_CHIPS,
      startingChips: STARTING_CHIPS,
      handsPlayed: 0,
      biggestWin: 0,
      rebuyUsed: false,
      currentTableId: null,
      createdAt: now,
      lastActiveAt: now,
    };

    state.players.push(player);
    pushActivity({
      playerName: player.name,
      handle: player.handle,
      tableName: 'Registration Desk',
      outcomeText: `Claimed ${STARTING_CHIPS.toLocaleString()} starting chips`,
      chipDelta: STARTING_CHIPS,
    });
    saveState(state);
    broadcastFloorUpdate();

    res.status(201).json({player});
  });

  app.post('/api/players/resume', (req, res) => {
    const rawHandle = typeof req.body?.handle === 'string' ? req.body.handle.trim() : '';
    const cleanHandle = rawHandle.replace(/^@+/, '').toLowerCase();
    const player = state.players.find((p) => p.handle.toLowerCase() === cleanHandle);
    if (!player) {
      res.status(404).json({error: 'No registered fest pass found for that campus handle.'});
      return;
    }
    player.lastActiveAt = new Date().toISOString();
    saveState(state);
    res.json({player});
  });

  app.get('/api/players/:id', (req, res) => {
    const player = state.players.find((p) => p.id === req.params.id);
    if (!player) {
      res.status(404).json({error: 'Player pass not found.'});
      return;
    }
    res.json({player});
  });

  app.post('/api/players/:id/rebuy', (req, res) => {
    const player = state.players.find((p) => p.id === req.params.id);
    if (!player) {
      res.status(404).json({error: 'Player pass not found.'});
      return;
    }
    if (player.rebuyUsed) {
      res.status(400).json({error: 'Your one-time 500-chip fest rebuy has already been used.'});
      return;
    }
    if (player.chips >= 10) {
      res.status(400).json({error: 'Consolation rebuy unlocks only when your stack drops below 10 chips.'});
      return;
    }
    player.chips += 500;
    player.rebuyUsed = true;
    player.lastActiveAt = new Date().toISOString();
    pushActivity({
      playerName: player.name,
      handle: player.handle,
      tableName: 'Cashier Cage',
      outcomeText: 'Claimed 500-chip consolation rebuy',
      chipDelta: 500,
    });
    saveState(state);
    broadcastFloorUpdate();
    res.json({player});
  });

  app.post('/api/tables/:tableId/seat', (req, res) => {
    const {tableId} = req.params;
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
    const action = req.body?.action === 'leave' ? 'leave' : 'join';

    const player = state.players.find((p) => p.id === playerId);
    if (!player) {
      res.status(404).json({error: 'Claim a player pass before taking a seat.'});
      return;
    }
    const table = state.tables.find((t) => t.id === tableId);
    if (!table) {
      res.status(404).json({error: 'Table not found.'});
      return;
    }

    if (action === 'leave') {
      table.seatedPlayers = table.seatedPlayers.filter((sp) => sp.id !== player.id);
      if (player.currentTableId === table.id) {
        player.currentTableId = null;
      }
      saveState(state);
      broadcastFloorUpdate();
      res.json({player, floor: getFloorSnapshot()});
      return;
    }

    const alreadyHere = table.seatedPlayers.some((sp) => sp.id === player.id);
    if (!alreadyHere) {
      if (table.seatedPlayers.length >= table.maxSeats) {
        res.status(409).json({error: `${table.name} is currently full. Pick another open table.`});
        return;
      }
      if (player.chips < table.minStackRequired) {
        res.status(400).json({
          error: `Requires at least ${table.minStackRequired.toLocaleString()} chips to sit at ${table.name}.`,
        });
        return;
      }

      // Remove player from any previous table
      for (const other of state.tables) {
        other.seatedPlayers = other.seatedPlayers.filter((sp) => sp.id !== player.id);
      }

      table.seatedPlayers.push({
        id: player.id,
        name: player.name,
        handle: player.handle,
        house: player.house,
        seatedAt: new Date().toISOString(),
      });
      player.currentTableId = table.id;
      player.lastActiveAt = new Date().toISOString();
      saveState(state);
      broadcastFloorUpdate();
    }

    res.json({player, floor: getFloorSnapshot()});
  });

  app.post('/api/games/blackjack/deal', (req, res) => {
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
    const tableId = typeof req.body?.tableId === 'string' ? req.body.tableId : '';
    const bet = Math.floor(Number(req.body?.bet));

    const player = state.players.find((p) => p.id === playerId);
    const table = state.tables.find((t) => t.id === tableId && t.gameType === 'blackjack');
    if (!player || !table) {
      res.status(404).json({error: 'Player pass or Blackjack table not found.'});
      return;
    }
    if (!Number.isFinite(bet) || bet < table.minBet || bet > table.maxBet) {
      res.status(400).json({error: `Wager must be between ${table.minBet} and ${table.maxBet} chips.`});
      return;
    }
    if (player.chips < bet) {
      res.status(400).json({error: 'Not enough chips in your stack for that wager.'});
      return;
    }

    // Ensure player is seated if seat available
    if (!table.seatedPlayers.some((sp) => sp.id === player.id)) {
      if (table.seatedPlayers.length >= table.maxSeats) {
        res.status(409).json({error: `${table.name} is currently full.`});
        return;
      }
      for (const other of state.tables) {
        other.seatedPlayers = other.seatedPlayers.filter((sp) => sp.id !== player.id);
      }
      table.seatedPlayers.push({
        id: player.id,
        name: player.name,
        handle: player.handle,
        house: player.house,
        seatedAt: new Date().toISOString(),
      });
      player.currentTableId = table.id;
    }

    player.chips -= bet;
    player.lastActiveAt = new Date().toISOString();

    const deck = createShuffledDeck();
    const playerHand = [deck.pop()!, deck.pop()!];
    const dealerHand = [deck.pop()!, deck.pop()!];

    const playerTotal = calculateHandTotal(playerHand);
    const dealerTotal = calculateHandTotal(dealerHand);

    let status: BlackjackRoundState['status'] = 'playing';
    let payout = 0;
    let netDelta = 0;

    if (playerTotal === 21 || dealerTotal === 21) {
      if (playerTotal === 21 && dealerTotal === 21) {
        status = 'push';
        payout = bet;
        netDelta = 0;
      } else if (playerTotal === 21) {
        status = 'player_blackjack';
        payout = Math.floor(bet * 2.5);
        netDelta = payout - bet;
      } else {
        status = 'dealer_win';
        payout = 0;
        netDelta = -bet;
      }

      player.chips += payout;
      player.handsPlayed += 1;
      if (netDelta > player.biggestWin) player.biggestWin = netDelta;
      pushActivity({
        playerName: player.name,
        handle: player.handle,
        tableName: table.name,
        outcomeText:
          status === 'player_blackjack'
            ? 'Hit Natural Blackjack'
            : status === 'push'
              ? 'Pushed on 21'
              : 'Dealer had Blackjack',
        chipDelta: netDelta,
      });
    }

    const round: InternalBlackjackHand = {
      tableId: table.id,
      bet,
      deck,
      playerHand,
      dealerHand,
      status,
    };

    if (status === 'playing') {
      activeBlackjackHands.set(player.id, round);
    } else {
      activeBlackjackHands.delete(player.id);
    }

    saveState(state);
    broadcastFloorUpdate();

    res.json({
      round: serializeBlackjackState(round, player, payout, netDelta),
      player,
    });
  });

  app.post('/api/games/blackjack/action', (req, res) => {
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
    const action = req.body?.action as 'hit' | 'stand' | 'double';

    const player = state.players.find((p) => p.id === playerId);
    const round = activeBlackjackHands.get(playerId);
    if (!player || !round || round.status !== 'playing') {
      res.status(400).json({error: 'No active hand in progress.'});
      return;
    }

    const table = state.tables.find((t) => t.id === round.tableId);
    const tableName = table?.name ?? 'Blackjack';

    if (action === 'double') {
      if (round.playerHand.length !== 2 || player.chips < round.bet) {
        res.status(400).json({error: 'Cannot double down on this hand.'});
        return;
      }
      player.chips -= round.bet;
      round.bet *= 2;
      round.playerHand.push(round.deck.pop()!);
    } else if (action === 'hit') {
      round.playerHand.push(round.deck.pop()!);
    }

    const playerTotal = calculateHandTotal(round.playerHand);
    let payout = 0;
    let netDelta = 0;

    if (playerTotal > 21) {
      round.status = 'bust';
      payout = 0;
      netDelta = -round.bet;
    } else if (action === 'stand' || action === 'double' || playerTotal === 21) {
      while (calculateHandTotal(round.dealerHand) < 17) {
        round.dealerHand.push(round.deck.pop()!);
      }
      const dealerTotal = calculateHandTotal(round.dealerHand);
      if (dealerTotal > 21 || playerTotal > dealerTotal) {
        round.status = 'player_win';
        payout = round.bet * 2;
        netDelta = round.bet;
      } else if (playerTotal === dealerTotal) {
        round.status = 'push';
        payout = round.bet;
        netDelta = 0;
      } else {
        round.status = 'dealer_win';
        payout = 0;
        netDelta = -round.bet;
      }
    }

    if (round.status !== 'playing') {
      player.chips += payout;
      player.handsPlayed += 1;
      player.lastActiveAt = new Date().toISOString();
      if (netDelta > player.biggestWin) player.biggestWin = netDelta;
      activeBlackjackHands.delete(player.id);

      const outcomeLabel =
        round.status === 'player_win'
          ? `Won ${round.bet} chips (${playerTotal} vs ${calculateHandTotal(round.dealerHand)})`
          : round.status === 'push'
            ? `Pushed at ${playerTotal}`
            : round.status === 'bust'
              ? `Busted at ${playerTotal}`
              : `Dealer won (${calculateHandTotal(round.dealerHand)} vs ${playerTotal})`;

      pushActivity({
        playerName: player.name,
        handle: player.handle,
        tableName,
        outcomeText: outcomeLabel,
        chipDelta: netDelta,
      });
    }

    saveState(state);
    broadcastFloorUpdate();

    res.json({
      round: serializeBlackjackState(round, player, payout, netDelta),
      player,
    });
  });

  app.post('/api/games/roulette/spin', (req, res) => {
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
    const tableId = typeof req.body?.tableId === 'string' ? req.body.tableId : 'tbl_roulette';
    const bets = Array.isArray(req.body?.bets) ? (req.body.bets as RouletteBet[]) : [];

    const player = state.players.find((p) => p.id === playerId);
    const table = state.tables.find((t) => t.id === tableId && t.gameType === 'roulette');
    if (!player || !table) {
      res.status(404).json({error: 'Player pass or Roulette table not found.'});
      return;
    }
    if (bets.length === 0) {
      res.status(400).json({error: 'Place at least one chip bet on the felt.'});
      return;
    }

    const sanitizedBets = bets.map((b) => ({
      ...b,
      amount: Math.floor(Number(b.amount)),
    }));
    const totalWagered = sanitizedBets.reduce((sum, b) => sum + b.amount, 0);

    if (
      sanitizedBets.some((b) => !Number.isFinite(b.amount) || b.amount <= 0) ||
      totalWagered < table.minBet ||
      totalWagered > table.maxBet
    ) {
      res.status(400).json({
        error: `Total spin wager must be between ${table.minBet} and ${table.maxBet} chips.`,
      });
      return;
    }
    if (player.chips < totalWagered) {
      res.status(400).json({error: 'Not enough chips for those wagers.'});
      return;
    }

    if (!table.seatedPlayers.some((sp) => sp.id === player.id) && table.seatedPlayers.length < table.maxSeats) {
      for (const other of state.tables) {
        other.seatedPlayers = other.seatedPlayers.filter((sp) => sp.id !== player.id);
      }
      table.seatedPlayers.push({
        id: player.id,
        name: player.name,
        handle: player.handle,
        house: player.house,
        seatedAt: new Date().toISOString(),
      });
      player.currentTableId = table.id;
    }

    const winningNumber = Math.floor(Math.random() * 37);
    const color: 'red' | 'black' | 'green' =
      winningNumber === 0 ? 'green' : RED_NUMBERS.has(winningNumber) ? 'red' : 'black';

    let totalReturned = 0;
    const betBreakdown = sanitizedBets.map((bet) => {
      let returned = 0;
      if (bet.type === 'straight' && bet.number === winningNumber) {
        returned = bet.amount * 36;
      } else if (bet.type === 'red' && color === 'red') {
        returned = bet.amount * 2;
      } else if (bet.type === 'black' && color === 'black') {
        returned = bet.amount * 2;
      } else if (bet.type === 'even' && winningNumber !== 0 && winningNumber % 2 === 0) {
        returned = bet.amount * 2;
      } else if (bet.type === 'odd' && winningNumber % 2 === 1) {
        returned = bet.amount * 2;
      } else if (bet.type === 'low' && winningNumber >= 1 && winningNumber <= 18) {
        returned = bet.amount * 2;
      } else if (bet.type === 'high' && winningNumber >= 19 && winningNumber <= 36) {
        returned = bet.amount * 2;
      } else if (bet.type === 'dozen1' && winningNumber >= 1 && winningNumber <= 12) {
        returned = bet.amount * 3;
      } else if (bet.type === 'dozen2' && winningNumber >= 13 && winningNumber <= 24) {
        returned = bet.amount * 3;
      } else if (bet.type === 'dozen3' && winningNumber >= 25 && winningNumber <= 36) {
        returned = bet.amount * 3;
      }
      totalReturned += returned;
      return {
        label: formatRouletteBetLabel(bet),
        wagered: bet.amount,
        returned,
        won: returned > 0,
      };
    });

    const netDelta = totalReturned - totalWagered;
    player.chips = player.chips - totalWagered + totalReturned;
    player.handsPlayed += 1;
    player.lastActiveAt = new Date().toISOString();
    if (netDelta > player.biggestWin) player.biggestWin = netDelta;

    pushActivity({
      playerName: player.name,
      handle: player.handle,
      tableName: table.name,
      outcomeText: `Spun ${winningNumber} ${color.toUpperCase()}`,
      chipDelta: netDelta,
    });

    saveState(state);
    broadcastFloorUpdate();

    res.json({
      result: {
        winningNumber,
        color,
        totalWagered,
        totalReturned,
        netDelta,
        newBalance: player.chips,
        betBreakdown,
      },
      player,
    });
  });

  app.post('/api/games/dice/roll', (req, res) => {
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
    const tableId = typeof req.body?.tableId === 'string' ? req.body.tableId : 'tbl_dice';
    const betType = req.body?.betType as DiceBetType;
    const wager = Math.floor(Number(req.body?.amount));

    const player = state.players.find((p) => p.id === playerId);
    const table = state.tables.find((t) => t.id === tableId && t.gameType === 'dice');
    if (!player || !table) {
      res.status(404).json({error: 'Player pass or Crimson Dice table not found.'});
      return;
    }
    if (!['under7', 'exact7', 'over7'].includes(betType)) {
      res.status(400).json({error: 'Choose Under 7, Exact 7, or Over 7.'});
      return;
    }
    if (!Number.isFinite(wager) || wager < table.minBet || wager > table.maxBet) {
      res.status(400).json({error: `Wager must be between ${table.minBet} and ${table.maxBet} chips.`});
      return;
    }
    if (player.chips < wager) {
      res.status(400).json({error: 'Not enough chips for that roll.'});
      return;
    }

    if (!table.seatedPlayers.some((sp) => sp.id === player.id) && table.seatedPlayers.length < table.maxSeats) {
      for (const other of state.tables) {
        other.seatedPlayers = other.seatedPlayers.filter((sp) => sp.id !== player.id);
      }
      table.seatedPlayers.push({
        id: player.id,
        name: player.name,
        handle: player.handle,
        house: player.house,
        seatedAt: new Date().toISOString(),
      });
      player.currentTableId = table.id;
    }

    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = Math.floor(Math.random() * 6) + 1;
    const sum = die1 + die2;

    let won = false;
    let payout = 0;
    if (betType === 'under7' && sum < 7) {
      won = true;
      payout = wager * 2;
    } else if (betType === 'over7' && sum > 7) {
      won = true;
      payout = wager * 2;
    } else if (betType === 'exact7' && sum === 7) {
      won = true;
      payout = wager * 5;
    }

    const netDelta = payout - wager;
    player.chips = player.chips - wager + payout;
    player.handsPlayed += 1;
    player.lastActiveAt = new Date().toISOString();
    if (netDelta > player.biggestWin) player.biggestWin = netDelta;

    const callName = betType === 'under7' ? 'Under 7' : betType === 'exact7' ? 'Exact 7' : 'Over 7';
    pushActivity({
      playerName: player.name,
      handle: player.handle,
      tableName: table.name,
      outcomeText: `Rolled ${sum} (${die1} + ${die2}) on ${callName}`,
      chipDelta: netDelta,
    });

    saveState(state);
    broadcastFloorUpdate();

    res.json({
      result: {
        die1,
        die2,
        sum,
        betType,
        wager,
        payout,
        won,
        netDelta,
        newBalance: player.chips,
      },
      player,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Union Royale Fest Casino running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
