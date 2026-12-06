const BLOCKED_WORDS = [
  'asshole',
  'bastard',
  'bitch',
  'bullshit',
  'cock',
  'crap',
  'cunt',
  'damn',
  'dick',
  'douche',
  'fag',
  'fuck',
  'fucker',
  'motherfucker',
  'nigger',
  'nigga',
  'piss',
  'prick',
  'pussy',
  'shit',
  'slut',
  'twat',
  'whore',
  'wanker',
];

function normalizeForFilter(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/[^a-z\s]/g, '');
}

export function containsProfanity(input: string): boolean {
  const normalized = normalizeForFilter(input);
  const compact = normalized.replace(/\s+/g, '');
  const tokens = normalized.split(/\s+/).filter(Boolean);

  for (const word of BLOCKED_WORDS) {
    if (tokens.includes(word)) {
      return true;
    }
    if (word.length >= 4 && compact.includes(word)) {
      return true;
    }
  }
  return false;
}
