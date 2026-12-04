import {AnimatePresence, motion} from 'motion/react';
import {useState} from 'react';
import type {BlackjackRoundState, GameTable, PlayerProfile, PlayingCard} from '../types/casino';
import {playCardDeal, playChipClick, playLossTone, playWinChime} from '../utils/sound';
import {AnimatedNumber} from './AnimatedNumber';
import {CasinoChip} from './CasinoChip';

interface BlackjackTableViewProps {
  table: GameTable;
  player: PlayerProfile | null;
  onPlayerUpdated: (player: PlayerProfile) => void;
  onRequireAuth: () => void;
  onClose: () => void;
}

function CardTile({card, index}: {card: PlayingCard; index: number}) {
  const isRed = card.suit === '♥' || card.suit === '♦';
  const colorClass = isRed ? 'text-[#C81E1E]' : 'text-[#141414]';
  const targetRotateY = card.hidden ? 180 : 0;

  return (
    <div style={{perspective: '750px'}} className="h-30 w-21">
      <motion.div
        initial={{opacity: 0, y: -26, rotateZ: -8, rotateY: 180, scale: 0.88}}
        animate={{opacity: 1, y: 0, rotateZ: 0, rotateY: targetRotateY, scale: 1}}
        whileHover={{y: -4, rotateX: 6}}
        transition={{
          duration: 0.42,
          delay: index * 0.06,
          ease: [0.16, 1, 0.3, 1],
        }}
        style={{transformStyle: 'preserve-3d'}}
        className="relative h-full w-full"
      >
        {/* Front Face (Ivory Cardstock) */}
        <div
          style={{backfaceVisibility: 'hidden'}}
          className="absolute inset-0 flex flex-col justify-between rounded-lg border border-black/15 bg-[#FAF8F5] p-2.5 shadow-xl"
        >
          <div className={`text-left leading-none font-bold ${colorClass}`}>
            <div className="font-mono-tabular text-sm">{card.rank}</div>
            <div className="text-xs">{card.suit}</div>
          </div>
          <div className={`text-center text-3xl leading-none ${colorClass}`}>{card.suit}</div>
          <div className={`rotate-180 text-left leading-none font-bold ${colorClass}`}>
            <div className="font-mono-tabular text-sm">{card.rank}</div>
            <div className="text-xs">{card.suit}</div>
          </div>
        </div>

        {/* Back Face (Gold Filigree Card Back) */}
        <div
          aria-label={card.hidden ? 'Face-down dealer card' : undefined}
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className="absolute inset-0 flex flex-col items-center justify-center rounded-lg border-2 border-[#D4A843]/80 bg-[#1B2622] shadow-xl"
        >
          <div className="h-24 w-15 rounded border border-[#D4A843]/45 bg-[repeating-linear-gradient(45deg,rgba(212,168,67,0.16)_0,rgba(212,168,67,0.16)_4px,transparent_4px,transparent_8px)] flex items-center justify-center">
            <span className="font-display text-xs font-semibold text-[#D4A843]">UR</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function BlackjackTableView({
  table,
  player,
  onPlayerUpdated,
  onRequireAuth,
  onClose,
}: BlackjackTableViewProps) {
  const [bet, setBet] = useState<number>(table.minBet);
  const [round, setRound] = useState<BlackjackRoundState | null>(null);
  const [handSerial, setHandSerial] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chipIncrements = table.minBet >= 100 ? [100, 250, 500] : [25, 50, 100, 250];

  const handleDeal = async () => {
    if (!player) {
      onRequireAuth();
      return;
    }
    setError(null);
    setBusy(true);
    playCardDeal();
    try {
      const res = await fetch('/api/games/blackjack/deal', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({playerId: player.id, tableId: table.id, bet}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not deal hand.');
        return;
      }
      setHandSerial((s) => s + 1);
      setRound(data.round);
      onPlayerUpdated(data.player);
      if (data.round.status === 'player_blackjack') playWinChime();
      else if (data.round.status === 'dealer_win') playLossTone();
    } catch {
      setError('Network error dealing hand.');
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (action: 'hit' | 'stand' | 'double') => {
    if (!player || !round) return;
    setError(null);
    setBusy(true);
    playCardDeal();
    try {
      const res = await fetch('/api/games/blackjack/action', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({playerId: player.id, action}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Action failed.');
        return;
      }
      setRound(data.round);
      onPlayerUpdated(data.player);
      if (data.round.status === 'player_win' || data.round.status === 'player_blackjack') {
        playWinChime();
      } else if (data.round.status === 'dealer_win' || data.round.status === 'bust') {
        playLossTone();
      }
    } catch {
      setError('Network error executing move.');
    } finally {
      setBusy(false);
    }
  };

  const isPlaying = round?.status === 'playing';

  const resultSummary = (() => {
    if (!round || round.status === 'playing') return null;
    switch (round.status) {
      case 'player_blackjack':
        return {
          title: `Blackjack — Won +${round.netDelta.toLocaleString()} Chips`,
          tone: 'text-[#34D399] border-[#34D399]/40 bg-[#0B0F0E]/85',
        };
      case 'player_win':
        return {
          title: `You Win — Won +${round.netDelta.toLocaleString()} Chips`,
          tone: 'text-[#34D399] border-[#34D399]/40 bg-[#0B0F0E]/85',
        };
      case 'push':
        return {
          title: 'Push — Wager Returned (0 Chips)',
          tone: 'text-[#F59E0B] border-[#F59E0B]/40 bg-[#0B0F0E]/85',
        };
      case 'bust':
        return {
          title: `Bust over 21 — Lost ${Math.abs(round.netDelta).toLocaleString()} Chips`,
          tone: 'text-[#EF4444] border-[#EF4444]/40 bg-[#0B0F0E]/85',
        };
      case 'dealer_win':
        return {
          title: `Dealer Wins — Lost ${Math.abs(round.netDelta).toLocaleString()} Chips`,
          tone: 'text-[#EF4444] border-[#EF4444]/40 bg-[#0B0F0E]/85',
        };
    }
  })();

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#101613] px-6 py-4">
        <div>
          <p className="text-xs text-[#9CA3AF]">
            {table.room} · Limits {table.minBet}–{table.maxBet} Chips
          </p>
          <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
            {table.name}
          </h3>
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

      {/* Felt Playing Arena */}
      <div className="felt-surface relative p-6 md:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto mb-2 max-w-md border-b border-[#D4A843]/20 pb-1 text-center font-display text-[11px] tracking-widest text-[#D4A843]/70 uppercase"
        >
          Blackjack Pays 3 to 2 · Dealer Stands on All 17s
        </div>

        {/* Dealer Zone */}
        <div className="mt-4 flex flex-col items-center">
          <div className="flex items-center gap-2 text-xs font-medium text-[#D6D3CB]">
            <span>{table.dealerName}</span>
            {round && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[#F4F1EA]">
                  {round.dealerTotal !== null ? `Total: ${round.dealerTotal}` : 'Hole Card Hidden'}
                </span>
              </>
            )}
          </div>
          <div className="mt-3 flex min-h-[124px] flex-wrap items-center justify-center gap-3">
            {round ? (
              round.dealerHand.map((card, i) => (
                <CardTile key={`dealer-${handSerial}-${i}`} card={card} index={i} />
              ))
            ) : (
              <div className="flex h-30 items-center justify-center rounded-lg border border-dashed border-white/20 px-8 text-xs text-[#C7C3B8]">
                Cards flip in 3D when dealt and settled
              </div>
            )}
          </div>
        </div>

        {/* Center Result Banner */}
        <div className="my-6 flex min-h-[46px] items-center justify-center">
          <AnimatePresence mode="wait">
            {resultSummary ? (
              <motion.div
                key={`${handSerial}-${round?.status}`}
                initial={{opacity: 0, scale: 0.9, y: 6}}
                animate={{opacity: 1, scale: 1, y: 0}}
                exit={{opacity: 0, scale: 0.95}}
                transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                className={`rounded-md border px-5 py-2 font-mono-tabular text-xs font-semibold shadow-lg ${resultSummary.tone}`}
              >
                {resultSummary.title}
              </motion.div>
            ) : round ? (
              <motion.div
                key="active-wager"
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                className="font-mono-tabular text-xs font-medium text-[#D4A843]"
              >
                Active Wager: {round.bet.toLocaleString()} Chips
              </motion.div>
            ) : (
              <motion.div key="idle" className="text-xs text-[#B8B4AA]">
                Pick a 3D clay chip below to set your wager and deal.
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Player Zone */}
        <div className="flex flex-col items-center">
          <div className="flex min-h-[124px] flex-wrap items-center justify-center gap-3">
            {round ? (
              round.playerHand.map((card, i) => (
                <CardTile key={`player-${handSerial}-${i}`} card={card} index={i} />
              ))
            ) : (
              <div className="flex h-30 items-center justify-center rounded-lg border border-dashed border-white/20 px-8 text-xs text-[#C7C3B8]">
                Your hand appears here
              </div>
            )}
          </div>
          {round && (
            <p className="mt-3 font-mono-tabular text-sm font-semibold text-[#F4F1EA]">
              Your Hand: {round.playerTotal}
            </p>
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="border-t border-white/10 bg-[#101613] px-6 py-5">
        {!player ? (
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-sm text-[#C7C3B8]">
              Claim your free 2,500-chip student pass to deal a hand at {table.name}.
            </p>
            <button
              type="button"
              onClick={onRequireAuth}
              className="min-h-[42px] rounded-md bg-[#D4A843] px-5 py-2 text-xs font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] cursor-pointer whitespace-nowrap shrink-0"
            >
              Sign Up & Claim 2,500 Chips
            </button>
          </div>
        ) : isPlaying ? (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <motion.button
              whileHover={{y: -1}}
              whileTap={{scale: 0.97}}
              type="button"
              disabled={busy}
              onClick={() => handleAction('hit')}
              className="min-h-[44px] rounded-md bg-[#D4A843] px-6 py-2.5 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] disabled:opacity-50 cursor-pointer"
            >
              Hit
            </motion.button>
            <motion.button
              whileHover={{y: -1}}
              whileTap={{scale: 0.97}}
              type="button"
              disabled={busy}
              onClick={() => handleAction('stand')}
              className="min-h-[44px] rounded-md border border-white/20 bg-[#18211D] px-6 py-2.5 text-sm font-semibold text-[#F4F1EA] hover:bg-white/10 disabled:opacity-50 cursor-pointer"
            >
              Stand
            </motion.button>
            {round.canDouble && (
              <motion.button
                whileHover={{y: -1}}
                whileTap={{scale: 0.97}}
                type="button"
                disabled={busy}
                onClick={() => handleAction('double')}
                className="min-h-[44px] rounded-md border border-[#D4A843]/40 bg-[#D4A843]/10 px-5 py-2.5 text-sm font-semibold text-[#D4A843] hover:bg-[#D4A843]/20 disabled:opacity-50 cursor-pointer"
              >
                Double Down (+{round.bet})
              </motion.button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[#9CA3AF]">Chip Wager:</span>
              {chipIncrements.map((val) => (
                <CasinoChip
                  key={val}
                  value={val}
                  selected={bet === val}
                  onClick={() => {
                    playChipClick();
                    setBet(Math.min(table.maxBet, Math.max(table.minBet, val)));
                  }}
                />
              ))}
              <input
                type="number"
                min={table.minBet}
                max={Math.min(table.maxBet, Math.max(table.minBet, player.chips))}
                step={5}
                value={bet}
                onChange={(e) => setBet(Math.max(table.minBet, Number(e.target.value) || table.minBet))}
                aria-label="Custom chip wager"
                className="min-h-[40px] w-22 rounded-md border border-white/15 bg-[#0B0F0E] px-3 py-1.5 font-mono-tabular text-xs text-[#F4F1EA] focus:border-[#D4A843] focus:outline-none"
              />
            </div>

            <motion.button
              whileHover={{y: -1}}
              whileTap={{scale: 0.97}}
              type="button"
              disabled={busy || player.chips < table.minBet}
              onClick={handleDeal}
              className="min-h-[44px] rounded-md bg-[#D4A843] px-6 py-2.5 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
            >
              {player.chips < table.minBet
                ? 'Insufficient Chips'
                : round
                  ? `Deal Again (${bet} Chips)`
                  : `Deal Hand (${bet} Chips)`}
            </motion.button>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 text-center text-xs text-[#EF4444]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
