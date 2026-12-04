export type ReplyStrength = 'witty' | 'safe' | 'cringe';

export type DifficultyLevel = 'easy' | 'normal' | 'hard';

export interface InterviewReply {
  id: string;
  text: string;
  strength: ReplyStrength;
  damage: number; // positive = Patience damage, negative = Confidence loss
  interviewerReaction: string;
}

export interface InterviewQuestion {
  id: string;
  question: string;
  replies: InterviewReply[];
}

export interface CounterQuestionMove {
  question: string;
  interviewerReaction: string;
  damage: number;
}

export const INTERVIEW_DIFFICULTIES: Record<
  DifficultyLevel,
  {
    label: string;
    timerSeconds: number;
    cringePenalty: number;
    timeoutPenalty: number;
    summary: string;
  }
> = {
  easy: {
    label: 'Easy',
    timerSeconds: 13,
    cringePenalty: 15,
    timeoutPenalty: 15,
    summary: '13s timer · softer penalties',
  },
  normal: {
    label: 'Normal',
    timerSeconds: 10,
    cringePenalty: 20,
    timeoutPenalty: 20,
    summary: '10s timer · standard rules',
  },
  hard: {
    label: 'Hard',
    timerSeconds: 7,
    cringePenalty: 25,
    timeoutPenalty: 25,
    summary: '7s timer · ruthless HR',
  },
};

