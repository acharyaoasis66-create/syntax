import {AnimatePresence, motion} from 'motion/react';
import type {EraMode} from '../types/casino';

export type BarnabyMood =
  | 'HAPPY'
  | 'BORED'
  | 'MISSED YOU'
  | 'ANNOYED'
  | 'NEUTRAL'
  | 'SAD'
  | 'SCARED'
  | 'SMUG'
  | 'CONFIDENT'
  | 'NERVOUS'
  | 'PANICKING';

export const BARNABY_MOOD_META: Record<
  BarnabyMood,
  {label: string; colorClass: string; tiltX: number; tiltY: number}
> = {
  HAPPY: {
    label: 'HAPPY',
    colorClass: 'text-[#34D399]',
    tiltX: 4,
    tiltY: -6,
  },
  BORED: {
    label: 'BORED',
    colorClass: 'text-[#9CA3AF]',
    tiltX: -10,
    tiltY: -18,
  },
  'MISSED YOU': {
    label: 'MISSED YOU',
    colorClass: 'text-[#E5B952]',
    tiltX: 6,
    tiltY: 10,
  },
  ANNOYED: {
    label: 'ANNOYED',
    colorClass: 'text-[#F87171]',
    tiltX: -8,
    tiltY: 16,
  },
  NEUTRAL: {
    label: 'NEUTRAL',
    colorClass: 'text-[#F59E0B]',
    tiltX: 1,
    tiltY: 4,
  },
  SAD: {
    label: 'SAD',
    colorClass: 'text-[#60A5FA]',
    tiltX: -14,
    tiltY: -12,
  },
  SCARED: {
    label: 'SCARED',
    colorClass: 'text-[#F87171]',
    tiltX: -14,
    tiltY: 8,
  },
  SMUG: {
    label: 'SMUG',
    colorClass: 'text-[#C084FC]',
    tiltX: 7,
    tiltY: -16,
  },
  CONFIDENT: {
    label: 'CONFIDENT',
    colorClass: 'text-[#34D399]',
    tiltX: 5,
    tiltY: 10,
  },
  NERVOUS: {
    label: 'NERVOUS',
    colorClass: 'text-[#F59E0B]',
    tiltX: -5,
    tiltY: -10,
  },
  PANICKING: {
    label: 'PANICKING',
    colorClass: 'text-[#EF4444]',
    tiltX: -12,
    tiltY: 16,
  },
};

interface Barnaby3DAvatarProps {
  mood: BarnabyMood;
  era?: EraMode;
  ceoOutfit?: boolean;
  bouncerOutfit?: boolean;
  size?: 'sm' | 'lg';
  hitFlash?: boolean;
}

