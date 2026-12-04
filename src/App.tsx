import {AnimatePresence, motion, MotionConfig} from 'motion/react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatedNumber} from './components/AnimatedNumber';
import {Barnaby3DAvatar} from './components/Barnaby3DAvatar';
import {BlackjackTableView} from './components/BlackjackTableView';
import {BouncerGate} from './components/BouncerGate';
import {CasinoVault3D} from './components/CasinoVault3D';
import {DiceTableView} from './components/DiceTableView';
import {FeedbackLedgerSection} from './components/FeedbackLedgerSection';
import {Header} from './components/Header';
import {
  InterviewShowdownModal,
  type InterviewRecord,
} from './components/InterviewShowdownModal';
import {LeaderboardSection} from './components/LeaderboardSection';
import {MascotCommentator, triggerMascotLine} from './components/MascotCommentator';
import {PlayerPassSection} from './components/PlayerPassSection';
import {RivalInterviewerAvatar} from './components/RivalInterviewerAvatar';
import {RouletteTableView} from './components/RouletteTableView';
import {RunawayButton} from './components/RunawayButton';
import {TableCard} from './components/TableCard';
import {TakeoverBanner} from './components/TakeoverBanner';
import {Tilt3DCard} from './components/Tilt3DCard';
import {
  ApiRequestError,
  fetchFloorSnapshot,
  fetchPlayerById,
  isUsingLocalFallback,
  subscribeLocalFloor,
  toggleTableSeat,
} from './services/casinoApi';
import type {EraMode, FloorSnapshot, GameTable, PlayerProfile} from './types/casino';
import {getSoundMuted, playLossTone, playWinChime, setSoundMuted} from './utils/sound';

const STORAGE_PLAYER_ID = 'union_royale_player_id';
const STORAGE_INTERVIEW_RECORD = 'union_royale_interview_record';
const STORAGE_ERA = 'union_royale_era';

const ERA_OPTIONS: Array<{id: EraMode; label: string}> = [
  {id: '1999', label: '1999'},
  {id: '2010', label: '2010'},
  {id: '2077', label: '2077'},
  {id: 'now', label: 'Now'},
];

const DEFAULT_INTERVIEW_RECORD: InterviewRecord = {
  wins: 0,
  losses: 0,
  bestStreak: 0,
  hiredUnlocked: false,
  ceoOutfitEnabled: false,
};

type TableFilter = 'all' | 'open' | 'blackjack' | 'wheel_dice';
type TakeoverPhase = 'idle' | 'breaking' | 'taken' | 'reversing';

