import {motion} from 'motion/react';
import type {EraMode} from '../types/casino';

export type SterlingReaction = 'smug' | 'rattled' | 'amused' | 'defeated';

interface RivalInterviewerAvatarProps {
  reaction: SterlingReaction;
  hitFlash: boolean;
  era?: EraMode;
}

export function RivalInterviewerAvatar({
  reaction,
  hitFlash,
  era = 'now',
}: RivalInterviewerAvatarProps) {
  const isRattled = reaction === 'rattled' || reaction === 'defeated';
  const is1999 = era === '1999';
  const is2010 = era === '2010';
  const is2077 = era === '2077';

  return (
    <div className="relative h-24 w-24 shrink-0" style={{perspective: '480px'}}>
      <motion.div
        animate={
          hitFlash
            ? {
                x: [0, -7, 7, -5, 5, 0],
                rotateY: [-10, -24, -4, -14],
              }
            : {
                x: 0,
                rotateY: isRattled ? -16 : -8,
                rotateX: isRattled ? -6 : 4,
              }
        }
        whileHover={is1999 ? undefined : {scale: 1.06, rotateY: -18, rotateX: 6}}
        transition={{duration: 0.36, ease: [0.16, 1, 0.3, 1]}}
        style={{transformStyle: 'preserve-3d'}}
        className="relative h-full w-full"
      >
        <motion.div
          animate={
            is1999 || hitFlash
              ? undefined
              : {
                  rotateY: [4, -4, 4],
                  y: [0, -2, 0],
                }
          }
          transition={{repeat: Infinity, duration: 4.6, ease: 'easeInOut'}}
          style={{transformStyle: 'preserve-3d'}}
          className="relative h-full w-full"
        >
        {!is1999 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full"
            style={{
              background: is2077
                ? 'radial-gradient(circle at 50% 35%, rgba(217,70,239,0.42), rgba(15,23,42,0.1) 75%)'
                : isRattled
                  ? 'radial-gradient(circle at 50% 35%, rgba(239,68,68,0.38), rgba(15,23,42,0.1) 75%)'
                  : 'radial-gradient(circle at 50% 35%, rgba(59,130,246,0.34), rgba(15,23,42,0.1) 75%)',
              transform: 'translateZ(-12px)',
            }}
          />
        )}

        {is1999 ? (
          <div className="h-full w-full border-2 border-outset border-white bg-[#000080] p-0.5">
            <svg
              viewBox="0 0 16 16"
              shapeRendering="crispEdges"
              className="h-full w-full"
              aria-label="Pixelated Sterling HR Director"
            >
              <rect x="0" y="0" width="16" height="16" fill="#008080" />
              <rect x="3" y="1" width="2" height="2" fill="#808080" />
              <rect x="11" y="1" width="2" height="2" fill="#808080" />
              <rect x="3" y="2" width="10" height="8" fill="#C0C0C0" />
              <rect x="2" y="10" width="12" height="6" fill="#000080" />
              <rect x="7" y="10" width="2" height="5" fill="#00FFFF" />
              {/* Pixel glasses */}
              <rect x="4" y="4" width="3" height="2" fill="#FFFFFF" />
              <rect x="9" y="4" width="3" height="2" fill="#FFFFFF" />
              <rect x="7" y="4" width="2" height="1" fill="#000000" />
              <rect x="5" y="5" width="1" height="1" fill="#000000" />
              <rect x="10" y="5" width="1" height="1" fill="#000000" />
              <rect x="6" y="8" width="4" height="1" fill={isRattled ? '#FF0000' : '#000000'} />
            </svg>
          </div>
        ) : (
          <svg
            viewBox="0 0 96 96"
            className={`relative h-full w-full ${
              is2077
                ? 'drop-shadow-[0_0_14px_rgba(217,70,239,0.65)] opacity-90'
                : 'drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]'
            }`}
            style={{transform: 'translateZ(6px)'}}
            aria-label="Sterling, HR Director at Apex Jackpot"
          >
            <defs>
              <radialGradient id={`sterlingHead-${era}`} cx="42%" cy="32%" r="68%">
                {is2077 ? (
                  <>
                    <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.85" />
                    <stop offset="62%" stopColor="#1E3A8A" stopOpacity="0.82" />
                    <stop offset="100%" stopColor="#0F172A" stopOpacity="0.92" />
                  </>
                ) : (
                  <>
                    <stop offset="0%" stopColor="#94A3B8" />
                    <stop offset="62%" stopColor="#475569" />
                    <stop offset="100%" stopColor="#1E293B" />
                  </>
                )}
              </radialGradient>
              <linearGradient id={`sterlingSuit-${era}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={is2077 ? '#701A75' : '#1E3A8A'} />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
            </defs>

            <polygon points="24,28 17,9 37,20" fill="#334155" stroke={is2077 ? '#22D3EE' : '#60A5FA'} strokeWidth="1.5" />
            <polygon points="72,28 79,9 59,20" fill="#334155" stroke={is2077 ? '#22D3EE' : '#60A5FA'} strokeWidth="1.5" />

            <path
              d="M18 86 Q22 62 48 62 Q74 62 78 86 Z"
              fill={`url(#sterlingSuit-${era})`}
              stroke={is2077 ? '#D946EF' : '#60A5FA'}
              strokeWidth="1.4"
            />
            <polygon points="48,62 39,72 48,79 57,72" fill="#F8FAFC" />
            <polygon points="48,67 44,75 48,88 52,75" fill={is2077 ? '#22D3EE' : '#2563EB'} />

            <ellipse
              cx="48"
              cy="42"
              rx="24"
              ry="23"
              fill={`url(#sterlingHead-${era})`}
              stroke={is2077 ? '#22D3EE' : '#94A3B8'}
              strokeWidth="1.5"
            />
            <ellipse cx="48" cy="49" rx="13" ry="9" fill={is2077 ? '#A5F3FC' : '#CBD5E1'} opacity="0.88" />

            {is2010 && (
              <path d="M26 38 Q48 16 70 38 Q48 28 26 38 Z" fill="rgba(255,255,255,0.42)" />
            )}

            {is2077 && (
              <rect
                x="25"
                y="31"
                width="46"
                height="12"
                rx="3"
                fill="rgba(217,70,239,0.28)"
                stroke="#22D3EE"
                strokeWidth="1.8"
              />
            )}

            {!is2077 && (
              <>
                <rect x="27" y="32" width="17" height="10" rx="2" fill="rgba(15,23,42,0.35)" stroke="#E2E8F0" strokeWidth="1.8" />
                <rect x="52" y="32" width="17" height="10" rx="2" fill="rgba(15,23,42,0.35)" stroke="#E2E8F0" strokeWidth="1.8" />
                <line x1="44" y1="36" x2="52" y2="36" stroke="#E2E8F0" strokeWidth="1.8" />
              </>
            )}

            <circle cx="35.5" cy="37" r="2.6" fill={is2077 ? '#22D3EE' : '#0F172A'} />
            <circle cx="60.5" cy="37" r="2.6" fill={is2077 ? '#22D3EE' : '#0F172A'} />

            {isRattled ? (
              <>
                <path d="M27 29 L43 32" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M69 29 L53 32" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d="M27 30 Q35 27 43 30" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M53 30 Q61 27 69 30" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
              </>
            )}

            <polygon points="48,46 44,42 52,42" fill="#0F172A" />
            {reaction === 'defeated' ? (
              <ellipse cx="48" cy="54" rx="4.5" ry="3" fill="#0F172A" />
            ) : reaction === 'rattled' ? (
              <path d="M40 55 Q48 51 56 55" fill="none" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
            ) : (
              <path d="M40 52 Q48 57 57 51" fill="none" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
            )}
          </svg>
        )}
        </motion.div>
      </motion.div>
    </div>
  );
}
