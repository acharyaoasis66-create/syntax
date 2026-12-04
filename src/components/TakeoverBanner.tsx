import {motion} from 'motion/react';
import type {EraMode} from '../types/casino';
import {RivalInterviewerAvatar} from './RivalInterviewerAvatar';

interface TakeoverBannerProps {
  era: EraMode;
  phase: 'breaking' | 'taken';
}

export function TakeoverBanner({era, phase}: TakeoverBannerProps) {
  return (
    <>
      {/* Subtle Shattered Crack Overlay in Corners during Hostile Takeover */}
      <motion.div
        aria-hidden="true"
        initial={{opacity: 0}}
        animate={{opacity: phase === 'breaking' ? 0.65 : 0.45}}
        exit={{opacity: 0}}
        transition={{duration: 0.8}}
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      >
        <svg
          viewBox="0 0 1200 700"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            d="M0,120 L130,155 L210,115 L310,185 L275,250"
            fill="none"
            stroke="rgba(96, 165, 250, 0.48)"
            strokeWidth="2"
          />
          <path
            d="M1200,90 L1060,140 L990,110 L890,195 L930,270"
            fill="none"
            stroke="rgba(96, 165, 250, 0.48)"
            strokeWidth="2"
          />
          <path
            d="M130,155 L165,245 L110,305"
            fill="none"
            stroke="rgba(226, 232, 240, 0.3)"
            strokeWidth="1.2"
          />
          <path
            d="M1060,140 L1020,235 L1085,310"
            fill="none"
            stroke="rgba(226, 232, 240, 0.3)"
            strokeWidth="1.2"
          />
        </svg>
      </motion.div>

      {/* Apex Jackpot Corporate Takeover Banner */}
      <motion.section
        aria-label="Apex Jackpot Hostile Takeover Notice"
        initial={{opacity: 0, y: -32, scale: 0.98}}
        animate={{opacity: 1, y: 0, scale: 1}}
        exit={{opacity: 0, y: -32, scale: 0.96}}
        transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
        className="relative z-30 mx-auto mt-5 max-w-7xl px-6 lg:px-10"
      >
        <div className="overflow-hidden rounded-xl border-2 border-[#3B82F6] bg-gradient-to-r from-[#091529] via-[#0F2142] to-[#0A1324] p-5 sm:p-6 shadow-[0_18px_50px_rgba(37,99,235,0.35)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start sm:items-center gap-4">
              <div className="shrink-0 rounded-xl border border-[#60A5FA]/40 bg-[#07101F]/80 p-1.5">
                <RivalInterviewerAvatar reaction="smug" era={era} hitFlash={false} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#2563EB] px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold tracking-wider text-white">
                    APEX JACKPOT · NEW MANAGEMENT
                  </span>
                  <span className="font-mono-tabular text-xs font-medium text-[#93C5FD]">
                    HR Director Sterling
                  </span>
                </div>

                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC]">
                  Don&apos;t worry, we fixed it.
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                  Out with dusty owls, crooked emerald felt, and discount brass monocles.
                  Apex Jackpot has upgraded Union Royale to cold corporate efficiency—no
                  feathers, zero whimsy.
                </p>
              </div>
            </div>

            <div className="shrink-0 rounded-lg border border-[#60A5FA]/35 bg-[#07101F]/85 px-4 py-3 text-left sm:text-right">
              <p className="font-mono-tabular text-[11px] font-semibold tracking-wider text-[#60A5FA]">
                COMPLIANCE REPORT
              </p>
              <p className="mt-1 text-xs font-medium text-[#E2E8F0]">
                Barnaby secured in containment.
              </p>
              <p className="mt-0.5 font-mono-tabular text-[11px] text-[#94A3B8]">
                Listen closely to the cage...
              </p>
            </div>
          </div>
        </div>
      </motion.section>
    </>
  );
}
