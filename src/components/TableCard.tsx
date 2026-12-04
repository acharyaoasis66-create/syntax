import {AnimatePresence, motion} from 'motion/react';
import {useState} from 'react';
import type {GameTable, PlayerProfile} from '../types/casino';
import {Tilt3DCard} from './Tilt3DCard';

interface TableCardProps {
  table: GameTable;
  player: PlayerProfile | null;
  onPlayTable: (table: GameTable) => void;
  onToggleSeat: (table: GameTable, action: 'join' | 'leave') => void;
  seatBusyId: string | null;
}

export function TableCard({
  table,
  player,
  onPlayTable,
  onToggleSeat,
  seatBusyId,
}: TableCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const occupied = table.seatedPlayers.length;
  const openSeats = Math.max(0, table.maxSeats - occupied);
  const occupancyRatio = Math.min(1, occupied / Math.max(1, table.maxSeats));
  const isPlayerSeatedHere = Boolean(
    player && table.seatedPlayers.some((sp) => sp.id === player.id)
  );
  const isFull = table.status === 'Full' && !isPlayerSeatedHere;
  const insufficientStack = Boolean(player && player.chips < table.minStackRequired);

  const statusTextColor =
    table.status === 'Full'
      ? 'text-[#EF4444]'
      : table.status === 'Filling Fast'
        ? 'text-[#F59E0B]'
        : 'text-[#34D399]';

  const barColor =
    table.status === 'Full'
      ? 'bg-[#EF4444]'
      : table.status === 'Filling Fast'
        ? 'bg-[#F59E0B]'
        : 'bg-[#D4A843]';

  const gameLabel =
    table.gameType === 'blackjack'
      ? 'Blackjack'
      : table.gameType === 'roulette'
        ? 'Roulette'
        : 'Dice';

  return (
    <Tilt3DCard maxTilt={4} className="rounded-xl">
      <article
        className="group flex h-full flex-col justify-between rounded-xl border border-white/10 bg-[#131A17] overflow-hidden hover:border-[#D4A843]/40 transition-colors"
      >
      <div>
        {/* Visual header with Zero-Broken-Image fallback */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E1814] border-b border-white/10">
          {table.imageUrl && !imgFailed ? (
            <img
              src={table.imageUrl}
              alt={`${table.name} table at Union Royale`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="felt-surface flex h-full w-full flex-col items-center justify-center p-6 text-center">
              <svg
                viewBox="0 0 120 80"
                className="mb-3 h-16 w-24 text-[#D4A843] transition-transform duration-300 group-hover:scale-105"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="16"
                  y="14"
                  width="36"
                  height="52"
                  rx="4"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="#0B0F0E"
                />
                <rect
                  x="44"
                  y="10"
                  width="36"
                  height="52"
                  rx="4"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="#FAF8F5"
                />
                <text
                  x="62"
                  y="42"
                  textAnchor="middle"
                  fill="#141414"
                  fontSize="16"
                  fontWeight="700"
                >
                  A♠
                </text>
              </svg>
              <p className="font-display text-lg text-[#F4F1EA]">{table.room}</p>
              <p className="mt-1 text-xs text-[#B8B4AA]">
                {table.minBet}–{table.maxBet} Chip Limits
              </p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131A17] via-transparent to-black/25" />
        </div>

        <div className="p-6">
          {/* Unboxed metadata line — Zero-Pill compliant */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
            <span>{table.room}</span>
            <span aria-hidden="true">·</span>
            <span>{gameLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {table.minBet}–{table.maxBet} Chips
            </span>
          </div>

          <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F1EA]">
            {table.name}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#C7C3B8]">{table.summary}</p>

          {/* Live Seat Availability */}
          <div className="mt-5 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9CA3AF]">
                Live Availability ({table.dealerName})
              </span>
              <span className={`font-semibold ${statusTextColor}`}>
                {table.status} · {openSeats} {openSeats === 1 ? 'seat' : 'seats'} left
              </span>
            </div>

            {/* Compositor-only scaleX seat occupancy bar */}
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                className={`h-full w-full origin-left ${barColor}`}
                initial={false}
                animate={{scaleX: occupancyRatio}}
                transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5" aria-label={`${occupied} of ${table.maxSeats} seats taken`}>
                {Array.from({length: table.maxSeats}).map((_, idx) => {
                  const taken = idx < occupied;
                  return (
                    <span
                      key={idx}
                      className={`h-2 w-2 rounded-full border transition-colors duration-200 ${
                        taken
                          ? 'border-[#D4A843] bg-[#D4A843]'
                          : 'border-white/25 bg-transparent'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="font-mono-tabular text-xs text-[#D6D3CB]">
                {occupied}/{table.maxSeats} seated
              </span>
            </div>

            {table.seatedPlayers.length > 0 && (
              <p className="mt-2 text-xs text-[#9CA3AF] truncate">
                Seated: {table.seatedPlayers.map((sp) => `@${sp.handle}`).join(', ')}
              </p>
            )}
          </div>

          {/* Toggleable Simple Rules */}
          <div className="mt-4 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => setRulesOpen((v) => !v)}
              className="flex w-full items-center justify-between py-1 text-left text-xs font-medium text-[#D4A843] hover:text-[#E5B952] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4A843]"
            >
              <span>{rulesOpen ? 'Hide Table Rules' : 'View Simple Rules & Payouts'}</span>
              <span className="font-mono-tabular text-sm">{rulesOpen ? '−' : '+'}</span>
            </button>
            <AnimatePresence initial={false}>
              {rulesOpen && (
                <motion.div
                  initial={{opacity: 0, y: -4}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -4}}
                  transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                  className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#C7C3B8]"
                >
                  <ul className="space-y-1.5">
                    {table.rules.map((rule, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-mono-tabular text-[#D4A843]">0{i + 1}.</span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="pt-1 font-mono-tabular text-[11px] text-[#9CA3AF]">
                    {table.payoutNote}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 border-t border-white/10 bg-[#101613] px-6 py-4">
        <motion.button
          whileTap={{scale: 0.98}}
          type="button"
          onClick={() => onPlayTable(table)}
          disabled={isFull || insufficientStack}
          className="min-h-[42px] flex-1 rounded-md bg-[#D4A843] px-4 py-2 text-xs font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] disabled:cursor-not-allowed disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F1EA]"
        >
          {isFull
            ? 'Table Full'
            : insufficientStack
              ? `Min ${table.minStackRequired} Chips`
              : 'Play at Table'}
        </motion.button>

        {player && (
          <motion.button
            whileTap={{scale: 0.98}}
            type="button"
            disabled={seatBusyId === table.id || (!isPlayerSeatedHere && (isFull || insufficientStack))}
            onClick={() => onToggleSeat(table, isPlayerSeatedHere ? 'leave' : 'join')}
            className="min-h-[42px] rounded-md border border-white/15 bg-transparent px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-white/35 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A843]"
          >
            {seatBusyId === table.id
              ? 'Updating...'
              : isPlayerSeatedHere
                ? 'Leave Seat'
                : 'Take Seat'}
          </motion.button>
        )}
      </div>
      </article>
    </Tilt3DCard>
  );
}
