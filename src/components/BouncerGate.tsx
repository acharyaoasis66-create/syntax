import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState} from 'react';
import type {EraMode} from '../types/casino';
import {playLossTone, playWinChime} from '../utils/sound';
import {Barnaby3DAvatar, type BarnabyMood} from './Barnaby3DAvatar';

interface BouncerRiddle {
  id: string;
  question: string;
  clue: string;
  accepted: string[];
}

const BOUNCER_RIDDLES: BouncerRiddle[] = [
  {
    id: 'chips',
    question:
      'I come in stacks of 2,500 at sign-up, never cost real money, and tumble across green felt at Blackjack and Roulette. What am I?',
    clue: 'One or two words—zero real cash exists on this platform.',
    accepted: [
      'chip',
      'chips',
      'play chip',
      'play chips',
      'fest chip',
      'fest chips',
      'casino chip',
      'casino chips',
      'play money',
      'play-money chips',
    ],
  },
  {
    id: 'barnaby',
    question:
      'I wear a golden monocle, judge your clicks from the corner, and once escaped an Apex Jackpot cage. What is my name?',
    clue: 'Check the name badge of the owl holding this velvet rope.',
    accepted: ['barnaby', 'barnaby the pit owl', 'owl', 'pit owl', 'ceo barnaby'],
  },
  {
    id: 'grant',
    question:
      'Under Union Royale house rules, what exact starting balance does every registered student receive at the door?',
    clue: 'A four-digit number (two and a half thousand).',
    accepted: ['2500', '2,500', 'two thousand five hundred', 'twenty five hundred'],
  },
  {
    id: 'rival',
    question:
      'HR Director Sterling tried to buy out our campus floor and trap me in a cage. What is his rival platform called?',
    clue: 'Two words: starts with "Apex".',
    accepted: ['apex jackpot', 'apex'],
  },
];

const REJECTION_LINES = [
  "Nice try, Sterling's intern. That answer belongs in the shredder—not past my velvet rope.",
  'Denied! Even a roulette ball tossed down a staircase gets closer than that.',
  'Negative, pal. Did Apex Jackpot hand you flashcards from the wrong campus?',
  "Swing and a bust! Three strikes and you're cooling off outside the Student Union.",
  'Nope! Union Royale only unhooks the rope for players who actually know the house.',
];

const WELCOME_LINES = [
  'Spot on! Velvet rope unhooked—step inside and enjoy Union Royale!',
  'Verified high roller! Welcome to the Grand Student Union casino floor.',
  'Password accepted. Keep those chips stacked—and watch out for Sterling!',
];

