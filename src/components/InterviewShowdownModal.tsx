import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  COUNTER_QUESTIONS,
  INTERVIEW_DIFFICULTIES,
  INTERVIEW_QUESTIONS,
  shuffleArray,
  type DifficultyLevel,
  type InterviewQuestion,
  type InterviewReply,
} from '../data/interviewQuestions';
import {playChipClick, playLossTone, playWinChime} from '../utils/sound';
import type {EraMode} from '../types/casino';
import {Barnaby3DAvatar, type BarnabyMood} from './Barnaby3DAvatar';
import {RivalInterviewerAvatar, type SterlingReaction} from './RivalInterviewerAvatar';

export interface InterviewRecord {
  wins: number;
  losses: number;
  bestStreak: number;
  hiredUnlocked: boolean;
  ceoOutfitEnabled: boolean;
}

interface InterviewShowdownModalProps {
  era?: EraMode;
  record: InterviewRecord;
  onRecordUpdated: (next: InterviewRecord) => void;
  onClose: () => void;
}

type Phase = 'typing' | 'choosing' | 'reaction' | 'hired' | 'rejected';

export function InterviewShowdownModal({
  era = 'now',
  record,
  onRecordUpdated,
  onClose,
}: InterviewShowdownModalProps) {
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('normal');
  const [confidence, setConfidence] = useState<number>(100);
  const [patience, setPatience] = useState<number>(100);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [questionsQueue, setQuestionsQueue] = useState<InterviewQuestion[]>(() =>
    shuffleArray(INTERVIEW_QUESTIONS)
  );
  const [currentReplies, setCurrentReplies] = useState<InterviewReply[]>([]);
  const [phase, setPhase] = useState<Phase>('typing');
  const [typedQuestion, setTypedQuestion] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(
    INTERVIEW_DIFFICULTIES.normal.timerSeconds
  );
  const [wittyStreak, setWittyStreak] = useState<number>(0);
  const [superCharge, setSuperCharge] = useState<number>(0);
  const [maxStreakThisRun, setMaxStreakThisRun] = useState<number>(0);
  const [reactionBanner, setReactionBanner] = useState<{
    badge: string;
    tone: string;
    sterlingLine: string;
  } | null>(null);
  const [confidenceHit, setConfidenceHit] = useState(false);
  const [patienceHit, setPatienceHit] = useState(false);
  const [sterlingReaction, setSterlingReaction] = useState<SterlingReaction>('smug');

  const recordedEndRef = useRef(false);
  const diffConfig = INTERVIEW_DIFFICULTIES[difficulty];

  const currentQuestion = useMemo(() => {
    const idx = (roundNumber - 1) % questionsQueue.length;
    return questionsQueue[idx];
  }, [questionsQueue, roundNumber]);

  const candidateMood: BarnabyMood = useMemo(() => {
    if (confidence >= 65) return 'CONFIDENT';
    if (confidence >= 30) return 'NERVOUS';
    return 'PANICKING';
  }, [confidence]);

  const startRound = useCallback(
    (nextRound: number, queue: InterviewQuestion[], diff: DifficultyLevel) => {
      const idx = (nextRound - 1) % queue.length;
      const q = queue[idx];
      setCurrentReplies(shuffleArray(q.replies));
      setTypedQuestion('');
      setSecondsLeft(INTERVIEW_DIFFICULTIES[diff].timerSeconds);
      setReactionBanner(null);
      setSterlingReaction('smug');
      setPhase('typing');
    },
    []
  );

  // Initialize replies on first mount
  useEffect(() => {
    setCurrentReplies(shuffleArray(questionsQueue[0].replies));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Typewriter effect driven by setInterval
  useEffect(() => {
    if (phase !== 'typing') return;
    const fullText = currentQuestion.question;
    let index = 0;
    setTypedQuestion('');

    const id = window.setInterval(() => {
      index += 1;
      setTypedQuestion(fullText.slice(0, index));
      if (index >= fullText.length) {
        window.clearInterval(id);
        setPhase('choosing');
      }
    }, 18);

    return () => window.clearInterval(id);
  }, [phase, currentQuestion]);

  const finalizeOutcome = useCallback(
    (outcome: 'hired' | 'rejected', finalMaxStreak: number) => {
      setPhase(outcome);
      if (recordedEndRef.current) return;
      recordedEndRef.current = true;
      const next: InterviewRecord = {
        wins: record.wins + (outcome === 'hired' ? 1 : 0),
        losses: record.losses + (outcome === 'rejected' ? 1 : 0),
        bestStreak: Math.max(record.bestStreak, finalMaxStreak),
        hiredUnlocked: record.hiredUnlocked || outcome === 'hired',
        ceoOutfitEnabled:
          outcome === 'hired' ? true : record.ceoOutfitEnabled,
      };
      onRecordUpdated(next);
    },
    [onRecordUpdated, record]
  );

  const handleTimeout = useCallback(() => {
    const penalty = diffConfig.timeoutPenalty;
    const nextConf = Math.max(0, confidence - penalty);
    setConfidence(nextConf);
    setWittyStreak(0);
    setConfidenceHit(true);
    setTimeout(() => setConfidenceHit(false), 450);
    setSterlingReaction('amused');
    playLossTone();

    setReactionBanner({
      badge: `TIME OUT · Confidence -${penalty}`,
      tone: 'border-[#EF4444]/45 bg-[#EF4444]/12 text-[#FCA5A5]',
      sterlingLine:
        'Sterling taps his titanium watch. "Silence is not golden in this interview, owl."',
    });

    if (nextConf <= 0) {
      finalizeOutcome('rejected', maxStreakThisRun);
    } else {
      setPhase('reaction');
    }
  }, [confidence, diffConfig.timeoutPenalty, finalizeOutcome, maxStreakThisRun]);

  // 10-second (or difficulty-adjusted) countdown timer driven by setInterval
  useEffect(() => {
    if (phase !== 'choosing') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [phase, handleTimeout]);

  const handleSelectReply = (reply: InterviewReply) => {
    if (phase !== 'choosing') return;

    if (reply.strength === 'cringe') {
      const penalty = diffConfig.cringePenalty;
      const nextConf = Math.max(0, confidence - penalty);
      setConfidence(nextConf);
      setWittyStreak(0);
      setConfidenceHit(true);
      setTimeout(() => setConfidenceHit(false), 450);
      setSterlingReaction('amused');
      playLossTone();

      setReactionBanner({
        badge: `CRINGE · Confidence -${penalty}`,
        tone: 'border-[#EF4444]/45 bg-[#EF4444]/12 text-[#FCA5A5]',
        sterlingLine: reply.interviewerReaction,
      });

      if (nextConf <= 0) {
        finalizeOutcome('rejected', maxStreakThisRun);
      } else {
        setPhase('reaction');
      }
      return;
    }

    if (reply.strength === 'safe') {
      const dmg = reply.damage;
      const nextPatience = Math.max(0, patience - dmg);
      setPatience(nextPatience);
      setWittyStreak(0);
      setPatienceHit(true);
      setTimeout(() => setPatienceHit(false), 450);
      setSterlingReaction('smug');
      playChipClick();

      setReactionBanner({
        badge: `SAFE · Patience -${dmg}`,
        tone: 'border-[#60A5FA]/45 bg-[#1E3A8A]/25 text-[#BFDBFE]',
        sterlingLine: reply.interviewerReaction,
      });

      if (nextPatience <= 0) {
        setSterlingReaction('defeated');
        playWinChime();
        finalizeOutcome('hired', maxStreakThisRun);
      } else {
        setPhase('reaction');
      }
      return;
    }

    // WITTY reply
    const nextStreak = wittyStreak + 1;
    const isCombo3 = nextStreak > 0 && nextStreak % 3 === 0;
    const dmg = isCombo3 ? reply.damage * 2 : reply.damage;
    const nextPatience = Math.max(0, patience - dmg);
    const nextMaxStreak = Math.max(maxStreakThisRun, nextStreak);

    setWittyStreak(nextStreak);
    setMaxStreakThisRun(nextMaxStreak);
    setSuperCharge((c) => Math.min(2, c + 1));
    setPatience(nextPatience);
    setPatienceHit(true);
    setTimeout(() => setPatienceHit(false), 450);
    setSterlingReaction(nextPatience <= 0 ? 'defeated' : 'rattled');
    playWinChime();

    setReactionBanner({
      badge: isCombo3
        ? `WITTY x3 COMBO · DOUBLE DAMAGE -${dmg} Patience`
        : `WITTY · Patience -${dmg}`,
      tone: isCombo3
        ? 'border-[#E5B952] bg-[#D4A843]/25 text-[#FDE68A]'
        : 'border-[#34D399]/45 bg-[#34D399]/12 text-[#A7F3D0]',
      sterlingLine: reply.interviewerReaction,
    });

    if (nextPatience <= 0) {
      finalizeOutcome('hired', nextMaxStreak);
    } else {
      setPhase('reaction');
    }
  };

  const handleCounterQuestion = () => {
    if (phase !== 'choosing' || superCharge < 2) return;
    const move = COUNTER_QUESTIONS[roundNumber % COUNTER_QUESTIONS.length];
    const nextPatience = Math.max(0, patience - move.damage);

    setSuperCharge(0);
    setPatience(nextPatience);
    setPatienceHit(true);
    setTimeout(() => setPatienceHit(false), 480);
    setSterlingReaction(nextPatience <= 0 ? 'defeated' : 'rattled');
    playWinChime();

    setReactionBanner({
      badge: `SUPER MOVE · ${move.question.slice(0, 16)}... -${move.damage} Patience`,
      tone: 'border-[#E5B952] bg-[#D4A843]/25 text-[#FDE68A]',
      sterlingLine: `${move.question} — ${move.interviewerReaction}`,
    });

    if (nextPatience <= 0) {
      finalizeOutcome('hired', maxStreakThisRun);
    } else {
      setPhase('reaction');
    }
  };

  const handleNextRound = () => {
    const nextRound = roundNumber + 1;
    let queue = questionsQueue;
    if ((nextRound - 1) % queue.length === 0) {
      queue = shuffleArray(INTERVIEW_QUESTIONS);
      setQuestionsQueue(queue);
    }
    setRoundNumber(nextRound);
    startRound(nextRound, queue, difficulty);
  };

  const handleRematch = (newDiff?: DifficultyLevel) => {
    const activeDiff = newDiff ?? difficulty;
    if (newDiff) setDifficulty(newDiff);
    recordedEndRef.current = false;
    const freshQueue = shuffleArray(INTERVIEW_QUESTIONS);
    setQuestionsQueue(freshQueue);
    setConfidence(100);
    setPatience(100);
    setWittyStreak(0);
    setSuperCharge(0);
    setMaxStreakThisRun(0);
    setRoundNumber(1);
    startRound(1, freshQueue, activeDiff);
  };

  const timerRatio = Math.max(0, Math.min(1, secondsLeft / diffConfig.timerSeconds));

  const officeSubtitle =
    era === '1999'
      ? 'Apex Jackpot Pixel Cubicle (1999) · Dial-Up HR'
      : era === '2010'
        ? 'Apex Jackpot Web 2.0 Glass Suite (2010)'
        : era === '2077'
          ? 'Apex Jackpot Cyber-Neon Tower (2077)'
          : 'Apex Jackpot HQ · Verbal Interview Showdown';

  const arenaContainerClass =
    era === '1999'
      ? 'flex flex-col bg-[#C0C0C0] text-[#000000] border-2 border-outset border-white'
      : era === '2010'
        ? 'flex flex-col bg-gradient-to-b from-[#F8FAFC] to-[#E2E8F0] text-[#0F172A]'
        : era === '2077'
          ? 'flex flex-col bg-[#05030E] text-[#E0F2FE] border border-[#22D3EE]/50 shadow-[0_0_32px_rgba(34,211,238,0.25)]'
          : 'flex flex-col bg-[#0C1220] text-[#F4F1EA]';

  const headerBarClass =
    era === '1999'
      ? 'flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#808080] bg-[#000080] px-6 py-4 text-[#FFFF00]'
      : era === '2010'
        ? 'flex flex-wrap items-center justify-between gap-4 border-b border-[#CBD5E1] bg-gradient-to-b from-[#FFFFFF] to-[#E2E8F0] px-6 py-4 text-[#0F172A]'
        : era === '2077'
          ? 'flex flex-wrap items-center justify-between gap-4 border-b border-[#22D3EE]/40 bg-[#070516] px-6 py-4 text-[#E0F2FE]'
          : 'flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0A0F1A] px-6 py-4';

  return (
    <div className={arenaContainerClass}>
      {/* Top Arena Header: Rival Branding + Difficulty + Close */}
      <div className={headerBarClass}>
        <div>
          <p className="text-xs font-medium text-[#60A5FA]">
            {officeSubtitle}
          </p>
          <h3 className="font-display text-xl font-semibold">
            Barnaby vs. Sterling
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0F172A] p-1">
            {(['easy', 'normal', 'hard'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => handleRematch(lvl)}
                className={`min-h-[32px] rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  difficulty === lvl
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {INTERVIEW_DIFFICULTIES[lvl].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] rounded-md border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#E2E8F0] hover:bg-white/5 cursor-pointer"
          >
            Exit Room
          </button>
        </div>
      </div>

      {/* Dual Health Meters: Candidate CONFIDENCE & Interviewer PATIENCE */}
      <div className="grid gap-6 border-b border-white/10 bg-[#0F172A]/90 px-6 py-5 sm:grid-cols-2">
        {/* Candidate Confidence */}
        <motion.div
          animate={confidenceHit ? {x: [0, -6, 6, -4, 4, 0]} : {x: 0}}
          transition={{duration: 0.3}}
          className={`rounded-lg border p-3.5 transition-colors ${
            confidenceHit
              ? 'border-[#EF4444] bg-[#EF4444]/15'
              : 'border-white/10 bg-[#0B0F0E]/60'
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#D4A843]">
              Candidate Confidence · {candidateMood}
            </span>
            <span className="font-mono-tabular font-semibold text-[#F4F1EA]">
              {confidence} / 100
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <motion.div
              className={`h-full w-full origin-left ${
                confidence >= 65
                  ? 'bg-[#34D399]'
                  : confidence >= 30
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#EF4444]'
              }`}
              initial={false}
              animate={{scaleX: confidence / 100}}
              transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
            />
          </div>
        </motion.div>

        {/* Interviewer Patience */}
        <motion.div
          animate={patienceHit ? {x: [0, 6, -6, 4, -4, 0]} : {x: 0}}
          transition={{duration: 0.3}}
          className={`rounded-lg border p-3.5 transition-colors ${
            patienceHit
              ? 'border-[#60A5FA] bg-[#2563EB]/20'
              : 'border-white/10 bg-[#0B0F0E]/60'
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#60A5FA]">
              Interviewer Patience · Sterling
            </span>
            <span className="font-mono-tabular font-semibold text-[#F4F1EA]">
              {patience} / 100
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full w-full origin-left bg-[#3B82F6]"
              initial={false}
              animate={{scaleX: patience / 100}}
              transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
            />
          </div>
        </motion.div>
      </div>

      {/* Main Arena Body */}
      <div className="p-6 md:p-8">
        {phase === 'hired' || phase === 'rejected' ? (
          <motion.div
            initial={{opacity: 0, scale: 0.95}}
            animate={{opacity: 1, scale: 1}}
            transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
            className="mx-auto max-w-xl rounded-xl border border-white/15 bg-[#0F172A] p-8 text-center"
          >
            <div className="flex justify-center gap-6">
              <Barnaby3DAvatar
                mood={phase === 'hired' ? 'HAPPY' : 'PANICKING'}
                era={era}
                ceoOutfit={phase === 'hired' || record.ceoOutfitEnabled}
                size="lg"
              />
              <RivalInterviewerAvatar
                reaction={phase === 'hired' ? 'defeated' : 'amused'}
                era={era}
                hitFlash={false}
              />
            </div>

            <p
              className={`mt-5 font-mono-tabular text-xs font-semibold ${
                phase === 'hired' ? 'text-[#E5B952]' : 'text-[#94A3B8]'
              }`}
            >
              {phase === 'hired'
                ? 'Sterling’s Patience Hit 0 · Employee of the Month Unlocked'
                : 'Barnaby’s Confidence Hit 0 · Apex Jackpot Passed'}
            </p>
            <h4 className="mt-2 font-display text-3xl font-semibold text-[#F4F1EA]">
              {phase === 'hired' ? "YOU'RE HIRED!" : "We'll get back to you…"}
            </h4>
            <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
              {phase === 'hired'
                ? 'Barnaby dismantled Sterling in the interview room and unlocked his gold CEO Outfit back on the Union Royale casino floor.'
                : 'Sterling kept his composure this time—shake off the corporate jargon and challenge him to a rematch.'}
            </p>

            <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-white/10 py-4 text-center">
              <div>
                <dt className="text-xs text-[#94A3B8]">Wins</dt>
                <dd className="mt-1 font-mono-tabular text-xl font-semibold text-[#34D399]">
                  {record.wins}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#94A3B8]">Losses</dt>
                <dd className="mt-1 font-mono-tabular text-xl font-semibold text-[#F87171]">
                  {record.losses}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#94A3B8]">Best Witty Streak</dt>
                <dd className="mt-1 font-mono-tabular text-xl font-semibold text-[#E5B952]">
                  {record.bestStreak}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleRematch()}
                className="min-h-[44px] rounded-md bg-[#D4A843] px-6 py-2.5 text-sm font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] cursor-pointer"
              >
                Rematch
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-md border border-white/15 px-5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:bg-white/5 cursor-pointer"
              >
                {phase === 'hired' ? 'Wear CEO Outfit on Floor' : 'Return to Union Royale'}
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {/* Face-off Stage */}
            <div className="grid gap-6 md:grid-cols-12 md:items-center">
              {/* Candidate Side */}
              <div className="md:col-span-3 flex flex-col items-center rounded-xl border border-white/10 bg-[#131A17] p-4 text-center">
                <Barnaby3DAvatar
                  mood={candidateMood}
                  era={era}
                  ceoOutfit={record.ceoOutfitEnabled}
                  size="lg"
                  hitFlash={confidenceHit}
                />
                <p className="mt-2 font-display text-base font-semibold text-[#F4F1EA]">
                  Barnaby
                </p>
                <p className="font-mono-tabular text-[11px] text-[#D4A843]">
                  Mood: {candidateMood}
                </p>
                <p className="mt-1 font-mono-tabular text-[11px] text-[#9CA3AF]">
                  Witty Combo: {wittyStreak % 3}/3 · Super: {superCharge}/2
                </p>
              </div>

              {/* Center Typewriter Question & Timer */}
              <div className="md:col-span-6 rounded-xl border border-[#3B82F6]/30 bg-[#0F172A] p-5">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="font-mono-tabular">
                    Round {roundNumber} · {diffConfig.label} Mode
                  </span>
                  <span
                    className={`font-mono-tabular font-semibold ${
                      secondsLeft <= 3 && phase === 'choosing'
                        ? 'text-[#EF4444]'
                        : 'text-[#60A5FA]'
                    }`}
                  >
                    {phase === 'typing'
                      ? 'Sterling speaking...'
                      : phase === 'choosing'
                        ? `${secondsLeft}s left`
                        : 'Round Settled'}
                  </span>
                </div>

                {/* Countdown Timer Bar */}
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className={`h-full w-full origin-left ${
                      secondsLeft <= 3 ? 'bg-[#EF4444]' : 'bg-[#60A5FA]'
                    }`}
                    initial={false}
                    animate={{scaleX: phase === 'typing' ? 1 : timerRatio}}
                    transition={{duration: 0.25, ease: 'linear'}}
                  />
                </div>

                <blockquote className="mt-4 min-h-[76px] font-display text-lg leading-snug text-[#F8FAFC]">
                  “{typedQuestion}
                  {phase === 'typing' && (
                    <span className="ml-0.5 inline-block h-4 w-0.5 bg-[#60A5FA] align-middle" />
                  )}
                  ”
                </blockquote>
              </div>

              {/* Interviewer Side */}
              <div className="md:col-span-3 flex flex-col items-center rounded-xl border border-[#3B82F6]/25 bg-[#0F172A] p-4 text-center">
                <RivalInterviewerAvatar
                  reaction={sterlingReaction}
                  era={era}
                  hitFlash={patienceHit}
                />
                <p className="mt-2 font-display text-base font-semibold text-[#F8FAFC]">
                  Sterling
                </p>
                <p className="font-mono-tabular text-[11px] text-[#60A5FA]">
                  Apex Jackpot HR
                </p>
                <p className="mt-1 font-mono-tabular text-[11px] text-[#94A3B8]">
                  Record: {record.wins}W – {record.losses}L
                </p>
              </div>
            </div>

            {/* Reply Choices OR Reaction Exchange */}
            <AnimatePresence mode="wait">
              {phase === 'reaction' && reactionBanner ? (
                <motion.div
                  key="reaction-box"
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -6}}
                  transition={{duration: 0.2}}
                  className={`rounded-xl border p-5 ${reactionBanner.tone}`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-mono-tabular text-xs font-bold">
                        {reactionBanner.badge}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[#F8FAFC]">
                        {reactionBanner.sterlingLine}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleNextRound}
                      className="min-h-[42px] shrink-0 rounded-md bg-[#D4A843] px-5 py-2 text-xs font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] cursor-pointer whitespace-nowrap"
                    >
                      Next Question
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`choices-${roundNumber}`}
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  exit={{opacity: 0}}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                    <span>
                      {phase === 'typing'
                        ? 'Listen to Sterling’s question...'
                        : 'Pick Barnaby’s comeback before the timer expires:'}
                    </span>

                    {superCharge >= 2 && (
                      <motion.button
                        whileHover={{scale: 1.03}}
                        whileTap={{scale: 0.97}}
                        type="button"
                        disabled={phase !== 'choosing'}
                        onClick={handleCounterQuestion}
                        className="min-h-[36px] rounded-md border border-[#E5B952] bg-[#D4A843] px-3.5 py-1.5 font-mono-tabular text-xs font-bold text-[#0B0F0E] shadow-lg hover:bg-[#E2BA5B] disabled:opacity-45 cursor-pointer"
                      >
                        SUPER: Counter-Question (-35 Patience)
                      </motion.button>
                    )}
                  </div>

                  <div className="grid gap-3">
                    {currentReplies.map((reply, idx) => (
                      <motion.button
                        key={reply.id}
                        type="button"
                        disabled={phase !== 'choosing'}
                        whileHover={phase === 'choosing' ? {x: 3} : undefined}
                        whileTap={phase === 'choosing' ? {scale: 0.99} : undefined}
                        onClick={() => handleSelectReply(reply)}
                        className="flex w-full items-start gap-3 rounded-lg border border-white/15 bg-[#131A17] px-4 py-3.5 text-left text-sm text-[#F4F1EA] hover:border-[#D4A843]/60 hover:bg-[#19231F] disabled:cursor-not-allowed disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <span className="mt-0.5 font-mono-tabular text-xs font-semibold text-[#D4A843]">
                          0{idx + 1}.
                        </span>
                        <span className="leading-relaxed">{reply.text}</span>
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
