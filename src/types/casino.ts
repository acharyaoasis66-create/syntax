export type EraMode = 'now' | '1999' | '2010' | '2077';

export type GameType = 'blackjack' | 'roulette' | 'dice';

export type TableStatus = 'Open' | 'Filling Fast' | 'Full';

export interface SeatedPlayer {
  id: string;
  name: string;
  handle: string;
  house: string;
  seatedAt: string;
}

export interface GameTable {
  id: string;
  name: string;
  gameType: GameType;
  room: string;
  dealerName: string;
  minBet: number;
  maxBet: number;
  minStackRequired: number;
  maxSeats: number;
  seatedPlayers: SeatedPlayer[];
  status: TableStatus;
  imageUrl?: string;
  summary: string;
  rules: string[];
  payoutNote: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  handle: string;
  house: string;
  chips: number;
  startingChips: number;
  handsPlayed: number;
  biggestWin: number;
  rebuyUsed: boolean;
  currentTableId: string | null;
  createdAt: string;
  lastActiveAt: string;
}

export interface ActivityItem {
  id: string;
  playerName: string;
  handle: string;
  tableName: string;
  outcomeText: string;
  chipDelta: number;
  timestamp: string;
}

export interface FloorStats {
  totalPlayers: number;
  totalOpenSeats: number;
  totalSeats: number;
  totalChipsInPlay: number;
  openTableCount: number;
}

export interface FloorSnapshot {
  tables: GameTable[];
  leaderboard: PlayerProfile[];
  stats: FloorStats;
  recentActivity: ActivityItem[];
}

export type Suit = '♠' | '♥' | '♦' | '♣';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface PlayingCard {
  suit: Suit;
  rank: Rank;
  hidden?: boolean;
}

export type BlackjackStatus =
  | 'playing'
  | 'player_blackjack'
  | 'player_win'
  | 'dealer_win'
  | 'push'
  | 'bust';

export interface BlackjackRoundState {
  tableId: string;
  bet: number;
  playerHand: PlayingCard[];
  dealerHand: PlayingCard[];
  playerTotal: number;
  dealerTotal: number | null;
  status: BlackjackStatus;
  payout: number;
  netDelta: number;
  canDouble: boolean;
  newBalance: number;
}

export type RouletteBetType =
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low'
  | 'high'
  | 'dozen1'
  | 'dozen2'
  | 'dozen3'
  | 'straight';

export interface RouletteBet {
  type: RouletteBetType;
  number?: number;
  amount: number;
}

export interface RouletteRoundResult {
  winningNumber: number;
  color: 'red' | 'black' | 'green';
  totalWagered: number;
  totalReturned: number;
  netDelta: number;
  newBalance: number;
  betBreakdown: Array<{
    label: string;
    wagered: number;
    returned: number;
    won: boolean;
  }>;
}

export type DiceBetType = 'under7' | 'exact7' | 'over7';

export interface DiceRoundResult {
  die1: number;
  die2: number;
  sum: number;
  betType: DiceBetType;
  wager: number;
  payout: number;
  won: boolean;
  netDelta: number;
  newBalance: number;
}
