import type { UmpiChatInput } from '@guess-it/shared';
import { llmAdapter } from './overviewAdapter.js';

const CRICKET_GLOSSARY: Array<{ keywords: string[]; answer: string }> = [
  {
    keywords: ['lbw', 'leg before wicket'],
    answer:
      'LBW (Leg Before Wicket) happens when a bowler’s legal delivery hits the batter’s body (usually pads) instead of the bat, and the ball would have gone on to hit the stumps. To be out LBW, the ball must pitch in line with or outside off stump (not outside leg stump), and impact must be in line with the stumps (or outside off if no shot was offered).',
  },
  {
    keywords: ['powerplay', 'power play'],
    answer:
      'In T20 cricket, the Powerplay is the first 6 overs of an innings where only 2 fielders are allowed outside the 30-yard inner circle. This encourages aggressive batting and boundaries early on.',
  },
  {
    keywords: ['free hit', 'no ball', 'noball'],
    answer:
      'A No-Ball is an illegal delivery (such as overstepping the front crease or bowling above waist height on the full) that awards 1 extra run to the batting team. In white-ball cricket, the very next delivery is a Free Hit, where the batter cannot be dismissed bowled, caught, or LBW (only run out, hit the ball twice, or obstructing the field).',
  },
  {
    keywords: ['wide'],
    answer:
      'A Wide is called when the bowler delivers the ball too far outside the batter’s normal reach on the off or leg side. It awards 1 extra run to the batting side and the ball must be re-bowled.',
  },
  {
    keywords: ['yorker'],
    answer:
      'A Yorker is a delivery aimed right at the batter’s feet or the base of the stumps (the popping crease). It is one of the hardest balls to hit for boundaries, especially in the death overs.',
  },
  {
    keywords: ['over', 'overs', '6 balls', 'six balls'],
    answer:
      'An Over in cricket consists of 6 legal deliveries bowled by a single bowler from one end of the pitch. Wides and No-Balls do not count toward the 6 legal balls and must be re-bowled. After an over finishes, a different bowler bowls the next over from the opposite end.',
  },
  {
    keywords: ['wicket', 'out', 'dismissal', 'bowled', 'caught', 'run out', 'stumped'],
    answer:
      'A Wicket falls when a batter is dismissed—most commonly Bowled, Caught, LBW, Run Out, or Stumped. In T20 cricket, an innings ends when 10 wickets fall or all scheduled overs are completed.',
  },
  {
    keywords: ['boundary', 'four', 'six', '4', '6'],
    answer:
      'A Boundary is scored when the batter hits the ball to or over the perimeter rope: 4 runs if it bounces before crossing the rope, and 6 runs if it clears the rope on the full.',
  },
  {
    keywords: ['point', 'split', 'multiplier', '2.0x', '3.0x', 'predict', 'pass', 'rules'],
    answer:
      'In Guess_It, each room starts with 2,000 points split equally when the host starts (any remainder goes to the host). You can predict 10–200 points on a question before ball 1 of the over locks it, or Pass. Yes/No calls return 2.0x and Runs-in-Range calls return 3.0x. Points are for fun only and have no cash value!',
  },
];

function buildUmpiFallback(question: string): string {
  const lower = question.toLowerCase();
  for (const entry of CRICKET_GLOSSARY) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.answer;
    }
  }
  return 'Howzat! I am Your Umpi. Ask me about any cricket rule—like LBW, Powerplay, Free Hit, Wides, Yorkers—or how Guess_It points and multipliers work!';
}

export async function askYourUmpi(input: UmpiChatInput): Promise<{
  reply: string;
  source: 'llm' | 'fallback';
}> {
  const systemPrompt = `You are "Your Umpi", a friendly, knowledgeable cricket umpire and rules guide sitting alongside a Guess_It prediction room.
Explain cricket rules (such as LBW, Powerplay, Free Hit, No-Ball, Wide, Duckworth-Lewis, fielding positions, dismissals) and Guess_It room rules (2,000 points split equally, 10-200 points per call, 2.0x for Yes/No, 3.0x for Runs-in-Range, questions lock at ball 1 of each over) clearly and accurately in 2 to 4 concise sentences.
Never use words like "bet", "wager", "odds", or "cash" (except noting points have no cash value if asked about points).`;

  const historyText = (input.history ?? [])
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Fan' : 'Umpi'}: ${h.text}`)
    .join('\n');

  const userPrompt = historyText
    ? `${historyText}\nFan: ${input.message}`
    : input.message;

  if (llmAdapter.isConfigured()) {
    const llmReply = await llmAdapter.generateText(systemPrompt, userPrompt);
    if (llmReply) {
      return { reply: llmReply, source: 'llm' };
    }
  }

  return {
    reply: buildUmpiFallback(input.message),
    source: 'fallback',
  };
}
