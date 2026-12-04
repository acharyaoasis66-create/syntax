import {useState} from 'react';
import {triggerMascotLine} from './MascotCommentator';

const JUMP_OFFSETS = [
  {x: 68, y: -38},
  {x: -18, y: 44},
  {x: 92, y: 22},
];

const CHASE_MOCKS = [
  'Commitment issues at the velvet rope? Chase me.',
  'Too slow. You will need quicker hands at the blackjack shoe.',
  'Three swings and a miss. One more try, high roller.',
];

interface RunawayButtonProps {
  attempts: number;
  onAttempt: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
}

export function RunawayButton({
  attempts,
  onAttempt,
  type = 'button',
  disabled = false,
  onClick,
  className = '',
  children,
}: RunawayButtonProps) {
  const [justSurrendered, setJustSurrendered] = useState(false);

  const offset =
    attempts > 0 && attempts <= 3
      ? JUMP_OFFSETS[attempts - 1]
      : {x: 0, y: 0};

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    // Only dodge for mouse cursor approaches; never block keyboard or touch users
    if (disabled || e.pointerType !== 'mouse') return;
    if (attempts < 3) {
      triggerMascotLine(CHASE_MOCKS[attempts], true, 'ANNOYED');
      onAttempt();
    } else if (attempts === 3 && !justSurrendered) {
      setJustSurrendered(true);
      triggerMascotLine('Fine. You win.', true, 'ANNOYED');
      onAttempt();
    }
  };

  return (
    <div className="relative inline-block">
      <button
        type={type}
        disabled={disabled}
        data-runaway-btn="true"
        onPointerEnter={handlePointerEnter}
        onClick={onClick}
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        }}
        className={`relative z-20 transition-transform duration-150 ease-out ${className}`}
      >
        {children}
      </button>
    </div>
  );
}
