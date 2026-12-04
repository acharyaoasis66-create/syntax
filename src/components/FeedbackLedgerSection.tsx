import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {EraMode} from '../types/casino';
import {Barnaby3DAvatar, BARNABY_MOOD_META} from './Barnaby3DAvatar';
import {triggerMascotLine} from './MascotCommentator';
import {Tilt3DCard} from './Tilt3DCard';
import {
  buildMascotReaction,
  decodeFeedbackLedger,
  formatUnixSecondsToIST,
  getMoodFromAverage,
  numberToRoman,
  type DecodedFeedbackItem,
} from '../data/feedbackLedger';

interface FeedbackLedgerSectionProps {
  era: EraMode;
  ceoOutfit: boolean;
}

function StarRow({rating, size = 'sm'}: {rating: number; size?: 'sm' | 'lg'}) {
  const starSize = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating.toFixed(size === 'lg' ? 1 : 0)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((index) => {
        const fillPercent = Math.max(0, Math.min(1, rating - (index - 1))) * 100;
        return (
          <span key={index} className={`relative inline-block ${starSize}`}>
            <svg viewBox="0 0 20 20" className="h-full w-full text-white/15" aria-hidden="true">
              <path
                fill="currentColor"
                d="M10 1.5l2.58 5.23 5.77.84-4.17 4.07.98 5.75L10 14.68l-5.16 2.71.98-5.75L1.65 7.57l5.77-.84L10 1.5z"
              />
            </svg>
            {fillPercent > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{width: `${fillPercent}%`}}
              >
                <svg
                  viewBox="0 0 20 20"
                  className={`${starSize} text-[#D4A843]`}
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M10 1.5l2.58 5.23 5.77.84-4.17 4.07.98 5.75L10 14.68l-5.16 2.71.98-5.75L1.65 7.57l5.77-.84L10 1.5z"
                  />
                </svg>
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

function ReviewerAvatar({
  photoUrl,
  label,
}: {
  photoUrl: string;
  label: string;
}) {
  const [failed, setFailed] = useState(false);
  const initials = label
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (!photoUrl || failed) {
    return (
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#D4A843]/40 bg-[#0F3828] font-display text-sm font-semibold text-[#F4F1EA]"
        aria-label={label}
      >
        {initials || 'UR'}
      </div>
    );
  }

  return (
    <img
      src={photoUrl}
      alt={`${label} profile avatar`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-12 w-12 shrink-0 rounded-full border border-white/15 object-cover bg-[#0F3828]"
    />
  );
}

export function FeedbackLedgerSection({era, ceoOutfit}: FeedbackLedgerSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const wasVisibleRef = useRef(false);
  const archivedEntries = useMemo(() => decodeFeedbackLedger(era), [era]);
  const [customEntries, setCustomEntries] = useState<DecodedFeedbackItem[]>([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftRating, setDraftRating] = useState<number>(5);
  const [draftComment, setDraftComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const entries = useMemo(() => {
    const merged = [...customEntries, ...archivedEntries];
    return merged.sort((a, b) => b.timestamp - a.timestamp);
  }, [archivedEntries, customEntries]);

  const averageRating = useMemo(() => {
    if (entries.length === 0) return 0;
    const total = entries.reduce((sum, item) => sum + item.rating, 0);
    return total / entries.length;
  }, [entries]);

  const ledgerMood = getMoodFromAverage(averageRating);
  const moodMeta = BARNABY_MOOD_META[ledgerMood];
  const averagePercent = Math.min(100, Math.max(0, (averageRating / 5) * 100));

  const distribution = useMemo(() => {
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = entries.filter((e) => e.rating === stars).length;
      const pct = entries.length > 0 ? (count / entries.length) * 100 : 0;
      return {stars, roman: numberToRoman(stars), count, pct};
    });
  }, [entries]);

  const moodSummaryLine =
    ledgerMood === 'HAPPY'
      ? `Average ${averageRating.toFixed(1)}/5! Four stars or higher keeps me grinning under the velvet lights.`
      : ledgerMood === 'NEUTRAL'
        ? `Average ${averageRating.toFixed(1)}/5—right between 3 and 4. Polite applause from the pit, not quite a standing ovation.`
        : `Average ${averageRating.toFixed(1)}/5... dipping under 3 stars makes this owl's feathers droop.`;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (obsEntries) => {
        const isIntersecting = obsEntries[0]?.isIntersecting ?? false;
        if (isIntersecting && !wasVisibleRef.current) {
          wasVisibleRef.current = true;
          if (window.scrollY > 120) {
            triggerMascotLine(moodSummaryLine, true, ledgerMood);
          }
        } else if (!isIntersecting) {
          wasVisibleRef.current = false;
        }
      },
      {threshold: 0.25}
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ledgerMood, moodSummaryLine]);

  const barFillColor =
    ledgerMood === 'HAPPY'
      ? 'bg-[#34D399]'
      : ledgerMood === 'NEUTRAL'
        ? 'bg-[#F59E0B]'
        : 'bg-[#60A5FA]';

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftComment.trim();
    if (cleaned.length < 4) {
      setFormError('Write at least a few words for Barnaby to read.');
      return;
    }
    setFormError(null);
    const nowSeconds = Math.floor(Date.now() / 1000);
    const reaction = buildMascotReaction(draftRating, cleaned, era);
    const newItem: DecodedFeedbackItem = {
      id: `custom-${nowSeconds}-${Math.random().toString(36).slice(2, 6)}`,
      romanRating: numberToRoman(draftRating),
      rating: draftRating,
      timestamp: nowSeconds,
      istDate: formatUnixSecondsToIST(nowSeconds),
      photoUrl: '',
      reviewerLabel: 'Student Reviewer (Live)',
      comment: cleaned,
      wasReversed: false,
      mascotReaction: reaction,
      isUserAdded: true,
    };

    const nextEntries = [newItem, ...entries];
    const nextAvg = nextEntries.reduce((s, item) => s + item.rating, 0) / nextEntries.length;
    const nextMood = getMoodFromAverage(nextAvg);

    setCustomEntries((prev) => [newItem, ...prev]);
    setDraftComment('');
    setComposerOpen(false);
    triggerMascotLine(reaction, true, nextMood);
  };

  const handleInspectCard = (item: DecodedFeedbackItem) => {
    triggerMascotLine(item.mascotReaction, true, ledgerMood);
  };

  return (
    <section
      ref={sectionRef}
      id="feedback"
      className="mx-auto max-w-7xl px-6 py-14 lg:px-10"
      aria-labelledby="feedback-heading"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#D4A843]">
            Decoded Archive · Roman Stars, IST Timestamps & Base64 Avatars
          </p>
          <h2
            id="feedback-heading"
            className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F4F1EA]"
          >
            The Feedback Ledger
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {customEntries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setCustomEntries([]);
                triggerMascotLine(
                  'Archive restored to the original five decoded reviews.',
                  true,
                  getMoodFromAverage(
                    archivedEntries.reduce((s, it) => s + it.rating, 0) / archivedEntries.length
                  )
                );
              }}
              className="min-h-[40px] rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#C7C3B8] hover:border-white/35 hover:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Reset Archive
            </button>
          )}
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="min-h-[40px] rounded-md bg-[#D4A843] px-4 py-2 text-xs font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {composerOpen ? 'Close Review Form' : 'Add Feedback'}
          </button>
        </div>
      </div>

      {/* Collapsible Live Review Form to test 4+ Happy / 3-4 Neutral / <3 Sad */}
      <AnimatePresence initial={false}>
        {composerOpen && (
          <motion.form
            initial={{opacity: 0, y: -6}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
            onSubmit={handleSubmitReview}
            className="feedback-panel mt-6 rounded-xl border border-white/10 bg-[#131A17] p-6"
          >
            <div className="grid gap-4 md:grid-cols-12 md:items-end">
              <div className="md:col-span-4">
                <label className="block text-xs font-medium text-[#C7C3B8]">
                  Star Rating (Roman Numeral)
                </label>
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraftRating(val)}
                      className={`min-h-[38px] flex-1 rounded-md border px-2 py-1.5 font-mono-tabular text-xs font-semibold transition-colors cursor-pointer ${
                        draftRating === val
                          ? 'border-[#D4A843] bg-[#D4A843] text-[#0B0F0E]'
                          : 'border-white/15 bg-[#0B0F0E] text-[#C7C3B8] hover:border-white/35'
                      }`}
                    >
                      {numberToRoman(val)} ({val}★)
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-6">
                <label
                  htmlFor="feedback-comment-input"
                  className="block text-xs font-medium text-[#C7C3B8]"
                >
                  Your Comment
                </label>
                <input
                  id="feedback-comment-input"
                  type="text"
                  maxLength={140}
                  value={draftComment}
                  onChange={(e) => setDraftComment(e.target.value)}
                  placeholder="Share how your casino night hand went..."
                  className="mt-2 w-full min-h-[38px] rounded-md border border-white/15 bg-[#0B0F0E] px-3.5 py-2 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:border-[#D4A843] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full min-h-[38px] rounded-md bg-[#D4A843] px-4 py-2 text-xs font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Post Review
                </button>
              </div>
            </div>
            {formError && (
              <p role="alert" className="mt-2 text-xs text-[#EF4444]">
                {formError}
              </p>
            )}
          </motion.form>
        )}
      </AnimatePresence>

      {/* Average Rating Bar + Barnaby Mood Summary */}
      <div className="feedback-panel mt-6 grid gap-8 rounded-xl border border-white/10 bg-[#131A17] p-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="font-mono-tabular text-4xl font-semibold text-[#F4F1EA]">
                {averageRating.toFixed(1)}
              </span>
              <div>
                <StarRow rating={averageRating} size="lg" />
                <p className="mt-1 font-mono-tabular text-xs text-[#9CA3AF]">
                  Average across {entries.length} reviews · 5.0 max
                </p>
              </div>
            </div>

            <div className="text-right font-mono-tabular text-xs text-[#9CA3AF]">
              4.0+ Happy · 3.0–3.99 Neutral · &lt;3.0 Sad
            </div>
          </div>

          {/* Custom Hand-Built Average Rating Bar (No chart libraries) */}
          <div>
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                className={`h-full w-full origin-left ${barFillColor}`}
                initial={false}
                animate={{scaleX: averagePercent / 100}}
                transition={{duration: 0.4, ease: [0.16, 1, 0.3, 1]}}
              />
              {/* 3.0 (60%) and 4.0 (80%) threshold markers */}
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-[60%] w-0.5 bg-[#0B0F0E]/80"
                title="3.0 Neutral threshold"
              />
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-[80%] w-0.5 bg-[#0B0F0E]/80"
                title="4.0 Happy threshold"
              />
            </div>

            <div className="mt-2 flex justify-between font-mono-tabular text-[11px] text-[#9CA3AF]">
              <span>0.0 (Sad)</span>
              <span>3.0 (Neutral)</span>
              <span>4.0 (Happy)</span>
              <span>5.0</span>
            </div>
          </div>

          {/* Custom Hand-Built Star Breakdown Bars */}
          <div className="grid grid-cols-5 gap-3 pt-1">
            {distribution.map((row) => (
              <div key={row.stars} className="space-y-1">
                <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#C7C3B8]">
                  <span>{row.roman}★</span>
                  <span>{row.count}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full w-full origin-left bg-[#D4A843]"
                    initial={false}
                    animate={{scaleX: row.pct / 100}}
                    transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Barnaby Reacting to the Average */}
        <div className="lg:col-span-5 flex items-center gap-5 border-t border-white/10 pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <Barnaby3DAvatar
            mood={ledgerMood}
            era={era}
            ceoOutfit={ceoOutfit}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-display text-base font-semibold text-[#F4F1EA]">
                Barnaby’s Mood:
              </span>
              <span className={`font-mono-tabular text-xs font-semibold ${moodMeta.colorClass}`}>
                {moodMeta.label}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#C7C3B8]">{moodSummaryLine}</p>
            <button
              type="button"
              onClick={() => triggerMascotLine(moodSummaryLine, true, ledgerMood)}
              className="mt-3 text-xs font-medium text-[#D4A843] hover:underline cursor-pointer"
            >
              Sync floating Barnaby to ledger mood
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Cards — Newest First */}
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {entries.map((item) => (
          <Tilt3DCard key={item.id} maxTilt={4} className="rounded-xl">
            <article
              onClick={() => handleInspectCard(item)}
              className="flex h-full cursor-pointer flex-col justify-between rounded-xl border border-white/10 bg-[#131A17] p-6 hover:border-[#D4A843]/40 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ReviewerAvatar photoUrl={item.photoUrl} label={item.reviewerLabel} />
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-semibold text-[#F4F1EA]">
                        {item.reviewerLabel}
                      </h3>
                      <p className="mt-0.5 font-mono-tabular text-[11px] text-[#9CA3AF]">
                        {item.istDate}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Unboxed Roman Numeral + Stars Metadata */}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                  <StarRow rating={item.rating} />
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[#D4A843]">
                    {item.romanRating} / V
                  </span>
                  {item.wasReversed && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Un-reversed</span>
                    </>
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#F4F1EA]">
                  “{item.comment}”
                </p>
              </div>

              {/* Barnaby's Reaction to this Specific Card */}
              <div className="mt-5 border-t border-white/10 pt-3.5 text-xs leading-relaxed text-[#C7C3B8]">
                <span className="font-semibold text-[#D4A843]">Barnaby: </span>
                <span>{item.mascotReaction}</span>
              </div>
            </article>
          </Tilt3DCard>
        ))}
      </div>
    </section>
  );
}
