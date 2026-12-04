import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useRef, useState} from 'react';
import type {EraMode} from '../types/casino';
import {BARNABY_MOOD_META, Barnaby3DAvatar} from './Barnaby3DAvatar';

export type MascotMood =
  | 'HAPPY'
  | 'BORED'
  | 'MISSED YOU'
  | 'ANNOYED'
  | 'NEUTRAL'
  | 'SAD'
  | 'SCARED'
  | 'SMUG';

type CommentCategory =
  | 'click'
  | 'scrollBottom'
  | 'input'
  | 'hoverImage'
  | 'copy'
  | 'dblclick'
  | 'resize';

const ERA_SWITCH_LINES: Record<EraMode, string> = {
  '1999': 'Hold on, this is loading on dial-up... somebody tell Mom to get off the phone!',
  '2010': 'Ooh, look at those glossy Web 2.0 gradients! Feel free to poke me on Facebook.',
  '2077': 'NEURAL LINK ESTABLISHED. Hologram pit boss synced to Orbital Node 2077.',
  now: 'Back in the Grand Student Union. Nothing beats real mahogany and emerald baize.',
};

const ERA_ACTION_LINES: Record<Exclude<EraMode, 'now'>, Record<CommentCategory, string[]>> = {
  '1999': {
    click: [
      'Hold on, this is loading on dial-up... wait for the Netscape hourglass.',
      'Nice click! Saving your play chips onto a 3.5-inch floppy disk.',
      'Careful clicking links—I do not want to redial EarthLink.',
    ],
    scrollBottom: [
      'Scrolled past the under-construction GIF! Check that visitor #000042 counter.',
      'Bottom of the GeoCities page! Sign my guestbook before leaving.',
    ],
    input: [
      'Typing at 56k baud! Make sure you do not include spaces in your AIM screenname.',
      'Enter your handle before the dial-up modem screeches again.',
    ],
    hoverImage: [
      'Whoa, a high-res JPEG! Give it three minutes to finish rendering line by line.',
      'Pixelated or not, that green felt looks sharp in 256 colors.',
    ],
    copy: [
      'Right-click Save As? Classic 1999 webmaster move.',
      'Copying HTML tables directly into FrontPage, I see.',
    ],
    dblclick: [
      'Stop double-clicking! This is a webpage, not Windows 98 Solitaire.',
      'Double-click detected—Internet Explorer is thinking very hard.',
    ],
    resize: [
      'Resizing for an 800x600 CRT monitor? Bold choice.',
      'Careful shrinking the window—the marquee banner might get dizzy.',
    ],
  },
  '2010': {
    click: [
      'Love that glossy Aqua button click! So shiny, so Web 2.0.',
      'Click confirmed! Just like FarmVille, except with play-only Blackjack.',
    ],
    scrollBottom: [
      'Scrolled down past the drop shadows! Did you see our shiny BETA badge?',
      'Footer reached! Please Like and +1 Union Royale.',
    ],
    input: [
      'Typing into a rounded inset search box—pure 2010 luxury.',
      'Updating your status? Tell everyone you just claimed 2,500 chips.',
    ],
    hoverImage: [
      'Look at that crisp drop shadow and rounded corner radius.',
      'Almost as glossy as an iPhone 4 lock screen, right?',
    ],
    copy: [
      'Copy-pasting onto your Tumblr dashboard? Tag us.',
      'Grabbing text to tweet? Keep it under 140 characters.',
    ],
    dblclick: [
      'Double-click! Are you trying to Like the casino floor twice?',
      'Easy on the trackpad—we are all out of shiny badges.',
    ],
    resize: [
      'Checking responsive width on your shiny 13-inch aluminum laptop?',
      'Resized cleanly—even without Flash Player!',
    ],
  },
  '2077': {
    click: [
      'INPUT REGISTERED ON CYBERDECK. Probability matrices recalculated.',
      'Neon click confirmed. Transferring zero-value holo-chips.',
    ],
    scrollBottom: [
      'BOTTOM SECTOR REACHED. Scanning sub-grid for rogue poker bots.',
      'End of transmission. Return to main terminal to initiate Blackjack.',
    ],
    input: [
      'BIOMETRIC HANDLE DETECTED. Encrypting campus alias to Orbital Ledger.',
      'Keystrokes logged across neon mainframe. Proceed, runner.',
    ],
    hoverImage: [
      'OPTICAL SCAN COMPLETE. Vintage 2026 walnut felt artifact verified.',
      'Visual feed rendered at 240Hz directly to your optic visor.',
    ],
    copy: [
      'DATA SIPHON DETECTED. Copying rules to your neural cortex.',
      'Warning: duplicating text strings does not duplicate holo-chips.',
    ],
    dblclick: [
      'DOUBLE-PULSE COMMAND. Overclocking dice physics engine.',
      'Rapid neural tap detected. Stay sharp, cyber-roller.',
    ],
    resize: [
      'RECALIBRATING HOLO-VIEWPORT DIMENSIONS. Grid lock stable.',
      'Viewport shifted across cyberspace. House edge remains optimal.',
    ],
  },
};

