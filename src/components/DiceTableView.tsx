import {AnimatePresence, motion} from 'motion/react';
import {useState} from 'react';
import type {DiceBetType, DiceRoundResult, GameTable, PlayerProfile} from '../types/casino';
import {playChipClick, playLossTone, playWinChime} from '../utils/sound';
import {AnimatedNumber} from './AnimatedNumber';
import {CasinoChip} from './CasinoChip';

interface DiceTableViewProps {
  table: GameTable;
  player: PlayerProfile | null;
  onPlayerUpdated: (player: PlayerProfile) => void;
  onRequireAuth: () => void;
  onClose: () => void;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 26],
    [72, 26],
    [28, 50],
    [72, 50],
    [28, 74],
    [72, 74],
  ],
};

const FACE_TARGET_ROTATION: Record<number, {x: number; y: number}> = {
  1: {x: -10, y: 12},
  2: {x: -10, y: -78},
  3: {x: -100, y: 12},
  4: {x: 80, y: 12},
  5: {x: -10, y: 102},
  6: {x: -10, y: 192},
};

function DieFaceSvg({value}: {value: number}) {
  const pips = PIP_POSITIONS[value] || PIP_POSITIONS[1];
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="14"
        fill="rgba(153, 27, 27, 0.94)"
        stroke="#FCA5A5"
        strokeWidth="3"
      />
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="9" fill="#FAF8F5" />
      ))}
    </svg>
  );
}

function Cube3DDie({
  value,
  rollCount,
  index,
}: {
  value: number;
  rollCount: number;
  index: number;
}) {
  const target = FACE_TARGET_ROTATION[value] ?? FACE_TARGET_ROTATION[1];
  const spinX = rollCount * (index === 0 ? 360 : 720) + target.x;
  const spinY = rollCount * (index === 0 ? 720 : 360) + target.y;

  const halfSize = 38; // 76px cube

  const faces: Array<{face: number; transform: string}> = [
    {face: 1, transform: `rotateY(0deg) translateZ(${halfSize}px)`},
    {face: 2, transform: `rotateY(90deg) translateZ(${halfSize}px)`},
    {face: 3, transform: `rotateX(90deg) translateZ(${halfSize}px)`},
    {face: 4, transform: `rotateX(-90deg) translateZ(${halfSize}px)`},
    {face: 5, transform: `rotateY(-90deg) translateZ(${halfSize}px)`},
    {face: 6, transform: `rotateY(180deg) translateZ(${halfSize}px)`},
  ];

  return (
    <div
      style={{perspective: '520px'}}
      className="flex h-[92px] w-[92px] items-center justify-center"
      aria-label={`3D die showing ${value}`}
    >
      <motion.div
        animate={{
          rotateX: spinX,
          rotateY: spinY,
          y: [0, -14, 0],
        }}
        transition={{
          duration: 0.65,
          ease: [0.16, 1, 0.3, 1],
        }}
        style={{transformStyle: 'preserve-3d'}}
        className="relative h-[76px] w-[76px]"
      >
        {faces.map((f) => (
          <div
            key={f.face}
            style={{transform: f.transform}}
            className="absolute inset-0 rounded-xl shadow-[inset_0_0_14px_rgba(0,0,0,0.45)]"
          >
            <DieFaceSvg value={f.face} />
          </div>
        ))}
      </motion.div>
    </div>
  );
}