function PixelBarnaby1999({
  mood,
  ceoOutfit,
  bouncerOutfit,
}: {
  mood: BarnabyMood;
  ceoOutfit: boolean;
  bouncerOutfit: boolean;
}) {
  const isAngry = mood === 'ANNOYED' || mood === 'PANICKING';
  const isBored = mood === 'BORED';
  const isSad = mood === 'SAD';
  const isScared = mood === 'SCARED';
  const isSmug = mood === 'SMUG';
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="relative h-full w-full"
      aria-hidden="true"
    >
      {/* Background tile */}
      <rect x="0" y="0" width="16" height="16" fill={isScared ? '#550000' : '#000080'} />
      {/* Crown if CEO */}
      {ceoOutfit && (
        <>
          <rect x="5" y="0" width="1" height="1" fill="#FFFF00" />
          <rect x="7" y="0" width="2" height="1" fill="#FFFF00" />
          <rect x="10" y="0" width="1" height="1" fill="#FFFF00" />
          <rect x="5" y="1" width="6" height="1" fill="#FFFF00" />
        </>
      )}
      {/* Horn tufts */}
      <rect x="2" y="1" width="2" height="2" fill="#8B5A2B" />
      <rect x="12" y="1" width="2" height="2" fill="#8B5A2B" />
      {/* Head & Body */}
      <rect x="3" y="2" width="10" height="8" fill="#8B5A2B" />
      <rect x="2" y="4" width="12" height="6" fill="#A06B38" />
      <rect
        x="3"
        y="10"
        width="10"
        height="5"
        fill={bouncerOutfit ? '#111111' : ceoOutfit ? '#333333' : '#008000'}
      />
      {/* Eyes */}
      <rect x="4" y={isScared ? 3 : 4} width="3" height={isScared ? 4 : 3} fill="#FFFFFF" />
      <rect x="9" y={isScared ? 3 : 4} width="3" height={isScared ? 4 : 3} fill="#FFFFFF" />
      {isBored && (
        <>
          <rect x="4" y="4" width="3" height="1" fill="#5A3A1B" />
          <rect x="9" y="4" width="3" height="1" fill="#5A3A1B" />
        </>
      )}
      {isSmug && (
        <>
          <rect x="4" y="3" width="3" height="1" fill="#FF00FF" />
          <rect x="9" y="4" width="3" height="1" fill="#5A3A1B" />
        </>
      )}
      {isAngry && (
        <>
          <rect x="4" y="3" width="3" height="1" fill="#FF0000" />
          <rect x="9" y="3" width="3" height="1" fill="#FF0000" />
        </>
      )}
      {(isSad || isScared) && (
        <>
          <rect x="4" y="3" width="2" height="1" fill="#00FFFF" />
          <rect x="10" y="3" width="2" height="1" fill="#00FFFF" />
          <rect x="4" y="7" width="1" height="2" fill="#00FFFF" />
        </>
      )}
      <rect x={isSmug ? 4 : 5} y="5" width="1" height="1" fill="#000000" />
      <rect x={isSmug ? 9 : 10} y="5" width="1" height="1" fill="#000000" />
      {bouncerOutfit ? (
        <>
          <rect x="3" y="4" width="5" height="3" fill="#000000" />
          <rect x="8" y="4" width="5" height="3" fill="#000000" />
          <rect x="7" y="4" width="2" height="1" fill="#C0C0C0" />
          <rect x="4" y="5" width="1" height="1" fill="#FFFFFF" />
          <rect x="10" y="5" width="1" height="1" fill="#FFFFFF" />
        </>
      ) : (
        <>
          {/* Pixel Yellow Monocle */}
          <rect x="9" y="3" width="4" height="1" fill="#FFFF00" />
          <rect x="9" y="7" width="4" height="1" fill="#FFFF00" />
          <rect x="12" y="4" width="1" height="3" fill="#FFFF00" />
        </>
      )}
      {/* Beak */}
      <rect x="7" y="7" width="2" height="2" fill="#FFFF00" />
      {/* Bowtie */}
      <rect x="5" y="10" width="2" height="2" fill="#00FF00" />
      <rect x="9" y="10" width="2" height="2" fill="#00FF00" />
      <rect x="7" y="10" width="2" height="2" fill="#FFFF00" />
    </svg>
  );
}