const MOOD_LINES: Record<MascotMood, Record<CommentCategory, string[]>> = {
  HAPPY: {
    click: [
      'Now that is the spirit—every click brings good fortune closer.',
      'Love the decisive energy! Let us see what the tables deal next.',
      'Clean click, high roller. The ballroom felt is warming up to you.',
    ],
    scrollBottom: [
      'Checking out the whole floor? Everything looks sharper from top to bottom.',
      'You made it to the footer! Ready to head back up and deal a hand?',
    ],
    input: [
      'Putting your name in the lights—champions look great in serif.',
      'Great choice! The leaderboard is already clearing a spot for you.',
    ],
    hoverImage: [
      'Pure walnut rail and emerald baize—nothing but the finest for fest night.',
      'Pretty sharp photography, right? Wait until you play a live hand.',
    ],
    copy: [
      'Taking notes on the winning formula? Be my guest.',
      'Copying the rules so you beat the dealer fair and square—smart.',
    ],
    dblclick: [
      'Twice the clicks, twice the enthusiasm! I respect the hustle.',
      'Double-click energy—ready to double down at Blackjack?',
    ],
    resize: [
      'Adjusting the ballroom view? Looking crisp at every angle.',
      'Resizing like a pro pit manager checking sightlines.',
    ],
  },
  BORED: {
    click: [
      'Oh, a click. Alert the campus newspaper—they are alive.',
      'Finally decided to press something? I was starting to molt.',
    ],
    scrollBottom: [
      'Scrolling to the bottom after doing nothing? Riveting entertainment.',
      'Wake me if you find any spare play chips wedged under the footer.',
    ],
    input: [
      'Typing slowly, I see. Searching for your motivation too?',
      'Oh look, keystrokes. Let me know when the exciting part starts.',
    ],
    hoverImage: [
      'Staring at photos instead of playing? Riveting Friday night.',
      'Yes, it is a table. No, the chips do not bet themselves.',
    ],
    copy: [
      'Copy-pasting out of sheer boredom? Classic.',
      'Ctrl+C won’t wake up this chip stack, friend.',
    ],
    dblclick: [
      'Double-clicking out of boredom? Try rolling Crimson Dice instead.',
      'Two clicks after fifteen seconds of silence—truly thrilling.',
    ],
    resize: [
      'Resizing the window counts as cardio now? Deal a hand already.',
      'Smaller window, bigger window—still zero bets placed.',
    ],
  },
  'MISSED YOU': {
    click: [
      'You are back and clicking! Do not wander off to another tab like that.',
      'Ah, sweet relief—keep clicking so I know you are staying at my table.',
    ],
    scrollBottom: [
      'Back from your mystery tab and straight to the bottom? I waited right here.',
      'Checked the whole page to make sure I did not leave? Never.',
    ],
    input: [
      'Typing already! I knew you could not stay away from Union Royale.',
      'Welcome back—put a stellar handle in there while I watch.',
    ],
    hoverImage: [
      'Admiring the felt now that you returned? I kept your seat warm.',
      'Missed those green tables while you were away, did you not?',
    ],
    copy: [
      'Just got back and already copying text? Taking souvenirs?',
      'Welcome back! Copying the house rules so you never miss a beat.',
    ],
    dblclick: [
      'Double-clicking to say hello? Twice as glad to see you back.',
      'Easy there, eager returner—I missed you too.',
    ],
    resize: [
      'Making room for a proper comeback? Welcome back to the floor.',
      'Window adjusted, owl reunited—let us win some chips.',
    ],
  },
  ANNOYED: {
    click: [
      'Oh, suddenly your cursor works fine on OTHER buttons?',
      'Sure, click around casually after chasing my claim button across the hero.',
    ],
    scrollBottom: [
      'Running away to the footer now? Funny how the tables turn.',
      'Scrolling down will not erase that velvet-rope chase.',
    ],
    input: [
      'Typing aggressively? Careful, I still remember your mouse sprint.',
      'Put whatever name you want—I am watching that cursor.',
    ],
    hoverImage: [
      'Look with your eyes, chase-happy. Keep your cursor off the felt.',
      'Hovering peacefully now? Where was that calm ten seconds ago?',
    ],
    copy: [
      'Copying text to cool down after losing three sprints to a button?',
      'Ctrl+C will not catch a runaway button faster, pal.',
    ],
    dblclick: [
      'Double-clicking in frustration? Take a breath before you bust.',
      'Careful with those rapid clicks—buttons have feelings too.',
    ],
    resize: [
      'Shrinking the window will not trap my runaway button next time.',
      'Trying to corner the layout? Good luck with that.',
    ],
  },
  NEUTRAL: {
    click: [
      'Solid click. Average feedback sits at a polite nod, so I am reserving judgment.',
      'Not bad, not legendary—let us see if the next review moves the needle.',
    ],
    scrollBottom: [
      'Inspecting the whole ledger? Three-point-something is honest work, I suppose.',
      'Reached the bottom—somewhere between a standing ovation and a polite clap.',
    ],
    input: [
      'Typing thoughtfully. Aiming for five stars or just checking the balance?',
      'Fair enough—put your handle down and let the numbers speak.',
    ],
    hoverImage: [
      'Checking out the velvet felt. Clean craftsmanship, steady three-to-four star vibe.',
      'Looks respectable from here—nothing flashy, nothing broken.',
    ],
    copy: [
      'Taking notes? Tell the feedback box I am trying my best.',
      'Copying the house guidelines. Very methodical of you.',
    ],
    dblclick: [
      'Double-click noted. Neither thrilled nor offended.',
      'Two taps—steady as a lukewarm cup of ballroom espresso.',
    ],
    resize: [
      'Adjusting the width? Balanced, measured, three-point-eight out of five.',
      'Resizing neatly—right down the middle.',
    ],
  },
  SAD: {
    click: [
      'Sigh... even my monocle feels foggy under three stars.',
      'Thanks for clicking anyway. Maybe leave a kind note in the ledger?',
    ],
    scrollBottom: [
      'Scrolled all the way down to escape those low star ratings? Me too.',
      'Even the footer feels heavy when the feedback average dips below three.',
    ],
    input: [
      'Go ahead, type a nice review if you have one in your heart.',
      'My feathers are drooping, but I still appreciate the company.',
    ],
    hoverImage: [
      'Remember when people loved this felt? Good times...',
      'Just staring quietly at the tables until the ratings recover.',
    ],
    copy: [
      'Copying text for a sternly worded review? Be gentle with the owl.',
      'Please tell me you are pasting a compliment.',
    ],
    dblclick: [
      'Ow—double-clicking hurts a little more when you are under three stars.',
      'Careful, my confidence meter is practically at zero right now.',
    ],
    resize: [
      'Making the window smaller so nobody sees my rating slump?',
      'Resizing won’t cheer me up, though a 5-star review definitely would.',
    ],
  },
  SCARED: {
    click: [
      'HELP! Stop clicking random buttons and get me out! (psst... type HOOT or click the glinting gold latch!)',
      'Please rescue me from Sterling’s cage! Hint: type HOOT on your keyboard or press that shiny gold lock!',
    ],
    scrollBottom: [
      'Wait—do not leave me behind down here! Type HOOT or click the loose gold latch on my cage!',
      'Scrolling past a kidnapped owl?! Secret rescue word: HOOT (or tap the gold latch!).',
    ],
    input: [
      'Keep typing! Wait—if you are outside a text box, typing HOOT springs my cage open!',
      'Hurry! Either click my glinting gold cage latch or type HOOT!',
    ],
    hoverImage: [
      'Everything is tilting! Rescue me by clicking the glinting gold latch or typing HOOT!',
      'Sterling broke the ballroom! Whisper HOOT or tap the golden lock on my cage!',
    ],
    copy: [
      'Copy this rescue plan: type HOOT, press Ctrl+Shift+H, or click the gold latch on my cage!',
      'Quick! Save me—type HOOT or click the shining gold lock!',
    ],
    dblclick: [
      'Clicking twice will not bend steel bars—tap the glinting GOLD latch or type HOOT!',
      'Ouch! Aim for that loose golden latch on the cage or type HOOT!',
    ],
    resize: [
      'The cage is rattling! Free me by typing HOOT or clicking the gold latch!',
      'Resizing cannot shake Sterling off—use the secret word HOOT or the gold latch!',
    ],
  },
  SMUG: {
    click: [
      'Clicking elsewhere will not make those red form errors vanish, pal.',
      'Oh, ignoring the form now? Fix that input and watch me smile.',
    ],
    scrollBottom: [
      'Scrolling away from a validation roast? Smooth move, still wrong.',
      'Nothing at the footer will fix that form field for you.',
    ],
    input: [
      'Let us see if that typing actually passes my clipboard this time.',
      'Fixing the typos at last? Go on, impress the owl.',
    ],
    hoverImage: [
      'Admiring the tables? Fix your pass details first so you can play them.',
      'Beautiful felt, shame about that form entry waiting down below.',
    ],
    copy: [
      'Copy-pasting an actual working email format? Smart choice.',
      'Go ahead, copy that—just do not paste another typo.',
    ],
    dblclick: [
      'Double-clicking cannot force invalid input past pit security.',
      'Two clicks, still the same typo waiting in the form.',
    ],
    resize: [
      'Making the window wider will not make that email address valid.',
      'Resizing the ballroom? Neat trick—now fix the form.',
    ],
  },
};