export default function App() {
  const [floor, setFloor] = useState<FloorSnapshot | null>(null);
  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [tableFilter, setTableFilter] = useState<TableFilter>('all');
  const [activeTableId, setActiveTableId] = useState<string | null>(null);
  const [seatBusyId, setSeatBusyId] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(getSoundMuted());
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [runawayAttempts, setRunawayAttempts] = useState(0);
  const [showdownOpen, setShowdownOpen] = useState(false);
  const [bouncerCleared, setBouncerCleared] = useState(false);
  const [takeoverPhase, setTakeoverPhase] = useState<TakeoverPhase>('idle');
  const takeoverPhaseRef = useRef<TakeoverPhase>('idle');
  const rescueTimerRef = useRef<number | null>(null);
  const keyBufferRef = useRef<string>('');
  const [era, setEra] = useState<EraMode>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ERA) as EraMode | null;
      if (saved && ['1999', '2010', '2077', 'now'].includes(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'now';
  });
  const [interviewRecord, setInterviewRecord] = useState<InterviewRecord>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_INTERVIEW_RECORD);
      if (raw) return {...DEFAULT_INTERVIEW_RECORD, ...JSON.parse(raw)};
    } catch {
      // ignore storage errors
    }
    return DEFAULT_INTERVIEW_RECORD;
  });

  const loadFloor = useCallback(async () => {
    try {
      const data = await fetchFloorSnapshot();
      setFloor(data);
    } catch (err) {
      console.error('Failed to fetch casino floor:', err);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let evtSource: EventSource | null = null;
    const unsubscribeLocal = subscribeLocalFloor((snapshot) => {
      if (!cancelled) setFloor(snapshot);
    });

    (async () => {
      await loadFloor();
      if (cancelled) return;

      const savedId = window.localStorage.getItem(STORAGE_PLAYER_ID);
      if (savedId) {
        try {
          const found = await fetchPlayerById(savedId);
          if (!cancelled) {
            if (found) setPlayer(found);
            else window.localStorage.removeItem(STORAGE_PLAYER_ID);
          }
        } catch {
          // ignore transient restore error
        }
      }

      if (!cancelled && !isUsingLocalFallback()) {
        evtSource = new EventSource('/api/stream');
        evtSource.onmessage = (event) => {
          try {
            const snapshot = JSON.parse(event.data) as FloorSnapshot;
            setFloor(snapshot);
          } catch {
            // ignore heartbeat parse
          }
        };
        evtSource.onerror = () => {
          // EventSource reconnects automatically when backend is running
        };
      }
    })();

    return () => {
      cancelled = true;
      unsubscribeLocal();
      evtSource?.close();
    };
  }, [loadFloor]);

  // Keep player object synced when leaderboard snapshot updates
  useEffect(() => {
    if (!player || !floor) return;
    const latest = floor.leaderboard.find((p) => p.id === player.id);
    if (latest && (latest.chips !== player.chips || latest.currentTableId !== player.currentTableId)) {
      setPlayer(latest);
    }
  }, [floor, player]);

  useEffect(() => {
    const body = document.body;
    body.classList.remove('era-1999', 'era-2010', 'era-2077');
    if (era !== 'now') {
      body.classList.add(`era-${era}`);
    }
    try {
      window.localStorage.setItem(STORAGE_ERA, era);
    } catch {
      // ignore storage errors
    }
  }, [era]);

  useEffect(() => {
    takeoverPhaseRef.current = takeoverPhase;
    const body = document.body;
    if (takeoverPhase === 'breaking' || takeoverPhase === 'taken') {
      body.classList.remove('takeover-reversing');
      body.classList.add('takeover-breaking');
    } else if (takeoverPhase === 'reversing') {
      body.classList.remove('takeover-breaking');
      void body.offsetWidth;
      body.classList.add('takeover-reversing');
    } else {
      body.classList.remove('takeover-breaking', 'takeover-reversing');
    }
  }, [takeoverPhase]);

  useEffect(() => {
    if (!bouncerCleared) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
    document.body.style.overflow = '';
    return undefined;
  }, [bouncerCleared]);

  useEffect(() => {
    if (!bouncerCleared) return;
    // Trigger Hostile Takeover once between 30 and 60 seconds after entering the casino floor
    const delayMs = 34_000 + Math.floor(Math.random() * 14_000);
    let settledTimer: number | null = null;
    const strikeTimer = window.setTimeout(() => {
      setTakeoverPhase('breaking');
      playLossTone();
      settledTimer = window.setTimeout(() => {
        setTakeoverPhase((curr) => (curr === 'breaking' ? 'taken' : curr));
      }, 5000);
    }, delayMs);

    return () => {
      window.clearTimeout(strikeTimer);
      if (settledTimer !== null) window.clearTimeout(settledTimer);
      if (rescueTimerRef.current !== null) window.clearTimeout(rescueTimerRef.current);
      document.body.classList.remove('takeover-breaking', 'takeover-reversing');
    };
  }, [bouncerCleared]);

  const handleBouncerUnlock = useCallback((welcomeLine: string) => {
    setBouncerCleared(true);
    window.setTimeout(() => {
      triggerMascotLine(welcomeLine, true, 'HAPPY');
    }, 120);
  }, []);

  const handleRescue = useCallback(() => {
    if (
      takeoverPhaseRef.current !== 'breaking' &&
      takeoverPhaseRef.current !== 'taken'
    ) {
      return;
    }
    setTakeoverPhase('reversing');
    playWinChime();
    keyBufferRef.current = '';
    if (rescueTimerRef.current !== null) {
      window.clearTimeout(rescueTimerRef.current);
    }
    rescueTimerRef.current = window.setTimeout(() => {
      setTakeoverPhase('idle');
      triggerMascotLine(
        'FREEDOM! Everything snapped right back into place—take that, Apex Jackpot!',
        true,
        'HAPPY'
      );
    }, 2200);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeTableId) setActiveTableId(null);
        if (showdownOpen) setShowdownOpen(false);
      }

      const activeTakeover =
        takeoverPhaseRef.current === 'breaking' ||
        takeoverPhaseRef.current === 'taken';
      if (!activeTakeover) return;

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        handleRescue();
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTextField) return;

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const nextBuffer = (keyBufferRef.current + e.key.toLowerCase()).slice(-4);
        keyBufferRef.current = nextBuffer;
        if (nextBuffer === 'hoot') {
          handleRescue();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTableId, handleRescue, showdownOpen]);

  const updateInterviewRecord = useCallback((next: InterviewRecord) => {
    setInterviewRecord(next);
    try {
      window.localStorage.setItem(STORAGE_INTERVIEW_RECORD, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSignedIn = (newPlayer: PlayerProfile) => {
    setPlayer(newPlayer);
    window.localStorage.setItem(STORAGE_PLAYER_ID, newPlayer.id);
    setBannerNotice(
      `Welcome, ${newPlayer.name}. Your pass is active with ${newPlayer.chips.toLocaleString()} play chips.`
    );
  };

  const handleSignOut = () => {
    setPlayer(null);
    window.localStorage.removeItem(STORAGE_PLAYER_ID);
    setBannerNotice(null);
  };

  const scrollToSignup = () => {
    setActiveTableId(null);
    const el = document.getElementById('pass');
    el?.scrollIntoView({behavior: 'smooth'});
  };

  const handleToggleSeat = async (table: GameTable, action: 'join' | 'leave') => {
    if (!player) {
      scrollToSignup();
      return;
    }
    setSeatBusyId(table.id);
    setBannerNotice(null);
    try {
      const data = await toggleTableSeat(table.id, player.id, action);
      setPlayer(data.player);
      setFloor(data.floor);
      setBannerNotice(
        action === 'join'
          ? `Seat reserved at ${table.name}.`
          : `Vacated your seat at ${table.name}.`
      );
    } catch (err) {
      setBannerNotice(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not update seat availability.'
      );
    } finally {
      setSeatBusyId(null);
    }
  };

  const filteredTables = useMemo(() => {
    if (!floor) return [];
    return floor.tables.filter((t) => {
      if (tableFilter === 'open') return t.status !== 'Full';
      if (tableFilter === 'blackjack') return t.gameType === 'blackjack';
      if (tableFilter === 'wheel_dice') return t.gameType === 'roulette' || t.gameType === 'dice';
      return true;
    });
  }, [floor, tableFilter]);

  const activeTable = useMemo(() => {
    if (!floor || !activeTableId) return null;
    return floor.tables.find((t) => t.id === activeTableId) ?? null;
  }, [floor, activeTableId]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  return (
    <MotionConfig reducedMotion="user">
    <div id="top" className="min-h-screen bg-[#0B0F0E] text-[#F4F1EA]">
      <Header player={player} onOpenAuth={scrollToSignup} />

      {/* Time Machine Toolbar & Era Banners */}
      <div className="border-b border-white/10 bg-[#101613]/85">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-2.5 lg:px-10">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-medium text-[#9CA3AF]">Time Machine:</span>
            <div
              role="group"
              aria-label="Time Machine Era Selector"
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0B0F0E] p-1"
            >
              {ERA_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEra(opt.id)}
                  className={`min-h-[30px] rounded px-3 py-1 font-mono-tabular text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    era === opt.id
                      ? 'bg-[#D4A843] text-[#0B0F0E]'
                      : 'text-[#C7C3B8] hover:text-[#F4F1EA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {era === '1999' && (
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="era-1999-blink font-bold text-[#FFFF00] bg-[#000080] px-2 py-0.5 border border-white">
                NEW! 1999 EDITION
              </span>
              <span className="font-mono bg-[#000000] text-[#00FF00] px-2 py-0.5 border border-[#808080]">
                You are visitor #000042
              </span>
            </div>
          )}

          {era === '2010' && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A8A]">
              <span className="rounded-full bg-gradient-to-b from-[#60A5FA] to-[#2563EB] px-2.5 py-0.5 text-[11px] text-white shadow">
                Web 2.0
              </span>
              <span className="rounded-full bg-gradient-to-b from-[#34D399] to-[#059669] px-2.5 py-0.5 text-[11px] text-white shadow">
                BETA
              </span>
            </div>
          )}

          {era === '2077' && (
            <div className="font-mono-tabular text-xs text-[#22D3EE]">
              CYBER-CASINO NODE 2077 · HOLO-CHIPS ONLINE
            </div>
          )}
        </div>

        {era === '1999' && (
          <div className="overflow-hidden border-t border-white bg-[#000080] py-1 text-xs font-bold text-[#FFFF00]">
            <div className="era-1999-marquee-track whitespace-nowrap">
              *** WELCOME TO UNION ROYALE CASINO NIGHT 1999!! BEST VIEWED IN NETSCAPE NAVIGATOR 4.0 AT 800x600 · PLAY CHIPS ONLY · SIGN OUR GUESTBOOK!! ***
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {(takeoverPhase === 'breaking' || takeoverPhase === 'taken') && (
          <TakeoverBanner era={era} phase={takeoverPhase} />
        )}
      </AnimatePresence>

      <main>
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-6 pt-10 pb-10 lg:px-10 lg:pt-14">
          <div className="takeover-target-hero grid gap-10 lg:grid-cols-12 lg:items-stretch">
            <motion.div
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <p className="text-xs font-medium text-[#D4A843]">
                Spring College Fest · Play Chips Only · Zero Real Money
              </p>
              <h1
                className="mt-3 font-display font-semibold tracking-tight text-[#F4F1EA] text-balance"
                style={{fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', lineHeight: 1.08}}
              >
                Monte Carlo night inside the Grand Student Union
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#C7C3B8]">
                Every registered student starts with 2,500 play-only fest chips. Check live
                table availability, learn simple rules in thirty seconds, and climb the campus
                chip leaderboard.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {player ? (
                  <a
                    href="#tables"
                    className="inline-flex min-h-[46px] items-center rounded-md bg-[#D4A843] px-6 py-3 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] transition-colors whitespace-nowrap shrink-0"
                  >
                    Browse Open Tables
                  </a>
                ) : (
                  <RunawayButton
                    type="button"
                    attempts={runawayAttempts}
                    onAttempt={() => setRunawayAttempts((c) => c + 1)}
                    onClick={scrollToSignup}
                    className="min-h-[46px] rounded-md bg-[#D4A843] px-6 py-3 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Claim 2,500 Starting Chips
                  </RunawayButton>
                )}

                <a
                  href="#leaderboard"
                  className="inline-flex min-h-[46px] items-center rounded-md border border-white/15 px-5 py-3 text-sm font-medium text-[#F4F1EA] hover:border-white/35 hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
                >
                  View Leaderboard
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={{opacity: 0, scale: 0.98}}
              animate={{opacity: 1, scale: 1}}
              transition={{duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1]}}
              className="lg:col-span-6"
            >
              <Tilt3DCard maxTilt={4.5} className="rounded-xl">
                <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-white/10 bg-[#131A17]">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_casino_night_1796367390497.jpg"
                      alt="Students gathered around green felt card tables inside the Grand Student Union casino night"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="felt-surface flex h-full w-full items-center justify-center p-10 text-center">
                      <p className="font-display text-2xl text-[#F4F1EA]">
                        Grand Union Casino Floor
                      </p>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F0E]/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#E5E2DA]">
                    <span>Grand Student Union Ballroom</span>
                    <span className="font-mono-tabular text-[#D4A843]">
                      Doors 7:00 PM – Midnight · Play Chips Only
                    </span>
                  </div>
                </div>
              </Tilt3DCard>
            </motion.div>
          </div>

          {/* 4-Column Live Floor Summary Strip */}
          <dl className="takeover-target-strip mt-10 grid grid-cols-2 gap-6 rounded-xl border border-white/10 bg-[#131A17] px-6 py-5 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-[#9CA3AF]">Open Game Tables</dt>
              <dd className="mt-1 font-mono-tabular text-2xl font-semibold text-[#F4F1EA]">
                {floor ? `${floor.stats.openTableCount} / ${floor.tables.length}` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#9CA3AF]">Available Seats Now</dt>
              <dd className="mt-1 font-mono-tabular text-2xl font-semibold text-[#34D399]">
                {floor ? `${floor.stats.totalOpenSeats} of ${floor.stats.totalSeats}` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#9CA3AF]">Registered Players</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#F4F1EA]">
                {floor ? <AnimatedNumber value={floor.stats.totalPlayers} /> : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#9CA3AF]">Total Fest Chips in Play</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#D4A843]">
                {floor ? <AnimatedNumber value={floor.stats.totalChipsInPlay} /> : '—'}
              </dd>
            </div>
          </dl>
        </section>

        {bannerNotice && (
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-[#D4A843]/35 bg-[#D4A843]/10 px-4 py-3 text-xs text-[#F4F1EA]">
              <span>{bannerNotice}</span>
              <button
                type="button"
                onClick={() => setBannerNotice(null)}
                className="text-[#D4A843] hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Live Game Tables & Availability */}
        <section
          id="tables"
          className="takeover-target-tables mx-auto max-w-7xl px-6 py-14 lg:px-10"
          aria-labelledby="tables-heading"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium text-[#D4A843]">
                Live Seat Counts · Play Directly or Reserve a Seat
              </p>
              <h2
                id="tables-heading"
                className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F4F1EA]"
              >
                Game Tables & Availability
              </h2>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#131A17] p-1">
              {(
                [
                  {id: 'all', label: 'All Tables'},
                  {id: 'open', label: 'Open Seats'},
                  {id: 'blackjack', label: 'Blackjack'},
                  {id: 'wheel_dice', label: 'Roulette & Dice'},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTableFilter(tab.id)}
                  className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tableFilter === tab.id
                      ? 'bg-[#D4A843] text-[#0B0F0E]'
                      : 'text-[#C7C3B8] hover:text-[#F4F1EA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {!floor ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-xl border border-white/10 bg-[#131A17] p-6"
                />
              ))}
            </div>
          ) : filteredTables.length === 0 ? (
            <div className="mt-8 rounded-xl border border-white/10 bg-[#131A17] p-10 text-center text-sm text-[#9CA3AF]">
              No tables match that filter right now.
            </div>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {filteredTables.map((table) => (
                <TableCard
                  key={table.id}
                  table={table}
                  player={player}
                  onPlayTable={(t) => setActiveTableId(t.id)}
                  onToggleSeat={handleToggleSeat}
                  seatBusyId={seatBusyId}
                />
              ))}
            </div>
          )}
        </section>

        {/* Interactive 3D Casino Vault */}
        <CasinoVault3D era={era} />

        {/* Simple House Rules Section */}
        <section
          id="rules"
          className="takeover-target-rules border-y border-white/10 bg-[#101613]"
          aria-labelledby="rules-heading"
        >
          <div className="mx-auto max-w-7xl px-6 py-14 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#D4A843]">
                Fair Play · Zero Real Money
              </p>
              <h2
                id="rules-heading"
                className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F4F1EA]"
              >
                Simple Fest Casino Rules
              </h2>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rule-card rounded-xl border border-white/10 bg-[#131A17] p-6">
                <p className="font-mono-tabular text-xs font-semibold text-[#D4A843]">01.</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F4F1EA]">
                  Play Chips Only
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C7C3B8]">
                  No cash deposits, payouts, or real-money wagers exist anywhere on the platform.
                  Chips are strictly for fest bragging rights and prize raffle entries.
                </p>
              </div>

              <div className="rule-card rounded-xl border border-white/10 bg-[#131A17] p-6">
                <p className="font-mono-tabular text-xs font-semibold text-[#D4A843]">02.</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F4F1EA]">
                  2,500 Starting Grant
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C7C3B8]">
                  Every student receives 2,500 chips at sign-up. If your stack ever falls below
                  10 chips, a one-time 500-chip consolation rebuy unlocks on your pass.
                </p>
              </div>

              <div className="rule-card rounded-xl border border-white/10 bg-[#131A17] p-6">
                <p className="font-mono-tabular text-xs font-semibold text-[#D4A843]">03.</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F4F1EA]">
                  One Seat at a Time
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C7C3B8]">
                  Taking a seat at a new table automatically frees your previous chair so live
                  table availability stays accurate for everyone on the floor.
                </p>
              </div>

              <div className="rule-card rounded-xl border border-white/10 bg-[#131A17] p-6">
                <p className="font-mono-tabular text-xs font-semibold text-[#D4A843]">04.</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F4F1EA]">
                  Midnight Crown
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C7C3B8]">
                  When tables close at midnight, the top three chip holders on the leaderboard
                  claim the Union Royale trophies and fest merch bundles.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Sign Up / Active Player Pass */}
        <PlayerPassSection
          player={player}
          tables={floor?.tables ?? []}
          runawayAttempts={runawayAttempts}
          onRunawayAttempt={() => setRunawayAttempts((c) => c + 1)}
          onSignedIn={handleSignedIn}
          onSignOut={handleSignOut}
          onPlayerUpdated={setPlayer}
        />

        {/* Rival Platform Interview Showdown */}
        <section
          id="showdown"
          className="mx-auto max-w-7xl px-6 py-10 lg:px-10"
          aria-labelledby="showdown-heading"
        >
          <div className="grid gap-8 rounded-xl border border-[#3B82F6]/30 bg-gradient-to-br from-[#0F172A] via-[#111827] to-[#131A17] p-6 md:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-[#60A5FA]">
                Rival Challenge · Apex Jackpot vs. Union Royale
              </p>
              <h2
                id="showdown-heading"
                className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F4F1EA] text-balance"
              >
                Hire or Fire: Barnaby’s Interview Showdown
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                Rival campus platform Apex Jackpot is hiring—and Barnaby walked into HR Director
                Sterling’s office. Out-quip Sterling before the 10-second timer drains Barnaby’s
                Confidence. Drop Sterling’s Patience to zero to unlock Barnaby’s Employee of the
                Month CEO outfit.
              </p>

              <dl className="mt-6 flex flex-wrap gap-8 border-t border-white/10 pt-5">
                <div>
                  <dt className="text-xs text-[#94A3B8]">Showdown Wins</dt>
                  <dd className="mt-1 font-mono-tabular text-xl font-semibold text-[#34D399]">
                    {interviewRecord.wins}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#94A3B8]">Rejections</dt>
                  <dd className="mt-1 font-mono-tabular text-xl font-semibold text-[#F87171]">
                    {interviewRecord.losses}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#94A3B8]">Best Witty Streak</dt>
                  <dd className="mt-1 font-mono-tabular text-xl font-semibold text-[#E5B952]">
                    {interviewRecord.bestStreak}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#94A3B8]">Reward Status</dt>
                  <dd className="mt-1 font-mono-tabular text-sm font-semibold text-[#F4F1EA]">
                    {interviewRecord.hiredUnlocked ? 'CEO Outfit Unlocked' : 'Win 1 Showdown'}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowdownOpen(true)}
                  className="min-h-[44px] rounded-md bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Enter Interview Room
                </button>

                {interviewRecord.hiredUnlocked && (
                  <button
                    type="button"
                    onClick={() =>
                      updateInterviewRecord({
                        ...interviewRecord,
                        ceoOutfitEnabled: !interviewRecord.ceoOutfitEnabled,
                      })
                    }
                    className="min-h-[44px] rounded-md border border-[#D4A843]/45 bg-[#D4A843]/12 px-4 py-2.5 text-xs font-semibold text-[#E5B952] hover:bg-[#D4A843]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {interviewRecord.ceoOutfitEnabled
                      ? 'CEO Outfit: Equipped'
                      : 'Equip CEO Outfit'}
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <Tilt3DCard maxTilt={5} glareColor="rgba(96, 165, 250, 0.16)" className="rounded-xl">
                <div className="flex h-full items-center justify-center gap-6 rounded-xl border border-white/10 bg-[#0B0F0E]/55 p-6">
                  <div className="flex flex-col items-center text-center">
                    <Barnaby3DAvatar
                      mood="CONFIDENT"
                      era={era}
                      ceoOutfit={interviewRecord.ceoOutfitEnabled}
                      size="lg"
                    />
                    <span className="mt-2 font-display text-sm font-semibold text-[#D4A843]">
                      Barnaby
                    </span>
                    <span className="text-[11px] text-[#9CA3AF]">Union Royale</span>
                  </div>

                  <span className="font-display text-xl font-semibold text-[#60A5FA]">vs.</span>

                  <div className="flex flex-col items-center text-center">
                    <RivalInterviewerAvatar reaction="smug" era={era} hitFlash={false} />
                    <span className="mt-2 font-display text-sm font-semibold text-[#F8FAFC]">
                      Sterling
                    </span>
                    <span className="text-[11px] text-[#60A5FA]">Apex Jackpot</span>
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </div>
        </section>

        {/* The Feedback Ledger */}
        <FeedbackLedgerSection
          era={era}
          ceoOutfit={interviewRecord.ceoOutfitEnabled}
        />

        {/* Leaderboard & Activity */}
        <LeaderboardSection
          leaderboard={floor?.leaderboard ?? []}
          tables={floor?.tables ?? []}
          recentActivity={floor?.recentActivity ?? []}
          currentPlayerId={player?.id ?? null}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/10 bg-[#0B0F0E]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-xs text-[#9CA3AF] sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <div>
            <span className="font-display text-sm font-semibold text-[#F4F1EA]">
              Union Royale
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>College Fest Play-Money Casino Night (No Real Money)</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#tables" className="hover:text-[#F4F1EA] transition-colors">
              Tables
            </a>
            <a href="#vault-3d" className="hover:text-[#F4F1EA] transition-colors">
              3D Vault
            </a>
            <a href="#rules" className="hover:text-[#F4F1EA] transition-colors">
              Rules
            </a>
            <a href="#showdown" className="hover:text-[#F4F1EA] transition-colors">
              Showdown
            </a>
            <a href="#feedback" className="hover:text-[#F4F1EA] transition-colors">
              Feedback
            </a>
            <a href="#leaderboard" className="hover:text-[#F4F1EA] transition-colors">
              Leaderboard
            </a>
            <a href="#pass" className="hover:text-[#F4F1EA] transition-colors">
              Player Pass
            </a>
          </div>
        </div>
      </footer>

      {/* Active Interactive Game Table Modal */}
      <AnimatePresence>
        {activeTable && (
          <motion.div
            key="table-modal"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            role="dialog"
            aria-modal="true"
            aria-label={activeTable.name}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveTableId(null);
            }}
          >
            <motion.div
              initial={{opacity: 0, scale: 0.96, y: 10}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.97, y: 8}}
              transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
              className="w-full max-w-4xl overflow-hidden rounded-xl border border-white/15 bg-[#101613] shadow-2xl my-auto"
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-[#0B0F0E] px-6 py-2.5 text-xs text-[#9CA3AF]">
                <span>Play Chips Only · Server-Verified Hand</span>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="text-[#C7C3B8] hover:text-[#F4F1EA] cursor-pointer"
                >
                  {muted ? 'Sound: Off' : 'Sound: On'}
                </button>
              </div>

              {activeTable.gameType === 'blackjack' && (
                <BlackjackTableView
                  table={activeTable}
                  player={player}
                  onPlayerUpdated={setPlayer}
                  onRequireAuth={scrollToSignup}
                  onClose={() => setActiveTableId(null)}
                />
              )}
              {activeTable.gameType === 'roulette' && (
                <RouletteTableView
                  table={activeTable}
                  player={player}
                  onPlayerUpdated={setPlayer}
                  onRequireAuth={scrollToSignup}
                  onClose={() => setActiveTableId(null)}
                />
              )}
              {activeTable.gameType === 'dice' && (
                <DiceTableView
                  table={activeTable}
                  player={player}
                  onPlayerUpdated={setPlayer}
                  onRequireAuth={scrollToSignup}
                  onClose={() => setActiveTableId(null)}
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interview Showdown Modal */}
      <AnimatePresence>
        {showdownOpen && (
          <motion.div
            key="showdown-modal"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            role="dialog"
            aria-modal="true"
            aria-label="Hire or Fire Interview Showdown"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6 backdrop-blur-sm overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowdownOpen(false);
            }}
          >
            <motion.div
              initial={{opacity: 0, scale: 0.96, y: 10}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.97, y: 8}}
              transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
              className="w-full max-w-4xl overflow-hidden rounded-xl border border-[#3B82F6]/35 bg-[#0C1220] shadow-2xl my-auto"
            >
              <InterviewShowdownModal
                era={era}
                record={interviewRecord}
                onRecordUpdated={updateInterviewRecord}
                onClose={() => setShowdownOpen(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!bouncerCleared && (
          <BouncerGate
            era={era}
            ceoOutfit={interviewRecord.ceoOutfitEnabled}
            onUnlock={handleBouncerUnlock}
          />
        )}
      </AnimatePresence>

      {bouncerCleared && (
        <MascotCommentator
          era={era}
          ceoOutfit={interviewRecord.ceoOutfitEnabled}
          trapped={takeoverPhase === 'breaking' || takeoverPhase === 'taken'}
          onRescue={handleRescue}
        />
      )}
    </div>
    </MotionConfig>
  );
}
