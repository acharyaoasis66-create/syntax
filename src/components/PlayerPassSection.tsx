import {useState} from 'react';
import type {GameTable, PlayerProfile} from '../types/casino';
import {RunawayButton} from './RunawayButton';

const HOUSES = [
  'Engineering',
  'Arts & Sciences',
  'Business',
  'Design',
  'Athletics',
  'Law & Policy',
  'Campus Guest',
];

interface PlayerPassSectionProps {
  player: PlayerProfile | null;
  tables: GameTable[];
  runawayAttempts: number;
  onRunawayAttempt: () => void;
  onSignedIn: (player: PlayerProfile) => void;
  onSignOut: () => void;
  onPlayerUpdated: (player: PlayerProfile) => void;
}

export function PlayerPassSection({
  player,
  tables,
  runawayAttempts,
  onRunawayAttempt,
  onSignedIn,
  onSignOut,
  onPlayerUpdated,
}: PlayerPassSectionProps) {
  const [mode, setMode] = useState<'signup' | 'resume'>('signup');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [house, setHouse] = useState(HOUSES[0]);
  const [resumeHandle, setResumeHandle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/players/signup', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name, handle, house}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not register player pass.');
        return;
      }
      onSignedIn(data.player);
      setName('');
      setHandle('');
    } catch {
      setError('Network error while creating your fest pass.');
    } finally {
      setBusy(false);
    }
  };

  const handleResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/players/resume', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({handle: resumeHandle}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Pass not found.');
        return;
      }
      onSignedIn(data.player);
      setResumeHandle('');
    } catch {
      setError('Network error while locating your fest pass.');
    } finally {
      setBusy(false);
    }
  };

  const handleRebuy = async () => {
    if (!player) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/players/${player.id}/rebuy`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to issue rebuy.');
        return;
      }
      onPlayerUpdated(data.player);
    } catch {
      setError('Network error requesting rebuy.');
    } finally {
      setBusy(false);
    }
  };

  const currentTable = player?.currentTableId
    ? tables.find((t) => t.id === player.currentTableId)
    : null;

  if (player) {
    const netProfit = player.chips - player.startingChips;
    return (
      <section
        id="pass"
        className="mx-auto max-w-7xl px-6 py-14 lg:px-10"
        aria-labelledby="player-pass-heading"
      >
        <div className="rounded-xl border border-white/10 bg-[#131A17] p-6 md:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-medium text-[#D4A843]">
                Active Fest Player Pass · Play Chips Only
              </p>
              <h2
                id="player-pass-heading"
                className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F4F1EA]"
              >
                {player.name}{' '}
                <span className="font-mono-tabular text-lg font-normal text-[#9CA3AF]">
                  @{player.handle}
                </span>
              </h2>
              <p className="mt-2 text-sm text-[#C7C3B8]">
                {player.house}
                <span className="mx-2 text-[#6B7280]" aria-hidden="true">
                  ·
                </span>
                {currentTable
                  ? `Seated at ${currentTable.name}`
                  : 'Walking the floor (no seat claimed)'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 border-t border-white/10 pt-5 lg:border-t-0 lg:pt-0">
              <div>
                <p className="text-xs text-[#9CA3AF]">Chip Balance</p>
                <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#D4A843]">
                  {player.chips.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9CA3AF]">Net P/L</p>
                <p
                  className={`mt-1 font-mono-tabular text-2xl font-semibold ${
                    netProfit >= 0 ? 'text-[#34D399]' : 'text-[#EF4444]'
                  }`}
                >
                  {netProfit >= 0 ? `+${netProfit.toLocaleString()}` : netProfit.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9CA3AF]">Hands Played</p>
                <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#F4F1EA]">
                  {player.handsPlayed}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9CA3AF]">Biggest Win</p>
                <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#F4F1EA]">
                  +{player.biggestWin.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <p className="text-xs text-[#9CA3AF]">
              Starting grant: 2,500 play chips. One-time 500-chip consolation rebuy unlocks if your stack drops under 10.
            </p>
            <div className="flex items-center gap-3">
              {player.chips < 10 && !player.rebuyUsed && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRebuy}
                  className="min-h-[40px] rounded-md bg-[#D4A843] px-4 py-2 text-xs font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Claim 500-Chip Rebuy
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[40px] rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#C7C3B8] hover:border-white/30 hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Switch Player
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-xs text-[#EF4444]">
              {error}
            </p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      id="pass"
      className="mx-auto max-w-7xl px-6 py-14 lg:px-10"
      aria-labelledby="signup-heading"
    >
      <div className="grid gap-10 rounded-xl border border-white/10 bg-[#131A17] p-6 md:p-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <p className="text-xs font-medium text-[#D4A843]">
            Player Registration · No Real Money
          </p>
          <h2
            id="signup-heading"
            className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F4F1EA] text-balance"
          >
            Sign up to claim your 2,500 starting fest chips
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#C7C3B8]">
            Create a campus player pass in seconds to take open seats at Blackjack, European
            Roulette, or Crimson Dice. Every chip is play-only and tracks directly onto the live
            Union Royale leaderboard.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-6 border-t border-white/10 pt-5">
            <div>
              <dt className="text-xs text-[#9CA3AF]">Starting Balance</dt>
              <dd className="mt-1 font-mono-tabular text-xl font-semibold text-[#D4A843]">
                2,500 Chips
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#9CA3AF]">Cash Value</dt>
              <dd className="mt-1 font-mono-tabular text-xl font-semibold text-[#F4F1EA]">
                $0.00 (Play Only)
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7">
          <div className="mb-5 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B0F0E] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`min-h-[36px] rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#D4A843] text-[#0B0F0E]'
                  : 'text-[#B8B4AA] hover:text-[#F4F1EA]'
              }`}
            >
              New Player Sign-Up
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('resume');
                setError(null);
              }}
              className={`min-h-[36px] rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'resume'
                  ? 'bg-[#D4A843] text-[#0B0F0E]'
                  : 'text-[#B8B4AA] hover:text-[#F4F1EA]'
              }`}
            >
              Resume Existing Pass
            </button>
          </div>

          {mode === 'signup' ? (
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="player-name"
                    className="block text-xs font-medium text-[#C7C3B8]"
                  >
                    Display Name
                  </label>
                  <input
                    id="player-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Lee"
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F0E] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:border-[#D4A843] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="player-handle"
                    className="block text-xs font-medium text-[#C7C3B8]"
                  >
                    Campus Handle
                  </label>
                  <input
                    id="player-handle"
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="jordan_cs26"
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F0E] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:border-[#D4A843] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="player-house"
                  className="block text-xs font-medium text-[#C7C3B8]"
                >
                  Department or Campus House
                </label>
                <select
                  id="player-house"
                  value={house}
                  onChange={(e) => setHouse(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F0E] px-3.5 py-2.5 text-sm text-[#F4F1EA] focus:border-[#D4A843] focus:outline-none"
                >
                  {HOUSES.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <p role="alert" className="text-xs text-[#EF4444]">
                  {error}
                </p>
              )}

              <div className="pt-1">
                <RunawayButton
                  type="submit"
                  attempts={runawayAttempts}
                  onAttempt={onRunawayAttempt}
                  disabled={busy}
                  className="min-h-[44px] rounded-md bg-[#D4A843] px-6 py-2.5 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {busy ? 'Issuing Fest Pass...' : 'Create Pass & Claim 2,500 Chips'}
                </RunawayButton>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResume} className="space-y-4">
              <div>
                <label
                  htmlFor="resume-handle"
                  className="block text-xs font-medium text-[#C7C3B8]"
                >
                  Registered Campus Handle
                </label>
                <input
                  id="resume-handle"
                  type="text"
                  required
                  value={resumeHandle}
                  onChange={(e) => setResumeHandle(e.target.value)}
                  placeholder="maya_ee26"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F0E] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:border-[#D4A843] focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-[#EF4444]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] w-full rounded-md bg-[#D4A843] px-5 py-2.5 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {busy ? 'Looking Up Pass...' : 'Resume Player Pass'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
