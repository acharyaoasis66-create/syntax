import {AnimatePresence, motion} from 'motion/react';
import {useMemo, useState} from 'react';
import type {ActivityItem, GameTable, PlayerProfile} from '../types/casino';
import {AnimatedNumber} from './AnimatedNumber';

interface LeaderboardSectionProps {
  leaderboard: PlayerProfile[];
  tables: GameTable[];
  recentActivity: ActivityItem[];
  currentPlayerId: string | null;
}

export function LeaderboardSection({
  leaderboard,
  tables,
  recentActivity,
  currentPlayerId,
}: LeaderboardSectionProps) {
  const [houseFilter, setHouseFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const houses = useMemo(() => {
    const set = new Set(leaderboard.map((p) => p.house));
    return ['All', ...Array.from(set).sort()];
  }, [leaderboard]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leaderboard.filter((p) => {
      if (houseFilter !== 'All' && p.house !== houseFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        p.house.toLowerCase().includes(q)
      );
    });
  }, [leaderboard, houseFilter, searchQuery]);

  const tableNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tables) map.set(t.id, t.name);
    return map;
  }, [tables]);

  const currentPlayerRank = useMemo(() => {
    if (!currentPlayerId) return null;
    const idx = leaderboard.findIndex((p) => p.id === currentPlayerId);
    return idx >= 0 ? idx + 1 : null;
  }, [leaderboard, currentPlayerId]);

  const currentPlayer = useMemo(
    () => leaderboard.find((p) => p.id === currentPlayerId) ?? null,
    [leaderboard, currentPlayerId]
  );

  return (
    <section
      id="leaderboard"
      className="takeover-target-leaderboard mx-auto max-w-7xl px-6 py-16 lg:px-10"
      aria-labelledby="leaderboard-heading"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#D4A843]">
            Live Standings · Updated Every Hand
          </p>
          <h2
            id="leaderboard-heading"
            className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F4F1EA]"
          >
            Top Chip Holders
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {currentPlayer && currentPlayerRank && (
            <p className="font-mono-tabular text-xs text-[#D4A843]">
              Your Rank: #{currentPlayerRank} · {currentPlayer.chips.toLocaleString()} Chips
            </p>
          )}
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search player or @handle"
            aria-label="Search leaderboard"
            className="min-h-[40px] rounded-md border border-white/15 bg-[#131A17] px-3.5 py-2 text-xs text-[#F4F1EA] placeholder:text-[#6B7280] focus:border-[#D4A843] focus:outline-none"
          />
        </div>
      </div>

      {/* Filter tabs */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5">
        {houses.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setHouseFilter(h)}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              houseFilter === h
                ? 'bg-[#D4A843] text-[#0B0F0E]'
                : 'border border-white/10 bg-[#131A17] text-[#C7C3B8] hover:border-white/25 hover:text-[#F4F1EA]'
            }`}
          >
            {h}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Main Leaderboard Table */}
        <div className="lg:col-span-8 overflow-hidden rounded-xl border border-white/10 bg-[#131A17]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#9CA3AF]">
                  <th className="py-3.5 pl-5 pr-3 font-medium">Rank</th>
                  <th className="py-3.5 px-3 font-medium">Player</th>
                  <th className="py-3.5 px-3 font-medium">Affiliation</th>
                  <th className="py-3.5 px-3 font-medium">Table</th>
                  <th className="py-3.5 px-3 text-right font-medium">Hands</th>
                  <th className="py-3.5 px-3 text-right font-medium">Net P/L</th>
                  <th className="py-3.5 pl-3 pr-5 text-right font-medium">Chips</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-[#9CA3AF]">
                      No registered players match that filter yet.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const globalRank = leaderboard.findIndex((item) => item.id === p.id) + 1;
                    const net = p.chips - p.startingChips;
                    const isSelf = p.id === currentPlayerId;
                    const seatedTableName = p.currentTableId
                      ? tableNameMap.get(p.currentTableId) ?? 'Floor'
                      : 'Roaming';
                    const rankColor =
                      globalRank === 1
                        ? 'text-[#E5B952]'
                        : globalRank === 2
                          ? 'text-[#D6D3CB]'
                          : globalRank === 3
                            ? 'text-[#C28E5C]'
                            : 'text-[#9CA3AF]';

                    return (
                      <motion.tr
                        key={p.id}
                        layout
                        transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
                        className={
                          isSelf
                            ? 'bg-[#D4A843]/12'
                            : 'hover:bg-white/[0.03] transition-colors'
                        }
                      >
                        <td
                          className={`py-3.5 pl-5 pr-3 font-mono-tabular text-xs font-semibold ${rankColor}`}
                        >
                          #{globalRank}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-medium text-[#F4F1EA]">
                            {p.name}
                            {isSelf && (
                              <span className="ml-2 text-xs font-semibold text-[#D4A843]">
                                (You)
                              </span>
                            )}
                          </div>
                          <div className="font-mono-tabular text-xs text-[#9CA3AF]">
                            @{p.handle}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-[#C7C3B8]">{p.house}</td>
                        <td className="py-3.5 px-3 text-xs text-[#9CA3AF] max-w-[160px] truncate">
                          {seatedTableName}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-tabular text-xs text-[#C7C3B8]">
                          {p.handsPlayed}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono-tabular text-xs font-medium ${
                            net >= 0 ? 'text-[#34D399]' : 'text-[#EF4444]'
                          }`}
                        >
                          {net >= 0 ? `+${net.toLocaleString()}` : net.toLocaleString()}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right text-sm font-semibold text-[#F4F1EA]">
                          <AnimatedNumber value={p.chips} />
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Floor Activity Feed */}
        <aside className="lg:col-span-4 rounded-xl border border-white/10 bg-[#131A17] p-6">
          <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
            Recent Table Activity
          </h3>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Latest settled hands, spins, and chip claims across the floor.
          </p>

          <ul className="mt-4 divide-y divide-white/8">
            <AnimatePresence initial={false}>
              {recentActivity.slice(0, 7).map((item) => (
                <motion.li
                  key={item.id}
                  initial={{opacity: 0, y: -6}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0}}
                  transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                  className="py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs font-medium text-[#F4F1EA] truncate">
                      {item.playerName}{' '}
                      <span className="font-mono-tabular text-[#9CA3AF]">@{item.handle}</span>
                    </span>
                    <span
                      className={`font-mono-tabular text-xs font-semibold shrink-0 ${
                        item.chipDelta >= 0 ? 'text-[#34D399]' : 'text-[#EF4444]'
                      }`}
                    >
                      {item.chipDelta >= 0
                        ? `+${item.chipDelta.toLocaleString()}`
                        : item.chipDelta.toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#9CA3AF]">
                    {item.tableName} · {item.outcomeText}
                  </p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </aside>
      </div>
    </section>
  );
}
