import {AnimatePresence, motion} from 'motion/react';
import {useState} from 'react';
import type {
  GameTable,
  PlayerProfile,
  RouletteBet,
  RouletteBetType,
  RouletteRoundResult,
} from '../types/casino';
import {playChipClick, playLossTone, playWinChime} from '../utils/sound';
import {AnimatedNumber} from './AnimatedNumber';
import {CasinoChip} from './CasinoChip';

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const WHEEL_POCKETS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

interface RouletteTableViewProps {
  table: GameTable;
  player: PlayerProfile | null;
  onPlayerUpdated: (player: PlayerProfile) => void;
  onRequireAuth: () => void;
  onClose: () => void;
}

export function RouletteTableView({
  table,
  player,
  onPlayerUpdated,
  onRequireAuth,
  onClose,
}: RouletteTableViewProps) {
  const [chipSize, setChipSize] = useState<number>(25);
  const [bets, setBets] = useState<RouletteBet[]>([]);
  const [lastBets, setLastBets] = useState<RouletteBet[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [ballAngle, setBallAngle] = useState(0);
  const [result, setResult] = useState<RouletteRoundResult | null>(null);
  const [history, setHistory] = useState<Array<{num: number; color: 'red' | 'black' | 'green'}>>([]);
  const [error, setError] = useState<string | null>(null);

  const totalWagered = bets.reduce((s, b) => s + b.amount, 0);

  const addBet = (type: RouletteBetType, number?: number) => {
    if (!player) {
      onRequireAuth();
      return;
    }
    setError(null);
    if (totalWagered + chipSize > table.maxBet) {
      setError(`Table max is ${table.maxBet} chips per spin.`);
      return;
    }
    if (totalWagered + chipSize > player.chips) {
      setError('Not enough chips remaining in your stack.');
      return;
    }
    playChipClick();
    setBets((prev) => {
      const idx = prev.findIndex((b) => b.type === type && b.number === number);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {...next[idx], amount: next[idx].amount + chipSize};
        return next;
      }
      return [...prev, {type, number, amount: chipSize}];
    });
  };

  const getBetAmount = (type: RouletteBetType, number?: number): number => {
    return bets.find((b) => b.type === type && b.number === number)?.amount ?? 0;
  };

  const handleSpin = async () => {
    if (!player) {
      onRequireAuth();
      return;
    }
    if (bets.length === 0) {
      setError('Place at least one chip on the felt before spinning.');
      return;
    }
    setError(null);
    setSpinning(true);
    setWheelAngle((a) => a + 1080 + Math.floor(Math.random() * 240));
    setBallAngle((a) => a - 1440 - Math.floor(Math.random() * 240));
    playChipClick();

    try {
      const res = await fetch('/api/games/roulette/spin', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({playerId: player.id, tableId: table.id, bets}),
      });
      const data = await res.json();
      if (!res.ok) {
        setSpinning(false);
        setError(data.error || 'Could not spin wheel.');
        return;
      }

      setTimeout(() => {
        setSpinning(false);
        setResult(data.result);
        setHistory((prev) => [
          {num: data.result.winningNumber, color: data.result.color},
          ...prev.slice(0, 7),
        ]);
        setLastBets(bets);
        setBets([]);
        onPlayerUpdated(data.player);
        if (data.result.netDelta > 0) playWinChime();
        else if (data.result.netDelta < 0) playLossTone();
      }, 950);
    } catch {
      setSpinning(false);
      setError('Network error spinning wheel.');
    }
  };

  const numberRows = [
    Array.from({length: 12}, (_, i) => (i + 1) * 3),
    Array.from({length: 12}, (_, i) => i * 3 + 2),
    Array.from({length: 12}, (_, i) => i * 3 + 1),
  ];

  const outsideSpots: Array<{label: string; type: RouletteBetType; tone?: string}> = [
    {label: '1st 12 (2:1)', type: 'dozen1'},
    {label: '2nd 12 (2:1)', type: 'dozen2'},
    {label: '3rd 12 (2:1)', type: 'dozen3'},
    {label: '1–18', type: 'low'},
    {label: 'Even', type: 'even'},
    {label: 'Red', type: 'red', tone: 'bg-[#8E1B1B] hover:bg-[#A62121]'},
    {label: 'Black', type: 'black', tone: 'bg-[#171B1A] hover:bg-[#232927]'},
    {label: 'Odd', type: 'odd'},
    {label: '19–36', type: 'high'},
  ];

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#101613] px-6 py-4">
        <div>
          <p className="text-xs text-[#9CA3AF]">
            {table.room} · Limits {table.minBet}–{table.maxBet} Chips
          </p>
          <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">{table.name}</h3>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[11px] text-[#9CA3AF]">Your Stack</p>
            <p className="text-base font-semibold text-[#D4A843]">
              {player ? (
                <AnimatedNumber value={player.chips} suffix=" Chips" />
              ) : (
                <span className="font-mono-tabular">Guest (Sign Up to Bet)</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:bg-white/5 transition-colors cursor-pointer"
          >
            Leave Table View
          </button>
        </div>
      </div>

      <div className="felt-surface p-6">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          {/* 3D Tilted Roulette Bowl + Counter-rotating Ball */}
          <div className="lg:col-span-4 flex flex-col items-center text-center">
            <div
              className="relative flex h-52 w-52 items-center justify-center"
              style={{perspective: '720px'}}
            >
              {/* Soft tabletop shadow beneath the 3D bowl */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 h-10 w-44 rounded-full bg-black/55 blur-md"
              />

              <motion.div
                animate={{
                  rotateX: spinning ? 28 : 22,
                  scale: spinning ? 1.03 : 1,
                }}
                transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
                style={{transformStyle: 'preserve-3d'}}
                className="relative flex h-48 w-48 items-center justify-center"
              >
                {/* Mahogany bowl outer base depth ring */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 rounded-full border-4 border-[#271713] bg-[#1E110E] shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
                  style={{transform: 'translateZ(-10px)'}}
                />

                <motion.svg
                  viewBox="0 0 180 180"
                  className="h-48 w-48 drop-shadow-2xl"
                  style={{transform: 'translateZ(2px)'}}
                  animate={{rotate: wheelAngle}}
                  transition={{duration: 1.0, ease: [0.12, 0.85, 0.22, 1]}}
                  aria-hidden="true"
                >
                  <circle cx="90" cy="90" r="86" fill="#3E2723" stroke="#D4A843" strokeWidth="3" />
                  <circle cx="90" cy="90" r="72" fill="#111614" stroke="#D4A843" strokeWidth="1.5" />
                  {WHEEL_POCKETS.map((num, idx) => {
                    const angle = ((idx * 360) / WHEEL_POCKETS.length) * (Math.PI / 180);
                    const x1 = 90 + Math.cos(angle) * 44;
                    const y1 = 90 + Math.sin(angle) * 44;
                    const x2 = 90 + Math.cos(angle) * 70;
                    const y2 = 90 + Math.sin(angle) * 70;
                    const dotX = 90 + Math.cos(angle + 0.08) * 57;
                    const dotY = 90 + Math.sin(angle + 0.08) * 57;
                    const pocketColor =
                      num === 0 ? '#059669' : RED_NUMBERS.has(num) ? '#B91C1C' : '#1F2937';
                    return (
                      <g key={num}>
                        <circle cx={dotX} cy={dotY} r="4.2" fill={pocketColor} />
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="rgba(212,168,67,0.4)"
                          strokeWidth="1"
                        />
                      </g>
                    );
                  })}
                  <circle cx="90" cy="90" r="42" fill="#0F3828" stroke="#D4A843" strokeWidth="1.8" />
                  <line x1="90" y1="62" x2="90" y2="118" stroke="#D4A843" strokeWidth="2" />
                  <line x1="62" y1="90" x2="118" y2="90" stroke="#D4A843" strokeWidth="2" />
                  <circle cx="90" cy="90" r="12" fill="#D4A843" />
                </motion.svg>

                {/* Elevated center brass turret cap in 3D */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute h-7 w-7 rounded-full border border-[#F3D17A] bg-gradient-to-br from-[#F3D17A] via-[#D4A843] to-[#8C681F] shadow-lg"
                  style={{transform: 'translateZ(14px)'}}
                />

                {/* Counter-rotating ivory ball orbiting above the track */}
                <motion.div
                  className="pointer-events-none absolute inset-0"
                  style={{transform: 'translateZ(12px)'}}
                  animate={{rotate: ballAngle}}
                  transition={{duration: 1.0, ease: [0.12, 0.85, 0.22, 1]}}
                >
                  <div className="mx-auto mt-3.5 h-3.5 w-3.5 rounded-full bg-gradient-to-br from-white via-[#FAF8F5] to-[#C7C3B8] shadow-[0_2px_10px_rgba(255,255,255,0.9)]" />
                </motion.div>

                <AnimatePresence>
                  {result && !spinning && (
                    <motion.div
                      initial={{scale: 0.6, opacity: 0, rotateX: -22, z: 12}}
                      animate={{scale: 1, opacity: 1, rotateX: -22, z: 32}}
                      exit={{scale: 0.85, opacity: 0}}
                      transition={{type: 'spring', stiffness: 300, damping: 20}}
                      className="absolute inset-0 flex items-center justify-center"
                      style={{transformStyle: 'preserve-3d'}}
                    >
                      <div
                        className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#D4A843] shadow-[0_14px_26px_rgba(0,0,0,0.65)] ${
                          result.color === 'red'
                            ? 'bg-[#991B1B]'
                            : result.color === 'green'
                              ? 'bg-[#065F46]'
                              : 'bg-[#111827]'
                        }`}
                      >
                        <span className="font-mono-tabular text-xl font-bold text-white">
                          {result.winningNumber}
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>

            {result && !spinning ? (
              <div className="mt-3">
                <p
                  className={`font-mono-tabular text-sm font-semibold ${
                    result.netDelta > 0
                      ? 'text-[#34D399]'
                      : result.netDelta < 0
                        ? 'text-[#EF4444]'
                        : 'text-[#F59E0B]'
                  }`}
                >
                  Ball landed on {result.winningNumber} {result.color.toUpperCase()} ·{' '}
                  {result.netDelta >= 0
                    ? `+${result.netDelta.toLocaleString()} Chips`
                    : `${result.netDelta.toLocaleString()} Chips`}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#C7C3B8]">
                {spinning ? 'Ivory ball in motion...' : 'Select a chip and tap numbers or outside bets'}
              </p>
            )}

            {history.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                {history.map((h, i) => (
                  <span
                    key={i}
                    className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono-tabular text-[11px] font-semibold text-white ${
                      h.color === 'red'
                        ? 'bg-[#991B1B]'
                        : h.color === 'green'
                          ? 'bg-[#065F46]'
                          : 'bg-[#1F2937]'
                    }`}
                  >
                    {h.num}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Betting Felt */}
          <div className="lg:col-span-8 space-y-3">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => addBet('straight', 0)}
                className="relative flex min-h-[112px] w-12 shrink-0 items-center justify-center rounded border border-white/25 bg-[#065F46] font-mono-tabular text-sm font-bold text-white hover:bg-[#047857] transition-colors cursor-pointer"
              >
                0
                {getBetAmount('straight', 0) > 0 && (
                  <span className="absolute bottom-1 right-1 rounded-full bg-[#D4A843] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[#0B0F0E] shadow">
                    {getBetAmount('straight', 0)}
                  </span>
                )}
              </button>

              <div className="grid flex-1 grid-cols-12 gap-1 min-w-[440px]">
                {numberRows.flat().map((num) => {
                  const isRed = RED_NUMBERS.has(num);
                  const placed = getBetAmount('straight', num);
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => addBet('straight', num)}
                      className={`relative flex h-9 items-center justify-center rounded border border-white/20 font-mono-tabular text-xs font-semibold text-white transition-all active:scale-95 cursor-pointer ${
                        isRed
                          ? 'bg-[#8E1B1B] hover:bg-[#A62121]'
                          : 'bg-[#141917] hover:bg-[#222A27]'
                      }`}
                    >
                      {num}
                      {placed > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#D4A843] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[#0B0F0E] shadow">
                          {placed}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dozens */}
            <div className="grid grid-cols-3 gap-1.5">
              {outsideSpots.slice(0, 3).map((spot) => {
                const placed = getBetAmount(spot.type);
                return (
                  <button
                    key={spot.type}
                    type="button"
                    onClick={() => addBet(spot.type)}
                    className="relative min-h-[40px] rounded border border-white/25 bg-[#0D2E21] px-2 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#144230] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    {spot.label}
                    {placed > 0 && (
                      <span className="ml-1.5 rounded-full bg-[#D4A843] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[#0B0F0E]">
                        {placed}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Even Money */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {outsideSpots.slice(3).map((spot) => {
                const placed = getBetAmount(spot.type);
                return (
                  <button
                    key={spot.type}
                    type="button"
                    onClick={() => addBet(spot.type)}
                    className={`relative min-h-[40px] rounded border border-white/25 px-2 py-2 text-xs font-semibold text-[#F4F1EA] active:scale-[0.98] transition-all cursor-pointer ${
                      spot.tone ?? 'bg-[#0D2E21] hover:bg-[#144230]'
                    }`}
                  >
                    {spot.label}
                    {placed > 0 && (
                      <span className="ml-1 rounded-full bg-[#D4A843] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[#0B0F0E]">
                        {placed}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Chip & Spin Action Bar */}
      <div className="flex flex-col gap-4 border-t border-white/10 bg-[#101613] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-[#9CA3AF]">Chip:</span>
          {[10, 25, 50, 100].map((val) => (
            <CasinoChip
              key={val}
              value={val}
              size="sm"
              selected={chipSize === val}
              onClick={() => {
                playChipClick();
                setChipSize(val);
              }}
            />
          ))}
          <span className="ml-1 font-mono-tabular text-xs text-[#C7C3B8]">
            Staked: {totalWagered.toLocaleString()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lastBets.length > 0 && bets.length === 0 && (
            <button
              type="button"
              onClick={() => {
                playChipClick();
                setBets(lastBets);
              }}
              className="min-h-[42px] rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:bg-white/5 cursor-pointer"
            >
              Repeat Last
            </button>
          )}
          <button
            type="button"
            disabled={bets.length === 0 || spinning}
            onClick={() => setBets([])}
            className="min-h-[42px] rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#C7C3B8] hover:bg-white/5 disabled:opacity-40 cursor-pointer"
          >
            Clear
          </button>
          <motion.button
            whileHover={{y: -1}}
            whileTap={{scale: 0.97}}
            type="button"
            disabled={spinning || bets.length === 0}
            onClick={handleSpin}
            className="min-h-[44px] rounded-md bg-[#D4A843] px-6 py-2.5 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
          >
            {spinning ? 'Spinning Wheel...' : `Spin Wheel (${totalWagered} Chips)`}
          </motion.button>
        </div>
      </div>
      {error && (
        <p role="alert" className="bg-[#101613] pb-4 text-center text-xs text-[#EF4444]">
          {error}
        </p>
      )}
    </div>
  );
}