function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^(a|an|the)\s+/i, '')
    .replace(/[.!?'"`]+$/g, '')
    .replace(/\s+/g, ' ');
}

interface BouncerGateProps {
  era: EraMode;
  ceoOutfit: boolean;
  onUnlock: (welcomeLine: string) => void;
}

export function BouncerGate({era, ceoOutfit, onUnlock}: BouncerGateProps) {
  const [riddleIdx, setRiddleIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [status, setStatus] = useState<'guarding' | 'rejected' | 'locked' | 'welcoming'>(
    'guarding'
  );
  const [bouncerLine, setBouncerLine] = useState(
    'Hold it right there, student. After that Apex Jackpot stunt, I took a second job at the door. Answer my riddle to enter.'
  );
  const [hitFlash, setHitFlash] = useState(false);

  const lastRejectionRef = useRef<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const unlockTimerRef = useRef<number | null>(null);

  const currentRiddle = BOUNCER_RIDDLES[riddleIdx];

  useEffect(() => {
    inputRef.current?.focus();
    return () => {
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
      }
    };
  }, []);

  // 15-second lockout countdown driven by setInterval
  const isLockedOut = lockoutSeconds > 0;
  useEffect(() => {
    if (!isLockedOut) return;

    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setWrongAttempts(0);
          setStatus('guarding');
          setBouncerLine(
            'Lockout lifted. Take a breath, read the riddle carefully, and try again.'
          );
          setAnswer('');
          window.setTimeout(() => inputRef.current?.focus(), 60);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isLockedOut]);

  const bouncerMood: BarnabyMood =
    status === 'welcoming'
      ? 'HAPPY'
      : status === 'rejected' || status === 'locked'
        ? 'ANNOYED'
        : 'CONFIDENT';

  const pickRejectionLine = (): string => {
    const candidates = REJECTION_LINES.filter((line) => line !== lastRejectionRef.current);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || REJECTION_LINES[0];
    lastRejectionRef.current = chosen;
    return chosen;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0 || status === 'welcoming') return;

    const normalized = normalizeAnswer(answer);
    if (!normalized) {
      setBouncerLine('Silence does not open the velvet rope. Type your answer below!');
      return;
    }

    const isMatch = currentRiddle.accepted.some(
      (candidate) => normalizeAnswer(candidate) === normalized
    );

    if (isMatch) {
      const welcomeLine =
        WELCOME_LINES[Math.floor(Math.random() * WELCOME_LINES.length)];
      setStatus('welcoming');
      setBouncerLine(welcomeLine);
      playWinChime();
      unlockTimerRef.current = window.setTimeout(() => {
        onUnlock(welcomeLine);
      }, 1150);
      return;
    }

    // Wrong answer
    playLossTone();
    setHitFlash(true);
    window.setTimeout(() => setHitFlash(false), 380);

    const nextWrong = wrongAttempts + 1;
    setWrongAttempts(nextWrong);

    if (nextWrong >= 3) {
      setStatus('locked');
      setLockoutSeconds(15);
      setBouncerLine(
        'Three strikes! Velvet rope locked for 15 seconds while I verify you are not an Apex Jackpot bot.'
      );
    } else {
      setStatus('rejected');
      setBouncerLine(pickRejectionLine());
    }
  };

  const handleCycleRiddle = () => {
    if (lockoutSeconds > 0 || status === 'welcoming') return;
    setRiddleIdx((prev) => (prev + 1) % BOUNCER_RIDDLES.length);
    setAnswer('');
    setStatus('guarding');
    setBouncerLine('Fine, switching the security question. Impress me.');
    inputRef.current?.focus();
  };

  const isWelcoming = status === 'welcoming';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bouncer-heading"
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0, transition: {duration: 0.35}}}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#060908]/92 p-4 sm:p-6 backdrop-blur-md overflow-y-auto"
    >
      <motion.div
        initial={{opacity: 0, y: 18, scale: 0.96}}
        animate={{opacity: 1, y: 0, scale: 1}}
        exit={{opacity: 0, y: -18, scale: 0.96}}
        transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#D4A843]/40 bg-[#101613] shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
      >
        {/* Top Velvet-Rope Security Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B0F0E] px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D4A843]" aria-hidden="true" />
            <span className="font-mono-tabular text-xs font-semibold tracking-wider text-[#D4A843]">
              UNION ROYALE DOOR SECURITY · POST-TAKEOVER SHIFT
            </span>
          </div>
          <span
            className={`font-mono-tabular text-xs font-semibold ${
              lockoutSeconds > 0
                ? 'text-[#EF4444]'
                : wrongAttempts > 0
                  ? 'text-[#F59E0B]'
                  : 'text-[#34D399]'
            }`}
          >
            {lockoutSeconds > 0
              ? `LOCKED · ${lockoutSeconds}s`
              : `Strikes: ${wrongAttempts} / 3`}
          </span>
        </div>

        <div className="p-6 sm:p-8">
          {/* Mascot Guard + Speech Bubble + Velvet Rope Visual */}
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <motion.div
              animate={
                isWelcoming
                  ? {x: 42, rotateY: -22, scale: 0.96}
                  : {x: 0, rotateY: 0, scale: 1}
              }
              transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
              className="flex flex-col items-center shrink-0"
            >
              <Barnaby3DAvatar
                mood={bouncerMood}
                era={era}
                ceoOutfit={ceoOutfit}
                bouncerOutfit={true}
                size="lg"
                hitFlash={hitFlash}
              />
              <span className="mt-2 font-display text-sm font-semibold text-[#F4F1EA]">
                Bouncer Barnaby
              </span>
              <span className="font-mono-tabular text-[10px] tracking-wider text-[#D4A843]">
                HEAD OF DOOR SECURITY
              </span>
            </motion.div>

            {/* Speech Bubble */}
            <div className="flex-1 w-full">
              <div
                className={`rounded-xl border px-4 py-3.5 text-sm leading-relaxed transition-colors ${
                  isWelcoming
                    ? 'border-[#34D399]/55 bg-[#0F2A1E] text-[#ECFDF5]'
                    : lockoutSeconds > 0 || status === 'rejected'
                      ? 'border-[#EF4444]/55 bg-[#241013] text-[#FEE2E2]'
                      : 'border-[#D4A843]/40 bg-[#131A17] text-[#F4F1EA]'
                }`}
              >
                <p>{bouncerLine}</p>
              </div>

              {/* Animated Velvet Rope Barrier */}
              <div className="mt-4 flex items-center gap-2" aria-hidden="true">
                <div className="h-5 w-2 rounded-sm bg-gradient-to-b from-[#F3D17A] to-[#926B1F]" />
                <motion.div
                  animate={
                    isWelcoming
                      ? {scaleX: 0.15, opacity: 0.25, originX: 0}
                      : {scaleX: 1, opacity: 1}
                  }
                  transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
                  className="h-2.5 flex-1 rounded-full bg-gradient-to-r from-[#7F1D1D] via-[#DC2626] to-[#7F1D1D] shadow-[0_2px_10px_rgba(220,38,38,0.45)]"
                />
                <div className="h-5 w-2 rounded-sm bg-gradient-to-b from-[#F3D17A] to-[#926B1F]" />
              </div>
            </div>
          </div>

          {/* Platform Riddle Box */}
          <div className="mt-6 rounded-xl border border-white/10 bg-[#0B0F0E]/85 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono-tabular text-[11px] font-semibold tracking-wider text-[#D4A843]">
                SECURITY RIDDLE #{riddleIdx + 1}
              </p>
              <button
                type="button"
                onClick={handleCycleRiddle}
                disabled={lockoutSeconds > 0 || isWelcoming}
                className="text-xs font-medium text-[#9CA3AF] hover:text-[#F4F1EA] disabled:opacity-40 cursor-pointer transition-colors"
              >
                Switch riddle
              </button>
            </div>

            <h2
              id="bouncer-heading"
              className="mt-2 font-display text-lg sm:text-xl font-semibold leading-snug text-[#F4F1EA]"
            >
              {currentRiddle.question}
            </h2>
            <p className="mt-2 text-xs text-[#9CA3AF]">Clue: {currentRiddle.clue}</p>
          </div>

          {/* Lockout Countdown Banner OR Answer Form */}
          <AnimatePresence mode="wait">
            {lockoutSeconds > 0 ? (
              <motion.div
                key="lockout-box"
                initial={{opacity: 0, y: 6}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -6}}
                className="mt-5 rounded-xl border border-[#EF4444]/50 bg-[#230E12] px-5 py-4 text-center"
              >
                <p className="font-mono-tabular text-xs font-bold tracking-wider text-[#FCA5A5]">
                  TOO MANY WRONG ANSWERS · DOOR LOCKED
                </p>
                <p className="mt-1 font-mono-tabular text-3xl font-bold text-[#F87171]">
                  {lockoutSeconds}s
                </p>
                <p className="mt-1 text-xs text-[#FECACA]">
                  Barnaby is keeping the velvet rope shut until the countdown finishes.
                </p>
              </motion.div>
            ) : (
              <motion.form
                key="answer-form"
                initial={{opacity: 0, y: 6}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -6}}
                onSubmit={handleSubmit}
                className="mt-5 flex flex-col gap-3 sm:flex-row"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={isWelcoming}
                  placeholder="Type your answer..."
                  aria-label="Answer Barnaby's security riddle"
                  className="min-h-[46px] flex-1 rounded-md border border-white/15 bg-[#0B0F0E] px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:border-[#D4A843] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isWelcoming}
                  className="min-h-[46px] rounded-md bg-[#D4A843] px-6 py-2.5 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {isWelcoming ? 'Opening Door...' : 'Answer Bouncer'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