export function Barnaby3DAvatar({
  mood,
  era = 'now',
  ceoOutfit = false,
  bouncerOutfit = false,
  size = 'sm',
  hitFlash = false,
}: Barnaby3DAvatarProps) {
  const isBored = mood === 'BORED';
  const isMissed = mood === 'MISSED YOU';
  const isAnnoyed = mood === 'ANNOYED';
  const isNeutral = mood === 'NEUTRAL';
  const isSad = mood === 'SAD';
  const isScared = mood === 'SCARED';
  const isSmug = mood === 'SMUG';
  const isHappy = mood === 'HAPPY' || mood === 'CONFIDENT';
  const isNervous = mood === 'NERVOUS';
  const isPanicking = mood === 'PANICKING';

  const is1999 = era === '1999';
  const is2010 = era === '2010';
  const is2077 = era === '2077';

  const auraGradient = is2077
    ? 'radial-gradient(circle at 50% 35%, rgba(34,211,238,0.45), rgba(217,70,239,0.18) 72%)'
    : is2010
      ? 'radial-gradient(circle at 50% 30%, rgba(96,165,250,0.45), rgba(255,255,255,0.2) 72%)'
      : isAnnoyed || isPanicking || isScared
        ? 'radial-gradient(circle at 50% 35%, rgba(239,68,68,0.42), rgba(19,26,23,0.1) 72%)'
        : isSmug
          ? 'radial-gradient(circle at 50% 35%, rgba(192,132,252,0.38), rgba(19,26,23,0.1) 72%)'
          : isSad
            ? 'radial-gradient(circle at 50% 35%, rgba(96,165,250,0.34), rgba(19,26,23,0.1) 72%)'
            : isMissed || ceoOutfit
              ? 'radial-gradient(circle at 50% 35%, rgba(229,185,82,0.4), rgba(19,26,23,0.1) 72%)'
              : isNeutral || isNervous
                ? 'radial-gradient(circle at 50% 35%, rgba(245,158,11,0.3), rgba(19,26,23,0.1) 72%)'
                : isBored
                  ? 'radial-gradient(circle at 50% 35%, rgba(148,163,184,0.22), rgba(19,26,23,0.1) 72%)'
                  : 'radial-gradient(circle at 50% 35%, rgba(52,211,153,0.3), rgba(19,26,23,0.1) 72%)';

  const dims = size === 'lg' ? 'h-24 w-24' : 'h-14 w-14 sm:h-16 sm:w-16';

  return (
    <div className={`relative shrink-0 ${dims}`} style={{perspective: '440px'}}>
      <AnimatePresence mode="wait">
        <motion.div
          key={`${era}-${mood}-${ceoOutfit ? 'ceo' : 'std'}`}
          initial={{opacity: 0, rotateY: -165, scale: 0.72, y: 6}}
          animate={
            hitFlash
              ? {
                  opacity: 1,
                  x: [0, -7, 7, -4, 4, 0],
                  rotateY: [10, 22, 2, 12],
                  scale: 1,
                }
              : {
                  opacity: 1,
                  x: 0,
                  rotateY: BARNABY_MOOD_META[mood].tiltY,
                  rotateX: BARNABY_MOOD_META[mood].tiltX,
                  scale: 1,
                  y: 0,
                }
          }
          exit={{opacity: 0, rotateY: 165, scale: 0.72, y: -4}}
          whileHover={is1999 ? undefined : {scale: 1.07, rotateY: 14, rotateX: 6}}
          transition={{duration: 0.42, ease: [0.16, 1, 0.3, 1]}}
          style={{transformStyle: 'preserve-3d'}}
          className="relative h-full w-full"
        >
          <motion.div
            animate={
              is1999 || hitFlash
                ? undefined
                : isScared
                  ? {
                      x: [-1.8, 1.8, -1.4, 1.4, 0],
                      rotateY: [-4, 10, -4],
                      y: [0, 1.5, 0],
                    }
                  : {
                      rotateY: [-5, 5, -5],
                      y: [0, -2.5, 0],
                    }
            }
            transition={{
              repeat: Infinity,
              duration: isScared ? 0.38 : 4.2,
              ease: 'easeInOut',
            }}
            style={{transformStyle: 'preserve-3d'}}
            className="relative h-full w-full"
          >
          {!is1999 && (
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full"
              style={{
                background: auraGradient,
                transform: 'translateZ(-12px)',
              }}
            />
          )}

          {is1999 ? (
            <div
              className="h-full w-full border-2 border-outset border-white bg-[#000080] p-0.5"
              style={{transform: 'translateZ(4px)'}}
            >
              <PixelBarnaby1999
                mood={mood}
                ceoOutfit={ceoOutfit}
                bouncerOutfit={bouncerOutfit}
              />
            </div>
          ) : (
            <svg
              viewBox="0 0 80 80"
              className={`relative h-full w-full ${
                is2077
                  ? 'drop-shadow-[0_0_12px_rgba(34,211,238,0.7)] opacity-90'
                  : is2010
                    ? 'drop-shadow-[0_8px_12px_rgba(37,99,235,0.35)]'
                    : 'drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]'
              }`}
              style={{transform: 'translateZ(4px)'}}
              aria-hidden="true"
            >
              <defs>
                <radialGradient id={`owlFace-${era}-${mood}`} cx="40%" cy="30%" r="68%">
                  {is2077 ? (
                    <>
                      <stop offset="0%" stopColor="#0E7490" stopOpacity="0.9" />
                      <stop offset="65%" stopColor="#164E63" stopOpacity="0.82" />
                      <stop offset="100%" stopColor="#083344" stopOpacity="0.9" />
                    </>
                  ) : is2010 ? (
                    <>
                      <stop offset="0%" stopColor="#926C5B" />
                      <stop offset="65%" stopColor="#5C4033" />
                      <stop offset="100%" stopColor="#3B261E" />
                    </>
                  ) : (
                    <>
                      <stop offset="0%" stopColor={isAnnoyed ? '#684444' : '#63504D'} />
                      <stop offset="65%" stopColor="#3B2F2F" />
                      <stop offset="100%" stopColor="#221B1B" />
                    </>
                  )}
                </radialGradient>
                <linearGradient id={`owlVest-${era}-${mood}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  {is2077 ? (
                    <>
                      <stop offset="0%" stopColor="#D946EF" />
                      <stop offset="100%" stopColor="#4C1D95" />
                    </>
                  ) : is2010 ? (
                    <>
                      <stop offset="0%" stopColor="#38BDF8" />
                      <stop offset="100%" stopColor="#0284C7" />
                    </>
                  ) : (
                    <>
                      <stop offset="0%" stopColor={ceoOutfit ? '#27272A' : '#146C43'} />
                      <stop offset="100%" stopColor={ceoOutfit ? '#09090B' : '#0A3622'} />
                    </>
                  )}
                </linearGradient>
              </defs>

              {/* Horn Tufts */}
              <path
                d={
                  isMissed || isPanicking
                    ? 'M18 22 L9 5 L29 16 Z'
                    : isAnnoyed || isSad
                      ? 'M20 24 L13 15 L30 18 Z'
                      : 'M18 23 L12 10 L29 17 Z'
                }
                fill={is2077 ? '#083344' : '#2B2121'}
                stroke={is2077 ? '#22D3EE' : is2010 ? '#93C5FD' : '#D4A843'}
                strokeWidth="1.4"
              />
              <path
                d={
                  isMissed || isPanicking
                    ? 'M62 22 L71 5 L51 16 Z'
                    : isAnnoyed || isSad
                      ? 'M60 24 L67 15 L50 18 Z'
                      : 'M62 23 L68 10 L51 17 Z'
                }
                fill={is2077 ? '#083344' : '#2B2121'}
                stroke={is2077 ? '#22D3EE' : is2010 ? '#93C5FD' : '#D4A843'}
                strokeWidth="1.4"
              />

              {/* Sculpted Owl Body */}
              <ellipse
                cx="40"
                cy="47"
                rx="24"
                ry="24"
                fill={`url(#owlFace-${era}-${mood})`}
                stroke={is2077 ? '#22D3EE' : is2010 ? '#FFFFFF' : '#D4A843'}
                strokeWidth="1.6"
              />

              {/* Waistcoat */}
              <path
                d="M23 51 Q40 69 57 51 L54 67 Q40 72 26 67 Z"
                fill={`url(#owlVest-${era}-${mood})`}
              />
              {ceoOutfit && (
                <>
                  <polygon points="31,51 40,62 34,66 25,54" fill="#3F3F46" stroke="#D4A843" strokeWidth="0.9" />
                  <polygon points="49,51 40,62 46,66 55,54" fill="#3F3F46" stroke="#D4A843" strokeWidth="0.9" />
                  <circle cx="51" cy="59" r="2.2" fill="#E5B952" />
                </>
              )}

              {/* Facial Disc */}
              <ellipse
                cx="40"
                cy="32"
                rx="20"
                ry="16"
                fill={is2077 ? '#155E75' : is2010 ? '#785546' : '#4E3F3D'}
              />

              {/* 2010 Glossy Web 2.0 Glass Reflection Dome */}
              {is2010 && (
                <path
                  d="M19 32 Q40 13 61 32 Q40 24 19 32 Z"
                  fill="rgba(255,255,255,0.42)"
                />
              )}

              {/* 2077 Hologram Scanlines */}
              {is2077 && (
                <g opacity="0.35">
                  <line x1="16" y1="26" x2="64" y2="26" stroke="#67E8F9" strokeWidth="0.9" />
                  <line x1="16" y1="34" x2="64" y2="34" stroke="#67E8F9" strokeWidth="0.9" />
                  <line x1="16" y1="42" x2="64" y2="42" stroke="#67E8F9" strokeWidth="0.9" />
                  <line x1="18" y1="54" x2="62" y2="54" stroke="#F0ABFC" strokeWidth="0.9" />
                </g>
              )}

              {/* Mood Cheeks */}
              {isHappy && (
                <>
                  <circle cx="23" cy="36" r="3.4" fill={is2077 ? 'rgba(34,211,238,0.45)' : 'rgba(52,211,153,0.28)'} />
                  <circle cx="57" cy="36" r="3.4" fill={is2077 ? 'rgba(34,211,238,0.45)' : 'rgba(52,211,153,0.28)'} />
                </>
              )}
              {(isAnnoyed || isPanicking || isScared) && (
                <>
                  <circle cx="23" cy="36" r="3.8" fill="rgba(239,68,68,0.42)" />
                  <circle cx="57" cy="36" r="3.8" fill="rgba(239,68,68,0.42)" />
                </>
              )}
              {isMissed && (
                <>
                  <circle cx="23" cy="36" r="3.6" fill="rgba(229,185,82,0.38)" />
                  <circle cx="57" cy="36" r="3.6" fill="rgba(229,185,82,0.38)" />
                </>
              )}
              {isSmug && (
                <>
                  <circle cx="23" cy="36" r="3.5" fill="rgba(192,132,252,0.32)" />
                  <circle cx="57" cy="36" r="3.5" fill="rgba(192,132,252,0.32)" />
                </>
              )}

              {/* Eyes */}
              <circle cx="30" cy="31" r={isPanicking || isScared ? 8.6 : 7.5} fill={is2077 ? '#ECFEFF' : '#FAF8F5'} />
              <circle cx="50" cy="31" r={isPanicking || isScared ? 8.6 : 7.5} fill={is2077 ? '#ECFEFF' : '#FAF8F5'} />

              {/* Pupils (2077 cyborg right eye glows magenta) */}
              <circle
                cx={isBored ? 32.5 : isNervous ? 32 : isSmug ? 27.6 : 30.8}
                cy={isBored || isSad ? 32.5 : isPanicking || isScared ? 31.5 : 31.2}
                r={isScared ? 1.7 : isPanicking ? 2 : isMissed ? 3.8 : 3.1}
                fill={is2077 ? '#0891B2' : '#141414'}
              />
              <circle
                cx={isBored ? 52.5 : isNervous ? 52 : isSmug ? 47.2 : 49.2}
                cy={isBored || isSad ? 32.5 : isPanicking || isScared ? 31.5 : 31.2}
                r={isScared ? 1.7 : isPanicking ? 2 : isMissed ? 3.8 : 3.1}
                fill={is2077 ? '#D946EF' : '#141414'}
              />
              <circle cx="29" cy="29.5" r="1.2" fill="#FFFFFF" />
              <circle cx="49" cy="29.5" r="1.2" fill="#FFFFFF" />

              {/* Brows */}
              {isBored && (
                <>
                  <path d="M22 28 L38 28 L38 31 L22 31 Z" fill={is2077 ? '#155E75' : '#3B2F2F'} />
                  <path d="M42 28 L58 28 L58 31 L42 31 Z" fill={is2077 ? '#155E75' : '#3B2F2F'} />
                </>
              )}
              {isSmug && (
                <>
                  <path d="M22 22 Q29 16 37 22" fill="none" stroke="#181212" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M42 25 L58 27 L58 29.5 L42 28 Z" fill={is2077 ? '#155E75' : '#3B2F2F'} />
                </>
              )}
              {isNeutral && (
                <>
                  <line x1="22" y1="24" x2="37" y2="24" stroke="#2A2020" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="43" y1="24" x2="58" y2="24" stroke="#2A2020" strokeWidth="2.3" strokeLinecap="round" />
                </>
              )}
              {isSad && (
                <>
                  <path d="M21 27 L36 22" stroke="#1E1818" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M59 27 L44 22" stroke="#1E1818" strokeWidth="2.5" strokeLinecap="round" />
                </>
              )}
              {isAnnoyed && (
                <>
                  <path d="M21 24 L37 29.5" stroke="#181212" strokeWidth="3.2" strokeLinecap="round" />
                  <path d="M59 24 L43 29.5" stroke="#181212" strokeWidth="3.2" strokeLinecap="round" />
                </>
              )}
              {(isNervous || isPanicking || isScared) && (
                <>
                  <path d="M21 25 L36 20" stroke="#1E1818" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M59 25 L44 20" stroke="#1E1818" strokeWidth="2.5" strokeLinecap="round" />
                </>
              )}
              {isMissed && (
                <>
                  <path d="M22 23 Q30 19 37 23" fill="none" stroke="#1E1818" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M43 23 Q50 19 58 23" fill="none" stroke="#1E1818" strokeWidth="2.2" strokeLinecap="round" />
                </>
              )}
              {isHappy && (
                <>
                  <path d="M23 23 Q30 20 36 23" fill="none" stroke="#2A2020" strokeWidth="2" strokeLinecap="round" />
                  <path d="M44 23 Q50 20 57 23" fill="none" stroke="#2A2020" strokeWidth="2" strokeLinecap="round" />
                </>
              )}

              {/* Monocle, Bouncer Shades, or 2077 Cyber Visor */}
              {bouncerOutfit ? (
                <g>
                  <rect
                    x="19"
                    y="25"
                    width="18"
                    height="11"
                    rx="3"
                    fill="rgba(9, 13, 18, 0.9)"
                    stroke={is2077 ? '#22D3EE' : '#D4A843'}
                    strokeWidth="1.6"
                  />
                  <rect
                    x="43"
                    y="25"
                    width="18"
                    height="11"
                    rx="3"
                    fill="rgba(9, 13, 18, 0.9)"
                    stroke={is2077 ? '#22D3EE' : '#D4A843'}
                    strokeWidth="1.6"
                  />
                  <line
                    x1="37"
                    y1="29"
                    x2="43"
                    y2="29"
                    stroke={is2077 ? '#22D3EE' : '#D4A843'}
                    strokeWidth="2"
                  />
                  <line x1="22" y1="28" x2="27" y2="33" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="46" y1="28" x2="51" y2="33" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" strokeLinecap="round" />
                </g>
              ) : is2077 ? (
                <rect
                  x="41"
                  y="24"
                  width="19"
                  height="13"
                  rx="3"
                  fill="rgba(217,70,239,0.22)"
                  stroke="#22D3EE"
                  strokeWidth="1.8"
                />
              ) : (
                <>
                  <circle cx="50" cy="31" r="9" fill="none" stroke={is2010 ? '#FBBF24' : '#D4A843'} strokeWidth="2" />
                  <line
                    x1="59"
                    y1="33"
                    x2="62"
                    y2="49"
                    stroke="#D4A843"
                    strokeWidth="1.2"
                    strokeDasharray="1.8 1.8"
                  />
                </>
              )}

              {/* Beak & Mouth */}
              <polygon points="40,34 36,40 44,40" fill={is2077 ? '#22D3EE' : '#D4A843'} />
              {isHappy && (
                <path d="M35 42 Q40 46 45 42" fill="none" stroke="#FAF8F5" strokeWidth="1.8" strokeLinecap="round" />
              )}
              {isSmug && (
                <path d="M34.5 43.5 Q42 45.5 47 40" fill="none" stroke="#E9D5FF" strokeWidth="2" strokeLinecap="round" />
              )}
              {isMissed && <ellipse cx="40" cy="43.5" rx="2.8" ry="2.2" fill="#FAF8F5" />}
              {isScared && (
                <ellipse cx="40" cy="44" rx="3.8" ry="3.1" fill="#181212" stroke="#FCA5A5" strokeWidth="1.4" />
              )}
              {(isBored || isNeutral) && (
                <line x1="35.5" y1="43" x2="44.5" y2="43" stroke="#C7C3B8" strokeWidth="1.8" strokeLinecap="round" />
              )}
              {isNervous && (
                <path d="M34 44 Q37 42 40 44 Q43 46 46 44" fill="none" stroke="#FCD34D" strokeWidth="1.8" strokeLinecap="round" />
              )}
              {(isAnnoyed || isPanicking || isSad) && (
                <path d="M35 45 Q40 41 45 45" fill="none" stroke={isSad ? '#93C5FD' : '#FCA5A5'} strokeWidth="1.9" strokeLinecap="round" />
              )}

              {/* Bowtie */}
              <polygon
                points="40,50 30,46 30,54"
                fill={
                  is2077
                    ? '#22D3EE'
                    : is2010
                      ? '#38BDF8'
                      : bouncerOutfit || ceoOutfit
                        ? '#D4A843'
                        : '#10B981'
                }
              />
              <polygon
                points="40,50 50,46 50,54"
                fill={
                  is2077
                    ? '#22D3EE'
                    : is2010
                      ? '#38BDF8'
                      : bouncerOutfit || ceoOutfit
                        ? '#D4A843'
                        : '#10B981'
                }
              />
              <circle cx="40" cy="50" r="2.6" fill={is2077 ? '#D946EF' : '#FAF8F5'} />

              {/* Security Shield Badge when on Bouncer duty */}
              {bouncerOutfit && (
                <g>
                  <polygon
                    points="26,56 32,56 32,62 29,65 26,62"
                    fill="#E5B952"
                    stroke="#FAF8F5"
                    strokeWidth="0.8"
                  />
                  <circle cx="29" cy="59.5" r="1.2" fill="#0B0F0E" />
                </g>
              )}

              {/* Optional CEO Crown */}
              {ceoOutfit && (
                <polygon
                  points="29,15 33,6 40,12 47,6 51,15"
                  fill={is2077 ? '#22D3EE' : '#E5B952'}
                  stroke="#FAF8F5"
                  strokeWidth="1"
                />
              )}
            </svg>
          )}

          {/* 3D Z-axis Floating Props */}
          {isBored && (
            <motion.div
              aria-hidden="true"
              animate={{rotateY: [0, 360], y: [0, -7, 0]}}
              transition={{repeat: Infinity, duration: 1.6, ease: 'easeInOut'}}
              style={{transform: 'translateZ(18px)'}}
              className="absolute -top-2 -left-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#F3D17A] bg-[#D4A843] font-mono-tabular text-[8px] font-bold text-[#0B0F0E] shadow-md"
            >
              $0
            </motion.div>
          )}
          {isMissed && (
            <motion.div
              aria-hidden="true"
              animate={{scale: [0.9, 1.18, 0.9], y: [0, -4, 0]}}
              transition={{repeat: Infinity, duration: 1.3, ease: 'easeInOut'}}
              style={{transform: 'translateZ(18px)'}}
              className="absolute -top-2 -right-1 text-sm font-bold text-[#E5B952] drop-shadow"
            >
              ♥
            </motion.div>
          )}
          {isAnnoyed && (
            <motion.div
              aria-hidden="true"
              animate={{rotate: [-8, 8, -8], scale: [1, 1.12, 1]}}
              transition={{repeat: Infinity, duration: 0.7, ease: 'easeInOut'}}
              style={{transform: 'translateZ(18px)'}}
              className="absolute -top-2 -right-1 font-mono-tabular text-xs font-bold text-[#EF4444] drop-shadow"
            >
              !#
            </motion.div>
          )}
          {(isNervous || isPanicking || isSad || isScared) && (
            <motion.div
              aria-hidden="true"
              animate={{y: [0, 7, 0], opacity: [0.85, 1, 0.65]}}
              transition={{repeat: Infinity, duration: isPanicking || isScared ? 0.55 : 1.25}}
              style={{transform: 'translateZ(18px)'}}
              className="absolute top-2 left-1 h-3 w-2 rounded-full bg-[#60A5FA] shadow"
            />
          )}
          {isScared && (
            <motion.div
              aria-hidden="true"
              animate={{scale: [0.95, 1.2, 0.95], rotate: [-10, 10, -10]}}
              transition={{repeat: Infinity, duration: 0.5}}
              style={{transform: 'translateZ(18px)'}}
              className="absolute -top-2 -right-1 font-mono-tabular text-xs font-bold text-[#F87171] drop-shadow"
            >
              !!
            </motion.div>
          )}
          {isSmug && (
            <motion.div
              aria-hidden="true"
              animate={{rotate: [0, 15, -15, 0], scale: [0.95, 1.2, 0.95]}}
              transition={{repeat: Infinity, duration: 1.5, ease: 'easeInOut'}}
              style={{transform: 'translateZ(18px)'}}
              className="absolute -top-2 -right-1 text-sm font-bold text-[#C084FC] drop-shadow"
            >
              ✦
            </motion.div>
          )}
          {isNeutral && (
            <motion.div
              aria-hidden="true"
              animate={{y: [0, -3, 0], opacity: [0.85, 1, 0.85]}}
              transition={{repeat: Infinity, duration: 2.2, ease: 'easeInOut'}}
              style={{transform: 'translateZ(18px)'}}
              className="absolute -top-2 -right-1 font-mono-tabular text-[11px] font-bold text-[#F59E0B] drop-shadow"
            >
              ···
            </motion.div>
          )}
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
