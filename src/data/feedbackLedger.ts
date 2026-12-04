import type {EraMode} from '../types/casino';

export const RAW_FEEDBACK_LEDGER_LINES = [
  'III;1796235900;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW93bC8xMjA=;Used it at 2 AM. It judged me silently. Still useful.',
  'IV;1795870800;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW1vbS8xMjA=;My mom found this site. Now she uses it more than me.',
  'V;1796262600;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWJvc3MvMTIw;Found what I needed faster than my excuses.',
  'II;1795967100;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLXNwaW4vMTIw;.won sdneirf tseb era I dna rennips gnidaol ehT',
  'V;1796112600;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWVuZW15LzEyMA==;Recommended it to my enemies. Now they\'re productive.',
] as const;

export interface DecodedFeedbackItem {
  id: string;
  romanRating: string;
  rating: number;
  timestamp: number;
  istDate: string;
  photoUrl: string;
  reviewerLabel: string;
  comment: string;
  wasReversed: boolean;
  mascotReaction: string;
  isUserAdded?: boolean;
}

export type LedgerMood = 'HAPPY' | 'NEUTRAL' | 'SAD';

export function romanToNumber(roman: string): number {
  const map: Record<string, number> = {
    I: 1,
    V: 5,
    X: 10,
    L: 50,
    C: 100,
    D: 500,
    M: 1000,
  };
  const upper = roman.trim().toUpperCase();
  let total = 0;
  for (let i = 0; i < upper.length; i++) {
    const curr = map[upper[i]] ?? 0;
    const next = map[upper[i + 1]] ?? 0;
    if (curr < next) {
      total -= curr;
    } else {
      total += curr;
    }
  }
  return Math.max(1, Math.min(5, total || 3));
}

export function numberToRoman(num: number): string {
  const table: Record<number, string> = {
    1: 'I',
    2: 'II',
    3: 'III',
    4: 'IV',
    5: 'V',
  };
  return table[Math.round(num)] ?? 'III';
}

export function decodeBase64Url(encoded: string): string {
  const clean = encoded.trim();
  try {
    return typeof window !== 'undefined' ? window.atob(clean) : atob(clean);
  } catch {
    return '';
  }
}

export function formatUnixSecondsToIST(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000);
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${formatted} IST`;
}

export function decodeReversedIfNeeded(rawComment: string): {
  text: string;
  wasReversed: boolean;
} {
  const trimmed = rawComment.trim();
  const startsWithPunctuation = /^[.!?]/.test(trimmed);
  const endsWithUpperLetter = /[A-Z]$/.test(trimmed);
  if (startsWithPunctuation && endsWithUpperLetter) {
    return {
      text: trimmed.split('').reverse().join(''),
      wasReversed: true,
    };
  }
  return {text: trimmed, wasReversed: false};
}

function inferReviewerLabel(photoUrl: string, idx: number): string {
  const seedMatch = photoUrl.match(/\/seed\/([^/]+)/);
  if (seedMatch?.[1]) {
    const slug = seedMatch[1].replace(/^sns-/, '');
    const map: Record<string, string> = {
      owl: 'Night-Owl Player',
      mom: 'Campus Family Guest',
      boss: 'High-Roller Patron',
      spin: 'Roulette Waiter',
      enemy: 'Rival Dorm Captain',
    };
    return map[slug] ?? `Fest Guest ${slug}`;
  }
  return `Student Guest #${idx + 1}`;
}

export function buildMascotReaction(
  rating: number,
  comment: string,
  era: EraMode = 'now'
): string {
  const lower = comment.toLowerCase();

  if (lower.includes('2 am') || lower.includes('judged me')) {
    return era === '1999'
      ? 'Dial-up at 2 AM is peak dedication. And yes, owls see everything.'
      : era === '2077'
        ? '2 AM nocturnal telemetry logged. Judgement is strictly built into my optics.'
        : 'Owls operate best at 2 AM. Silent judgment is complimentary with every hand.';
  }
  if (lower.includes('mom')) {
    return era === '2010'
      ? 'Tell your mom to send us a Web 2.0 friend request—she plays smarter than half the dorm.'
      : 'Your mom clearly reads the Blackjack odds better than you. Respect.';
  }
  if (lower.includes('excuses')) {
    return era === '2077'
      ? 'Zero-latency table routing beats excuses at 99.4% efficiency.'
      : 'Five stars and faster than an alibi—that is how Union Royale runs.';
  }
  if (lower.includes('loading spinner') || lower.includes('best friends')) {
    return era === '1999'
      ? 'Written backwards AND roasting our 56k loading spinner? Brutal, yet fair.'
      : 'You wrote that backwards AND insulted our spinner? Two stars stings, friend.';
  }
  if (lower.includes('enemies') || lower.includes('productive')) {
    return 'Turning campus rivals into high-performing chip leaders—five-star diplomacy.';
  }

  if (rating >= 4) {
    return 'Five-star polish right there! My feathers are practically beaming.';
  }
  if (rating === 3) {
    return 'Three stars—a polite nod from the pit. Room to climb toward five.';
  }
  return 'Oof, under three stars hurts my monocle. We will tighten up the felt!';
}

export function getMoodFromAverage(average: number): LedgerMood {
  if (average >= 4) return 'HAPPY';
  if (average >= 3) return 'NEUTRAL';
  return 'SAD';
}

export function decodeFeedbackLedger(era: EraMode = 'now'): DecodedFeedbackItem[] {
  const items = RAW_FEEDBACK_LEDGER_LINES.map((line, idx) => {
    const [romanRaw = 'III', tsRaw = '0', photoB64 = '', ...commentParts] = line.split(';');
    const rating = romanToNumber(romanRaw);
    const timestamp = Number.parseInt(tsRaw, 10) || 0;
    const photoUrl = decodeBase64Url(photoB64);
    const {text, wasReversed} = decodeReversedIfNeeded(commentParts.join(';'));
    return {
      id: `archive-${timestamp}-${idx}`,
      romanRating: romanRaw.trim().toUpperCase(),
      rating,
      timestamp,
      istDate: formatUnixSecondsToIST(timestamp),
      photoUrl,
      reviewerLabel: inferReviewerLabel(photoUrl, idx),
      comment: text,
      wasReversed,
      mascotReaction: buildMascotReaction(rating, text, era),
    };
  });

  // Sort newest first
  return items.sort((a, b) => b.timestamp - a.timestamp);
}