export function DiceTableView({
  table,
  player,
  onPlayerUpdated,
  onRequireAuth,
  onClose,
}: DiceTableViewProps) {
  const [betType, setBetType] = useState<DiceBetType>('over7');
  const [amount, setAmount] = useState<number>(25);
  const [rolling, setRolling] = useState(false);
  const [rollCount, setRollCount] = useState(0);
  const [result, setResult] = useState<DiceRoundResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRoll = async () => {
    if (!player) {
      onRequireAuth();
      return;
    }
    setError(null);
    setRolling(true);
    playChipClick();

    try {
      const res = await fetch('/api/games/dice/roll', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          playerId: player.id,
          tableId: table.id,
          betType,
          amount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRolling(false);
        setError(data.error || 'Could not roll dice.');
        return;
      }

      setResult(data.result);
      setRollCount((c) => c + 1);
      setTimeout(() => {
        setRolling(false);
        onPlayerUpdated(data.player);
        if (data.result.won) playWinChime();
        else playLossTone();
      }, 620);
    } catch {
      setRolling(false);
      setError('Network error rolling dice.');
    }
  };

  const options: Array<{id: DiceBetType; title: string; detail: string; payout: string}> = [
    {id: 'under7', title: 'Under 7', detail: 'Totals 2–6', payout: 'Pays 1:1'},
    {id: 'exact7', title: 'Exact 7', detail: 'Total equals 7', payout: 'Pays 4:1'},
    {id: 'over7', title: 'Over 7', detail: 'Totals 8–12', payout: 'Pays 1:1'},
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

      <div className="felt-surface p-6 md:p-10">
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-center gap-8 py-2">
            <Cube3DDie value={result?.die1 ?? 3} rollCount={rollCount} index={0} />
            <Cube3DDie value={result?.die2 ?? 4} rollCount={rollCount} index={1} />
          </div>

          <div className="mt-6 flex min-h-[36px] items-center justify-center text-center">
            <AnimatePresence mode="wait">
              {rolling ? (
                <motion.p
                  key="rolling"
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  exit={{opacity: 0}}
                  className="font-mono-tabular text-sm text-[#D4A843]"
                >
                  Tumbling 3D dice onto the felt...
                </motion.p>
              ) : result ? (
                <motion.p
                  key={`res-${rollCount}`}
                  initial={{opacity: 0, y: 6, scale: 0.94}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                  className={`rounded-md border px-4 py-1.5 font-mono-tabular text-sm font-semibold ${
                    result.won
                      ? 'border-[#34D399]/35 bg-[#0B0F0E]/75 text-[#34D399]'
                      : 'border-[#EF4444]/35 bg-[#0B0F0E]/75 text-[#EF4444]'
                  }`}
                >
                  Rolled {result.sum} ({result.die1} + {result.die2}) ·{' '}
                  {result.won
                    ? `Won +${result.netDelta.toLocaleString()} Chips`
                    : `Lost ${Math.abs(result.netDelta).toLocaleString()} Chips`}
                </motion.p>
              ) : (
                <p key="idle" className="text-xs text-[#C7C3B8]">
                  Pick your call on the sum of two 3D crimson dice.
                </p>
              )}
            </AnimatePresence>
          </div>

          {/* 3 Betting Call Zones */}
          <div className="mt-7 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
            {options.map((opt) => {
              const active = betType === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  whileHover={{y: -2}}
                  whileTap={{scale: 0.98}}
                  transition={{duration: 0.15}}
                  onClick={() => {
                    playChipClick();
                    setBetType(opt.id);
                  }}
                  className={`flex flex-col items-center rounded-lg border px-4 py-4 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#D4A843] bg-[#D4A843]/16 text-[#F4F1EA] shadow-[0_0_24px_rgba(212,168,67,0.14)]'
                      : 'border-white/20 bg-[#0B0F0E]/45 text-[#C7C3B8] hover:border-white/40'
                  }`}
                >
                  <span className="font-display text-lg font-semibold text-[#F4F1EA]">
                    {opt.title}
                  </span>
                  <span className="mt-1 text-xs text-[#C7C3B8]">{opt.detail}</span>
                  <span className="mt-2 font-mono-tabular text-xs font-semibold text-[#D4A843]">
                    {opt.payout}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-white/10 bg-[#101613] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-[#9CA3AF]">Chip Wager:</span>
          {[10, 25, 50, 100, 200].map((val) => (
            <CasinoChip
              key={val}
              value={val}
              size="sm"
              selected={amount === val}
              onClick={() => {
                playChipClick();
                setAmount(val);
              }}
            />
          ))}
        </div>

        <motion.button
          whileHover={{y: -1}}
          whileTap={{scale: 0.97}}
          type="button"
          disabled={rolling || Boolean(player && player.chips < table.minBet)}
          onClick={handleRoll}
          className="min-h-[44px] rounded-md bg-[#D4A843] px-6 py-2.5 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
        >
          {player ? `Roll 3D Dice (${amount} Chips)` : 'Sign Up & Roll Dice'}
        </motion.button>
      </div>
      {error && (
        <p role="alert" className="bg-[#101613] pb-4 text-center text-xs text-[#EF4444]">
          {error}
        </p>
      )}
    </div>
  );
}
