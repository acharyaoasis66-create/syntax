import {motion} from 'motion/react';
import {useState} from 'react';

interface CasinoChipProps {
  value: number;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md';
}

const CHIP_PALETTES: Record<
  number,
  {rim: string; body: string; accent: string; text: string; edge: string}
> = {
  10: {rim: '#065F46', body: '#0F3828', accent: '#34D399', text: '#FAF8F5', edge: '#033A2B'},
  25: {rim: '#991B1B', body: '#6D1414', accent: '#FCA5A5', text: '#FAF8F5', edge: '#5A0E0E'},
  50: {rim: '#1F2937', body: '#111827', accent: '#D4A843', text: '#F4F1EA', edge: '#0A0E17'},
  100: {rim: '#B48828', body: '#2B2210', accent: '#F3D17A', text: '#F9E7B2', edge: '#785814'},
  200: {rim: '#312E81', body: '#1E1B4B', accent: '#A5B4FC', text: '#FAF8F5', edge: '#18153E'},
  250: {rim: '#7C2D12', body: '#431407', accent: '#FDBA74', text: '#FAF8F5', edge: '#4C1B0B'},
  500: {rim: '#581C87', body: '#3B0764', accent: '#E9D5FF', text: '#FAF8F5', edge: '#330A52'},
};

export function CasinoChip({
  value,
  selected = false,
  disabled = false,
  onClick,
  size = 'md',
}: CasinoChipProps) {
  const [spinCount, setSpinCount] = useState(0);
  const palette = CHIP_PALETTES[value] ?? CHIP_PALETTES[100];
  const dims = size === 'sm' ? 'h-10 w-10 text-[11px]' : 'h-12 w-12 text-xs';

  const handleClick = () => {
    if (disabled) return;
    setSpinCount((c) => c + 1);
    onClick?.();
  };

  return (
    <div style={{perspective: '340px'}} className="inline-block shrink-0">
      <motion.button
        type="button"
        disabled={disabled}
        onClick={handleClick}
        animate={{
          rotateY: spinCount * 360,
          rotateX: selected ? 14 : 0,
          y: selected ? -3 : 0,
        }}
        whileHover={disabled ? undefined : {y: -5, rotateX: 18, scale: 1.07}}
        whileTap={disabled ? undefined : {y: 0, scale: 0.94}}
        transition={{duration: 0.36, ease: [0.16, 1, 0.3, 1]}}
        aria-pressed={selected}
        aria-label={`${value} chip wager`}
        className={`relative inline-flex items-center justify-center rounded-full font-mono-tabular font-bold select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A843] ${dims}`}
        style={{
          transformStyle: 'preserve-3d',
          boxShadow: selected
            ? `0 4px 0 ${palette.edge}, 0 0 0 2px #D4A843, 0 10px 20px rgba(0, 0, 0, 0.65)`
            : `0 4px 0 ${palette.edge}, 0 6px 12px rgba(0, 0, 0, 0.5)`,
        }}
      >
        <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill={palette.rim} stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
          {Array.from({length: 8}).map((_, i) => {
            const deg = i * 45;
            return (
              <rect
                key={i}
                x="29.5"
                y="2"
                width="5"
                height="6.5"
                rx="1.2"
                fill={palette.accent}
                opacity="0.9"
                transform={`rotate(${deg} 32 32)`}
              />
            );
          })}
          <circle cx="32" cy="32" r="22" fill={palette.body} stroke={palette.accent} strokeWidth="1.4" strokeDasharray="3 2.5" />
        </svg>
        <span
          className="relative z-10 tracking-tight"
          style={{color: palette.text, transform: 'translateZ(4px)'}}
        >
          {value}
        </span>
      </motion.button>
    </div>
  );
}