export const COUNTER_QUESTIONS: CounterQuestionMove[] = [
  {
    question:
      'Counter-Question: Why does Apex Jackpot charge students for coin bundles when Union Royale gives 2,500 play chips free at the door?',
    interviewerReaction:
      'Sterling chokes on his espresso. "That is—uh—proprietary monetization synergy! Stop asking good questions!"',
    damage: 35,
  },
  {
    question:
      'Counter-Question: If your algorithm is so smart, why are three of your VIPs currently seated at our Founders High-Limit 21 table?',
    interviewerReaction:
      'Sterling adjusts his silver spectacles rapidly. "They are... doing competitive field research! Next question!"',
    damage: 35,
  },
];

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'q_toaster',
    question:
      'Why should Apex Jackpot hire you over a chrome toaster? At least the toaster does not let students bust 2,500 chips in four minutes.',
    replies: [
      {
        id: 'q1_witty',
        text: 'Because a toaster only burns bread—I keep four fest tables packed past midnight without touching a dime of real money.',
        strength: 'witty',
        damage: 25,
        interviewerReaction:
          'Sterling narrows his eyes. "Touche, feathered menace. Still, our toaster has lower overhead."',
      },
      {
        id: 'q1_safe',
        text: 'I bring steady pit-boss hospitality, clear rules coaching, and reliable coverage during peak hours.',
        strength: 'safe',
        damage: 10,
        interviewerReaction:
          'Sterling jots down a tiny checkmark. "Adequate. Mildly sleepy, like decaf."',
      },
      {
        id: 'q1_cringe',
        text: 'Honestly, the toaster probably has better card-counting instincts than I do.',
        strength: 'cringe',
        damage: -20,
        interviewerReaction:
          'Sterling laughs coldly. "We will send the toaster an offer letter instead."',
      },
    ],
  },
  {
    id: 'q_tablecloths',
    question:
      'Your resume brags about Union Royale. Isn’t that just green felt tables and an owl with a costume monocle?',
    replies: [
      {
        id: 'q2_witty',
        text: 'And yet half your user base snuck over to our Crimson Dice lounge before the second intermission.',
        strength: 'witty',
        damage: 25,
        interviewerReaction:
          'Sterling winces behind his tie. "Rumors! Unverified ballroom gossip!"',
      },
      {
        id: 'q2_safe',
        text: 'We run Blackjack, European Roulette, Crimson Dice, and live seat availability on one real-time floor.',
        strength: 'safe',
        damage: 10,
        interviewerReaction:
          'Sterling taps his pen. "Competent feature list. Missing buzzwords, though."',
      },
      {
        id: 'q2_cringe',
        text: 'To be fair, the monocle has no lens in it—I just think it makes me look tall.',
        strength: 'cringe',
        damage: -20,
        interviewerReaction:
          'Sterling sighs audibly. "Please stop volunteering red flags."',
      },
    ],
  },
  {
    id: 'q_5mins',
    question:
      'Where do you see yourself in five minutes if I stamp "REJECTED" across your folder right now?',
    replies: [
      {
        id: 'q3_witty',
        text: 'Back at Union Royale watching our leaderboard climb while you schedule a meeting about scheduling a meeting.',
        strength: 'witty',
        damage: 25,
        interviewerReaction:
          'Sterling’s jaw tightens. "Hey—those pre-sync alignment huddles are mission critical!"',
      },
      {
        id: 'q3_safe',
        text: 'Taking your feedback onboard and returning to support our student players at the main hall.',
        strength: 'safe',
        damage: 10,
        interviewerReaction:
          'Sterling nods slowly. "Polite. Almost suspiciously diplomatic."',
      },
      {
        id: 'q3_cringe',
        text: 'Probably refreshing the hallway bench until you feel guilty and call me back in.',
        strength: 'cringe',
        damage: -20,
        interviewerReaction:
          'Sterling slides the folder away. "Security escorts out the side door, by the way."',
      },
    ],
  },
  {
    id: 'q_runaway',
    question:
      'Explain this bug report: your "Claim 2,500 Chips" button literally runs away from visitors’ cursors.',
    replies: [
      {
        id: 'q4_witty',
        text: 'Call it velvet-rope cardio—anyone fast enough to corner that button is warmed up for High-Limit 21.',
        strength: 'witty',
        damage: 25,
        interviewerReaction:
          'Sterling scowls. "You turned stubborn UI into a feature? Annoyingly clever."',
      },
      {
        id: 'q4_safe',
        text: 'It is a lighthearted fest icebreaker, and keyboard Tab-plus-Enter users are never blocked.',
        strength: 'safe',
        damage: 10,
        interviewerReaction:
          'Sterling mutters. "Accessibility compliance noted. Fine."',
      },
      {
        id: 'q4_cringe',
        text: 'I waxed the landing page too hard and now none of the buttons have traction.',
        strength: 'cringe',
        damage: -20,
        interviewerReaction:
          'Sterling pinches his brow. "Did you really just blame floor wax for CSS?"',
      },
    ],
  },
  {
    id: 'q_rebuy',
    question:
      'At Apex Jackpot we optimize retention. What happens when a student busts down to zero chips on your watch?',
    replies: [
      {
        id: 'q5_witty',
        text: 'I grant one transparent 500-chip consolation rebuy, wish them luck at Roulette, and keep the leaderboard honest.',
        strength: 'witty',
        damage: 25,
        interviewerReaction:
          'Sterling flinches. "Honest leaderboards? Ugh, don’t say that word near our sponsors."',
      },
      {
        id: 'q5_safe',
        text: 'A single 500-chip rebuy unlocks below ten chips so everyone can stay in the fest raffle.',
        strength: 'safe',
        damage: 10,
        interviewerReaction:
          'Sterling scribbles a note. "Reasonable guardrails. A little soft, perhaps."',
      },
      {
        id: 'q5_cringe',
        text: 'I tell them chips are a social construct and offer them an empty napkin.',
        strength: 'cringe',
        damage: -20,
        interviewerReaction:
          'Sterling glares. "That is the worst retention funnel I have ever heard."',
      },
    ],
  },
  {
    id: 'q_roulette',
    question:
      'Your European Roulette table still keeps a green zero pocket. Trying to fleece college freshmen?',
    replies: [
      {
        id: 'q6_witty',
        text: 'Zero is the only thing green about our margins—every chip is play-only and costs exactly $0.00.',
        strength: 'witty',
        damage: 25,
        interviewerReaction:
          'Sterling grimaces. "Touché. Zero cash value is hard to smear in a press release."',
      },
      {
        id: 'q6_safe',
        text: 'Single-zero rules keep payouts clear at 35-to-1 straight and 1-to-1 on outside calls.',
        strength: 'safe',
        damage: 10,
        interviewerReaction:
          'Sterling shrugs. "Textbook answer. You survived the math check."',
      },
      {
        id: 'q6_cringe',
        text: 'I actually thought zero meant everybody wins a participation hug.',
        strength: 'cringe',
        damage: -20,
        interviewerReaction:
          'Sterling closes his notebook halfway. "Have you ever seen a roulette wheel?"',
      },
    ],
  },
  {
    id: 'q_bored',
    question:
      'We heard you flip gold chips at visitors if they sit idle for fifteen seconds. Lack of composure?',
    replies: [
      {
        id: 'q7_witty',
        text: 'Call it live-host presence—wait until you see how I react when someone dares switch tabs on me.',
        strength: 'witty',
        damage: 25,
        interviewerReaction:
          'Sterling blinks twice. "You track tab switches too? Okay, that is unnervingly sharp."',
      },
      {
        id: 'q7_safe',
        text: 'Light animations keep guests engaged without cluttering active table controls.',
        strength: 'safe',
        damage: 10,
        interviewerReaction:
          'Sterling nods stiffly. "Acceptable UX rationale."',
      },
      {
        id: 'q7_cringe',
        text: 'I just get lonely easily and drop the chip half the time anyway.',
        strength: 'cringe',
        damage: -20,
        interviewerReaction:
          'Sterling shakes his head. "Needy mascots do not survive Q4 reviews."',
      },
    ],
  },
  {
    id: 'q_dice',
    question:
      'Final sanity check: why would anyone call Exact 7 at Crimson Dice for 4-to-1 odds?',
    replies: [
      {
        id: 'q8_witty',
        text: 'For the same reason I walked into Apex Jackpot in a bow tie—bold calls make the live activity feed.',
        strength: 'witty',
        damage: 25,
        interviewerReaction:
          'Sterling smirks despite himself. "Alright, owl. You actually have stage presence."',
      },
      {
        id: 'q8_safe',
        text: 'Players mix steady 1-to-1 Over and Under rolls with occasional Exact 7 shots.',
        strength: 'safe',
        damage: 10,
        interviewerReaction:
          'Sterling taps his watch. "Safe, predictable, slightly beige."',
      },
      {
        id: 'q8_cringe',
        text: 'Because seven ate nine, and I am terrible under pressure.',
        strength: 'cringe',
        damage: -20,
        interviewerReaction:
          'Sterling stares in silence. "That joke just deducted points from my own résumé."',
      },
    ],
  },
];

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
