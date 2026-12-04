import type {PlayerProfile} from '../types/casino';

interface HeaderProps {
  player: PlayerProfile | null;
  onOpenAuth: () => void;
}

export function Header({player, onOpenAuth}: HeaderProps) {
  return (
    <header className="takeover-target-header sticky top-0 z-40 border-b border-white/10 bg-[#0B0F0E]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4 lg:px-10">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A843]"
        >
          Union Royale
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#B8B4AA]"
        >
          <a
            href="#tables"
            className="hover:text-[#F4F1EA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A843]"
          >
            Game Tables
          </a>
          <a
            href="#showdown"
            className="hover:text-[#F4F1EA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A843]"
          >
            Showdown
          </a>
          <a
            href="#feedback"
            className="hover:text-[#F4F1EA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A843]"
          >
            Feedback
          </a>
          <a
            href="#leaderboard"
            className="hover:text-[#F4F1EA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A843]"
          >
            Leaderboard
          </a>
          <a
            href="#pass"
            className="hover:text-[#F4F1EA] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A843]"
          >
            {player ? 'My Pass' : 'Sign Up'}
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[40px] rounded-md bg-[#D4A843] px-4 py-2 text-xs font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F1EA]"
          >
            {player
              ? `@${player.handle} · ${player.chips.toLocaleString()} Chips`
              : 'Claim 2,500 Chips'}
          </button>
        </div>
      </div>
    </header>
  );
}