const TRAPPED_WHISPERS = [
  'HELP! Sterling locked me in an Apex Jackpot cage! (psst... whisper HOOT on your keyboard—or click the glinting gold latch on my cage!)',
  'They are tilting the whole casino! Secret rescue trick: type HOOT, press Ctrl+Shift+H, or tap the shiny gold lock on these bars!',
  'Do not let Apex Jackpot win! My cage lock is loose—click the glowing gold latch or type HOOT to snap everything back!',
];

const MOOD_ENTRY_LINES: Record<Exclude<MascotMood, 'HAPPY'>, string[]> = {
  BORED: [
    'Fifteen seconds of silence? Look—I am flipping a gold chip just to win you back.',
    'Hello? Earth to high roller? I brought out my best chip trick to get your attention.',
  ],
  'MISSED YOU': [
    'You switched tabs and left me alone with the roulette wheel! Welcome back.',
    'There you are! I kept your seat warm while you wandered off.',
  ],
  ANNOYED: ['Hey! Stop chasing that button like it owes you chips.'],
  NEUTRAL: ['Reading the feedback ledger—three-point-something keeps me politely poised.'],
  SAD: ['Just saw the rating average dip under three stars. Pass the tissues, please.'],
  SCARED: [
    'MAYDAY! Apex Jackpot kidnapped me! (psst... type HOOT or click the glinting gold latch on my cage!)',
  ],
  SMUG: [
    'Oh, interesting form submission. Allow me to adjust my monocle and judge every character.',
  ],
};

