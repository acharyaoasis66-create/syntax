import {useState} from 'react';
import {
  ApiRequestError,
  requestPlayerRebuy,
  resumePlayer,
  signupPlayer,
} from '../services/casinoApi';
import type {GameTable, PlayerProfile} from '../types/casino';
import {playLossTone, playWinChime} from '../utils/sound';
import {triggerMascotLine} from './MascotCommentator';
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

function getTodayLocalIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

type SignupFieldKey = 'name' | 'handle' | 'email' | 'openingStake' | 'festDate';

interface ValidationResult {
  errors: Partial<Record<SignupFieldKey, string>>;
  firstMessage: string | null;
}

function validateSignupValues(values: {
  name: string;
  handle: string;
  email: string;
  openingStake: string;
  festDate: string;
}): ValidationResult {
  const errors: Partial<Record<SignupFieldKey, string>> = {};
  const trimmedName = values.name.trim();
  const trimmedHandle = values.handle.trim();
  const handleNoAt = trimmedHandle.replace(/^@+/, '');
  const trimmedEmail = values.email.trim();
  const stakeRaw = values.openingStake.trim();
  const todayIso = getTodayLocalIso();

  // 1. Display Name: empty + too short + too long
  if (!trimmedName) {
    errors.name =
      'Ghosting the VIP list? An empty Display Name gets zero chips—type a name like Jordan Lee.';
  } else if (trimmedName.length < 2) {
    errors.name =
      "A 1-letter Display Name? Bold minimalism, politely denied. Enter at least 2 characters like 'Jo'.";
  } else if (trimmedName.length > 40) {
    errors.name =
      'Whoa, that Display Name reads like a syllabus. Trim it down to 40 characters or fewer.';
  }

  // 2. Campus Handle: empty + length + format
  if (!trimmedHandle) {
    errors.handle =
      'Trying to sneak onto the leaderboard nameless? Add a Campus Handle like jordan_cs26.';
  } else if (handleNoAt.length < 2) {
    errors.handle =
      'A handle shorter than a coin toss? Give us at least 2 characters like jj26.';
  } else if (handleNoAt.length > 24) {
    errors.handle =
      'That handle overflows our clay chips. Keep it to 24 characters or fewer.';
  } else if (!/^[a-z0-9_]+$/i.test(handleNoAt)) {
    errors.handle =
      'Mystery punctuation scares the dealer. Stick to letters, numbers, or underscores like jordan_cs26.';
  }

  // 3. Campus Email: empty + email format
  if (!trimmedEmail) {
    errors.email =
      'Blank email? Owls do not deliver fest passes by telepathy. Enter name@campus.edu.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
    errors.email =
      "That's not an email, that's a cry for help. Try a real format like jordan@campus.edu.";
  }

  // 4. Opening Stake: empty + number out of range (10-500)
  const stakeNum = Number(stakeRaw);
  if (!stakeRaw || Number.isNaN(stakeNum)) {
    errors.openingStake =
      'Blank opening stake? Even play-money felt needs a number. Pick a stake from 10 to 500 chips.';
  } else if (!Number.isInteger(stakeNum) || stakeNum < 10 || stakeNum > 500) {
    errors.openingStake = `${stakeRaw} chips is wildly out of bounds for table entry. Pick a whole number between 10 and 500.`;
  }

  // 5. Fest Table Date: empty + date in the past
  if (!values.festDate) {
    errors.festDate =
      'No fest date picked? Select today or an upcoming date so we reserve your chair.';
  } else if (values.festDate < todayIso) {
    errors.festDate = `Booking a casino seat in yesterday? My time machine is parked—pick ${todayIso} or a future date.`;
  }

  const orderedKeys: SignupFieldKey[] = [
    'name',
    'handle',
    'email',
    'openingStake',
    'festDate',
  ];
  const firstKey = orderedKeys.find((k) => Boolean(errors[k]));
  return {
    errors,
    firstMessage: firstKey ? errors[firstKey] ?? null : null,
  };
}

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
  const [email, setEmail] = useState('');
  const [openingStake, setOpeningStake] = useState('50');
  const [festDate, setFestDate] = useState(() => getTodayLocalIso());
  const [house, setHouse] = useState(HOUSES[0]);
  const [resumeHandle, setResumeHandle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<SignupFieldKey, string>>>(
    {}
  );
  const [submittedWithErrors, setSubmittedWithErrors] = useState(false);
  const [busy, setBusy] = useState(false);

  const recheckLiveSignup = (nextValues: {
    name: string;
    handle: string;
    email: string;
    openingStake: string;
    festDate: string;
  }) => {
    if (!submittedWithErrors) return;
    const prevFirst = error;
    const result = validateSignupValues(nextValues);
    setFieldErrors(result.errors);
    setError(result.firstMessage);
    if (result.firstMessage) {
      if (result.firstMessage !== prevFirst) {
        triggerMascotLine(result.firstMessage, true, 'SMUG');
      }
    } else {
      setSubmittedWithErrors(false);
      triggerMascotLine(
        'Look at that clean form! Hit submit to claim your 2,500 fest chips.',
        true,
        'HAPPY'
      );
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSignupValues({
      name,
      handle,
      email,
      openingStake,
      festDate,
    });

    if (validation.firstMessage) {
      setSubmittedWithErrors(true);
      setFieldErrors(validation.errors);
      setError(validation.firstMessage);
      playLossTone();
      triggerMascotLine(validation.firstMessage, true, 'SMUG');
      return;
    }

    setSubmittedWithErrors(false);
    setFieldErrors({});
    setError(null);
    setBusy(true);
    try {
      const createdPlayer = await signupPlayer({name, handle, house});
      playWinChime();
      triggerMascotLine(
        `Flawless paperwork, ${createdPlayer.name}! Every field passed inspection—welcome to the floor with 2,500 play chips!`,
        true,
        'HAPPY'
      );
      onSignedIn(createdPlayer);
      setName('');
      setHandle('');
      setEmail('');
      setOpeningStake('50');
      setFestDate(getTodayLocalIso());
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? err.status === 409
            ? `Copycat alert! Someone already claimed @${handle.trim().replace(/^@+/, '').toLowerCase()}. Pick a fresh handle or switch to Resume Existing Pass.`
            : err.message
          : 'Could not register player pass. Double-check your details and try again.';
      setError(msg);
      playLossTone();
      triggerMascotLine(msg, true, 'SMUG');
    } finally {
      setBusy(false);
    }
  };

  const handleResume = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanResume = resumeHandle.trim().replace(/^@+/, '');
    if (!cleanResume) {
      const msg =
        'Searching the vault for empty air? Type your registered Campus Handle like maya_ee26.';
      setError(msg);
      playLossTone();
      triggerMascotLine(msg, true, 'SMUG');
      return;
    }
    if (!/^[a-z0-9_]{2,24}$/i.test(cleanResume)) {
      const msg =
        'That handle looks scrambled—use 2–24 letters, numbers, or underscores like maya_ee26.';
      setError(msg);
      playLossTone();
      triggerMascotLine(msg, true, 'SMUG');
      return;
    }

    setError(null);
    setBusy(true);
    try {
      const foundPlayer = await resumePlayer(resumeHandle);
      playWinChime();
      triggerMascotLine(
        `Welcome back, ${foundPlayer.name}! Your pass and ${foundPlayer.chips.toLocaleString()} chips are ready.`,
        true,
        'HAPPY'
      );
      onSignedIn(foundPlayer);
      setResumeHandle('');
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? err.status === 404
            ? `Checked every felt table—nobody named @${cleanResume} holds a pass here. Check the spelling or sign up fresh!`
            : err.message
          : 'Could not locate your fest pass.';
      setError(msg);
      playLossTone();
      triggerMascotLine(msg, true, 'SMUG');
    } finally {
      setBusy(false);
    }
  };

  const handleRebuy = async () => {
    if (!player) return;
    setError(null);
    setBusy(true);
    try {
      const updatedPlayer = await requestPlayerRebuy(player.id);
      onPlayerUpdated(updatedPlayer);
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : 'Unable to issue rebuy.'
      );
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
            Roulette, or Crimson Dice. Watch out—Barnaby inspects every field and roasts any
            sloppy entries before issuing chips.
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
                setFieldErrors({});
                setSubmittedWithErrors(false);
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
                setFieldErrors({});
                setSubmittedWithErrors(false);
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
            <form
              onSubmit={handleSignup}
              noValidate
              data-roast-form="true"
              className="space-y-4"
            >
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
                    value={name}
                    onChange={(e) => {
                      const next = e.target.value;
                      setName(next);
                      recheckLiveSignup({name: next, handle, email, openingStake, festDate});
                    }}
                    placeholder="Jordan Lee"
                    aria-invalid={Boolean(fieldErrors.name)}
                    className={`mt-1.5 w-full rounded-md border bg-[#0B0F0E] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none ${
                      fieldErrors.name
                        ? 'border-[#C084FC] focus:border-[#C084FC]'
                        : 'border-white/15 focus:border-[#D4A843]'
                    }`}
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
                    value={handle}
                    onChange={(e) => {
                      const next = e.target.value;
                      setHandle(next);
                      recheckLiveSignup({name, handle: next, email, openingStake, festDate});
                    }}
                    placeholder="jordan_cs26"
                    aria-invalid={Boolean(fieldErrors.handle)}
                    className={`mt-1.5 w-full rounded-md border bg-[#0B0F0E] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none ${
                      fieldErrors.handle
                        ? 'border-[#C084FC] focus:border-[#C084FC]'
                        : 'border-white/15 focus:border-[#D4A843]'
                    }`}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="player-email"
                    className="block text-xs font-medium text-[#C7C3B8]"
                  >
                    Campus Email
                  </label>
                  <input
                    id="player-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      const next = e.target.value;
                      setEmail(next);
                      recheckLiveSignup({name, handle, email: next, openingStake, festDate});
                    }}
                    placeholder="jordan@campus.edu"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={`mt-1.5 w-full rounded-md border bg-[#0B0F0E] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none ${
                      fieldErrors.email
                        ? 'border-[#C084FC] focus:border-[#C084FC]'
                        : 'border-white/15 focus:border-[#D4A843]'
                    }`}
                  />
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
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="player-stake"
                    className="block text-xs font-medium text-[#C7C3B8]"
                  >
                    Opening Table Stake (10–500 Chips)
                  </label>
                  <input
                    id="player-stake"
                    type="number"
                    value={openingStake}
                    onChange={(e) => {
                      const next = e.target.value;
                      setOpeningStake(next);
                      recheckLiveSignup({name, handle, email, openingStake: next, festDate});
                    }}
                    placeholder="50"
                    aria-invalid={Boolean(fieldErrors.openingStake)}
                    className={`mt-1.5 w-full rounded-md border bg-[#0B0F0E] px-3.5 py-2.5 font-mono-tabular text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none ${
                      fieldErrors.openingStake
                        ? 'border-[#C084FC] focus:border-[#C084FC]'
                        : 'border-white/15 focus:border-[#D4A843]'
                    }`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="player-date"
                    className="block text-xs font-medium text-[#C7C3B8]"
                  >
                    Fest Table Night Date
                  </label>
                  <input
                    id="player-date"
                    type="date"
                    value={festDate}
                    onChange={(e) => {
                      const next = e.target.value;
                      setFestDate(next);
                      recheckLiveSignup({name, handle, email, openingStake, festDate: next});
                    }}
                    aria-invalid={Boolean(fieldErrors.festDate)}
                    className={`mt-1.5 w-full rounded-md border bg-[#0B0F0E] px-3.5 py-2.5 font-mono-tabular text-sm text-[#F4F1EA] focus:outline-none ${
                      fieldErrors.festDate
                        ? 'border-[#C084FC] focus:border-[#C084FC]'
                        : 'border-white/15 focus:border-[#D4A843]'
                    }`}
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#C084FC]/45 bg-[#1B1328] px-3.5 py-2.5 text-xs leading-relaxed text-[#E9D5FF]"
                >
                  <span className="font-mono-tabular font-semibold text-[#C084FC]">
                    BARNABY&apos;S ROAST:{' '}
                  </span>
                  {error}
                </div>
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
            <form
              onSubmit={handleResume}
              noValidate
              data-roast-form="true"
              className="space-y-4"
            >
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
                  value={resumeHandle}
                  onChange={(e) => {
                    setResumeHandle(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="maya_ee26"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F0E] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:border-[#D4A843] focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#C084FC]/45 bg-[#1B1328] px-3.5 py-2.5 text-xs leading-relaxed text-[#E9D5FF]"
                >
                  <span className="font-mono-tabular font-semibold text-[#C084FC]">
                    BARNABY&apos;S ROAST:{' '}
                  </span>
                  {error}
                </div>
              )}

              <button
                type="submit"
                data-roast-form-submit="true"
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