export function triggerMascotLine(
  line: string,
  priority = true,
  mood?: MascotMood
) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('mascot:speak', {detail: {line, priority, mood}})
  );
}

interface MascotCommentatorProps {
  era?: EraMode;
  ceoOutfit?: boolean;
  trapped?: boolean;
  onRescue?: () => void;
}

export function MascotCommentator({
  era = 'now',
  ceoOutfit = false,
  trapped = false,
  onRescue,
}: MascotCommentatorProps) {
  const [mood, setMood] = useState<MascotMood>('HAPPY');
  const [bubbleText, setBubbleText] = useState<string>('');
  const [visible, setVisible] = useState(false);
  const [whisperIdx, setWhisperIdx] = useState(0);

  const moodRef = useRef<MascotMood>('HAPPY');
  const eraRef = useRef<EraMode>(era);
  const trappedRef = useRef<boolean>(trapped);
  const prevEraRef = useRef<EraMode>(era);
  const lastCommentAtRef = useRef<number>(0);
  const lastLineByKeyRef = useRef<Record<string, string>>({});
  const hideTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const recoveryTimerRef = useRef<number | null>(null);
  const wasAtBottomRef = useRef<boolean>(false);
  const wasHiddenRef = useRef<boolean>(false);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    trappedRef.current = trapped;
    if (trapped) {
      setMood('SCARED');
      setWhisperIdx(0);
      setBubbleText(TRAPPED_WHISPERS[0]);
      setVisible(true);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    }
  }, [trapped]);

  useEffect(() => {
    if (!trapped) return;
    const interval = window.setInterval(() => {
      setWhisperIdx((prev) => {
        const next = (prev + 1) % TRAPPED_WHISPERS.length;
        setBubbleText(TRAPPED_WHISPERS[next]);
        setVisible(true);
        return next;
      });
    }, 4500);
    return () => window.clearInterval(interval);
  }, [trapped]);

  const showBubble = useCallback((text: string, priority = false) => {
    const now = Date.now();
    if (!priority && now - lastCommentAtRef.current < 2000) {
      return;
    }
    lastCommentAtRef.current = now;
    setBubbleText(text);
    setVisible(true);

    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    if (!trappedRef.current) {
      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 3000);
    }
  }, []);

  useEffect(() => {
    eraRef.current = era;
    if (prevEraRef.current !== era) {
      prevEraRef.current = era;
      if (!trappedRef.current) {
        showBubble(ERA_SWITCH_LINES[era], true);
      }
    }
  }, [era, showBubble]);

  const pickLine = useCallback(
    (activeMood: MascotMood, activeEra: EraMode, category: CommentCategory) => {
      const pool =
        activeEra !== 'now' && activeMood === 'HAPPY'
          ? ERA_ACTION_LINES[activeEra][category]
          : MOOD_LINES[activeMood][category];
      const key = `${activeEra}:${activeMood}:${category}`;
      const prev = lastLineByKeyRef.current[key];
      const candidates = pool.filter((l) => l !== prev);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
      lastLineByKeyRef.current[key] = chosen;
      return chosen;
    },
    []
  );

  const scheduleMoodReturnToHappy = useCallback((delayMs: number) => {
    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
    }
    recoveryTimerRef.current = window.setTimeout(() => {
      if (trappedRef.current) return;
      setMood((curr) =>
        curr === 'ANNOYED' || curr === 'MISSED YOU' || curr === 'NEUTRAL' || curr === 'SAD'
          ? 'HAPPY'
          : curr
      );
    }, delayMs);
  }, []);

  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      if (trappedRef.current) return;
      setMood('BORED');
      const lines = MOOD_ENTRY_LINES.BORED;
      const prev = lastLineByKeyRef.current['entry:BORED'];
      const candidates = lines.filter((l) => l !== prev);
      const line = candidates[Math.floor(Math.random() * candidates.length)] || lines[0];
      lastLineByKeyRef.current['entry:BORED'] = line;
      showBubble(line, true);
    }, 15_000);
  }, [showBubble]);

  const speakCategory = useCallback(
    (category: CommentCategory) => {
      const activeMood = trappedRef.current ? 'SCARED' : moodRef.current;
      const line = pickLine(activeMood, eraRef.current, category);
      showBubble(line, false);
    },
    [pickLine, showBubble]
  );

  useEffect(() => {
    resetIdleTimer();

    const handleCustomSpeak = (e: Event) => {
      const custom = e as CustomEvent<{
        line?: string;
        priority?: boolean;
        mood?: MascotMood;
      }>;
      if (trappedRef.current && custom.detail?.mood !== 'HAPPY') {
        return;
      }
      if (custom.detail?.mood) {
        if (recoveryTimerRef.current !== null) {
          window.clearTimeout(recoveryTimerRef.current);
          recoveryTimerRef.current = null;
        }
        setMood(custom.detail.mood);
        if (
          custom.detail.mood === 'ANNOYED' ||
          custom.detail.mood === 'NEUTRAL' ||
          custom.detail.mood === 'SAD'
        ) {
          scheduleMoodReturnToHappy(10_000);
        }
      }
      if (custom.detail?.line) {
        showBubble(custom.detail.line, Boolean(custom.detail.priority));
      }
      resetIdleTimer();
    };

    const handleActivity = () => {
      resetIdleTimer();
    };

    const handleClick = (e: MouseEvent) => {
      resetIdleTimer();
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-runaway-btn="true"]')) return;
      if (target.closest('[data-mascot-self="true"]')) return;
      if (target.closest('[data-rescue-latch="true"]')) return;
      if (target.closest('[data-roast-form-submit="true"]')) return;
      if (target.closest('button, a')) {
        if (!trappedRef.current && moodRef.current === 'BORED') {
          setMood('HAPPY');
          showBubble('There we go! Welcome back to the action.', false);
        } else {
          speakCategory('click');
        }
      }
    };

    const handleInput = (e: Event) => {
      resetIdleTimer();
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-roast-form="true"]') && moodRef.current === 'SMUG') {
        return;
      }
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT'
      ) {
        if (!trappedRef.current && moodRef.current === 'BORED') {
          setMood('HAPPY');
          showBubble('Ah, typing at last! Putting your name on the board?', false);
        } else {
          speakCategory('input');
        }
      }
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'IMG') {
        const related = e.relatedTarget as Node | null;
        if (!related || !target.contains(related)) {
          speakCategory('hoverImage');
        }
      }
    };

    const handleScroll = () => {
      resetIdleTimer();
      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const atBottom =
        docHeight > window.innerHeight + 80 && scrollBottom >= docHeight - 48;
      if (atBottom && !wasAtBottomRef.current) {
        wasAtBottomRef.current = true;
        speakCategory('scrollBottom');
      } else if (!atBottom) {
        wasAtBottomRef.current = false;
      }
    };

    const handleCopy = () => {
      resetIdleTimer();
      speakCategory('copy');
    };

    const handleDblClick = () => {
      resetIdleTimer();
      speakCategory('dblclick');
    };

    const handleResize = () => {
      resetIdleTimer();
      speakCategory('resize');
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        wasHiddenRef.current = true;
      } else if (wasHiddenRef.current) {
        wasHiddenRef.current = false;
        resetIdleTimer();
        if (trappedRef.current) {
          showBubble(TRAPPED_WHISPERS[0], true);
          return;
        }
        setMood('MISSED YOU');
        const lines = MOOD_ENTRY_LINES['MISSED YOU'];
        const prev = lastLineByKeyRef.current['entry:MISSED YOU'];
        const candidates = lines.filter((l) => l !== prev);
        const line = candidates[Math.floor(Math.random() * candidates.length)] || lines[0];
        lastLineByKeyRef.current['entry:MISSED YOU'] = line;
        showBubble(line, true);
        scheduleMoodReturnToHappy(9000);
      }
    };

    window.addEventListener('mascot:speak', handleCustomSpeak);
    window.addEventListener('mousemove', handleActivity, {passive: true});
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleScroll, {passive: true});
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('dblclick', handleDblClick);

    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      if (recoveryTimerRef.current !== null) window.clearTimeout(recoveryTimerRef.current);
      window.removeEventListener('mascot:speak', handleCustomSpeak);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('input', handleInput);
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('dblclick', handleDblClick);
    };
  }, [resetIdleTimer, scheduleMoodReturnToHappy, showBubble, speakCategory]);

  const effectiveMood: MascotMood = trapped ? 'SCARED' : mood;
  const moodMeta = BARNABY_MOOD_META[effectiveMood];

  const handleSelfClick = () => {
    resetIdleTimer();
    if (trapped) {
      const next = (whisperIdx + 1) % TRAPPED_WHISPERS.length;
      setWhisperIdx(next);
      showBubble(TRAPPED_WHISPERS[next], true);
      return;
    }
    if (mood === 'BORED') {
      setMood('HAPPY');
      showBubble('You poked me! Alright, I am awake—let us deal.', true);
      return;
    }
    if (mood === 'ANNOYED') {
      showBubble('Still glaring at you, high roller. Stop poking the owl.', true);
      return;
    }
    if (mood === 'SMUG') {
      showBubble(
        'Do not poke me—fix the form error first and earn back your dignity.',
        true
      );
      return;
    }
    if (mood === 'MISSED YOU') {
      showBubble('So glad you came back. Grab a seat at Blackjack!', true);
      return;
    }
    if (era !== 'now') {
      showBubble(ERA_SWITCH_LINES[era], true);
      return;
    }
    showBubble(
      ceoOutfit
        ? 'Employee of the Month, reporting for duty. Ready to deal?'
        : 'Eyes on the felt, student. I am Barnaby—ready when you are.',
      true
    );
  };

  return (
    <div
      aria-live="polite"
      className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 flex items-end gap-3 pointer-events-none"
    >
      {/* Speech Bubble next to Mascot */}
      <AnimatePresence>
        {(visible || trapped) && bubbleText && (
          <motion.div
            key={bubbleText}
            initial={{opacity: 0, y: 8, scale: 0.94}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 4, scale: 0.96}}
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            className={`relative max-w-[250px] sm:max-w-[300px] rounded-xl px-4 py-2.5 shadow-2xl backdrop-blur-md border ${
              trapped
                ? 'border-[#F87171]/70 bg-[#1B0F14]/96'
                : effectiveMood === 'SMUG'
                  ? 'border-[#C084FC]/70 bg-[#191324]/96'
                  : 'border-[#D4A843]/50 bg-[#131A17]/96'
            }`}
          >
            {trapped && (
              <p className="mb-1 font-mono-tabular text-[10px] font-bold tracking-wider text-[#FCA5A5]">
                SOS · WHISPERED HINT
              </p>
            )}
            <p className="text-xs leading-relaxed text-[#F4F1EA]">{bubbleText}</p>
            <span
              aria-hidden="true"
              className={`absolute -right-1.5 bottom-3 h-3 w-3 rotate-45 border-r border-t ${
                trapped
                  ? 'border-[#F87171]/70 bg-[#1B0F14]'
                  : effectiveMood === 'SMUG'
                    ? 'border-[#C084FC]/70 bg-[#191324]'
                    : 'border-[#D4A843]/50 bg-[#131A17]'
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Barnaby 3D Mood Card (with Cage Overlay when trapped) */}
      <div className="relative pointer-events-auto">
        <motion.button
          type="button"
          data-mascot-self="true"
          onClick={handleSelfClick}
          whileHover={trapped ? undefined : {y: -2}}
          whileTap={{scale: 0.96}}
          transition={{duration: 0.16}}
          aria-label={`Barnaby the Pit Owl, current mood: ${moodMeta.label}${
            trapped ? ', trapped in Apex Jackpot cage' : ''
          }`}
          className={`relative flex items-center gap-2.5 rounded-xl px-3 py-1.5 shadow-2xl backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A843] border ${
            trapped
              ? 'border-[#60A5FA]/70 bg-[#0A1628]/96 pt-4'
              : 'border-white/15 bg-[#131A17]/95 hover:border-[#D4A843]/60'
          }`}
        >
          <Barnaby3DAvatar
            mood={effectiveMood}
            era={era}
            ceoOutfit={ceoOutfit}
            size="sm"
          />

          <div className="pr-1 text-left">
            <div className="font-display text-sm font-semibold text-[#F4F1EA] leading-tight">
              {ceoOutfit ? 'CEO Barnaby' : 'Barnaby'}
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={effectiveMood}
                initial={{opacity: 0, y: 4}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -4}}
                transition={{duration: 0.2}}
                className={`mt-0.5 font-mono-tabular text-[10px] font-semibold tracking-wider leading-tight ${moodMeta.colorClass}`}
              >
                {moodMeta.label}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.button>

        {/* Steel Detention Cage Bars + Glinting Golden Secret Latch */}
        <AnimatePresence>
          {trapped && (
            <motion.div
              key="apex-cage"
              initial={{opacity: 0, y: -26, scale: 1.08}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: -24, scale: 0.9}}
              transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
              className="pointer-events-none absolute inset-0 overflow-visible rounded-xl border-2 border-[#94A3B8]"
            >
              {/* Top Apex Lock Tag */}
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#2563EB] px-2 py-0.5 font-mono-tabular text-[9px] font-bold tracking-wider text-white shadow">
                APEX LOCKED
              </div>

              {/* Vertical Steel Bars */}
              <div
                aria-hidden="true"
                className="absolute inset-0 grid grid-cols-5 px-2.5 rounded-xl overflow-hidden"
              >
                <span className="h-full w-1 bg-gradient-to-r from-[#64748B] via-[#E2E8F0] to-[#475569] opacity-85 shadow" />
                <span className="h-full w-1 bg-gradient-to-r from-[#64748B] via-[#E2E8F0] to-[#475569] opacity-85 shadow" />
                <span className="h-full w-1 bg-gradient-to-r from-[#64748B] via-[#E2E8F0] to-[#475569] opacity-85 shadow" />
                <span className="h-full w-1 bg-gradient-to-r from-[#64748B] via-[#E2E8F0] to-[#475569] opacity-85 shadow" />
                <span className="h-full w-1 bg-gradient-to-r from-[#64748B] via-[#E2E8F0] to-[#475569] opacity-85 shadow" />
              </div>

              {/* Secret Clickable Golden Cage Latch */}
              <motion.button
                type="button"
                data-rescue-latch="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onRescue?.();
                }}
                animate={{
                  scale: [1, 1.14, 1],
                  boxShadow: [
                    '0 0 0px rgba(229,185,82,0.4)',
                    '0 0 14px rgba(229,185,82,0.95)',
                    '0 0 0px rgba(229,185,82,0.4)',
                  ],
                }}
                transition={{repeat: Infinity, duration: 1.5, ease: 'easeInOut'}}
                title="Secret loose golden cage latch"
                aria-label="Unlock Barnaby's cage via the secret golden latch"
                className="pointer-events-auto absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#FEF08A] bg-gradient-to-br from-[#FDE047] via-[#D4A843] to-[#92400E] text-[#0B0F0E] shadow-lg cursor-pointer hover:scale-110 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FEF08A]"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                  <path d="M8 2a3 3 0 0 0-3 3v2H4a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-1V5a3 3 0 0 0-3-3Zm1.5 5h-3V5a1.5 1.5 0 0 1 3 0v2Z" />
                </svg>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
