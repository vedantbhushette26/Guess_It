import {
  QUESTION_MULTIPLIERS,
  type InningsState,
  type QuestionType,
} from '@guess-it/shared';

export interface GeneratedQuestionSpec {
  overIndex: number;
  type: QuestionType;
  prompt: string;
  options: string[];
  multiplier: number;
  targetBatter: string | null;
  targetBowler: string | null;
  triggerBallIndex: number;
  opensAt: Date;
  locksAt: Date;
}

const OVER_TYPE_PAIRS: ReadonlyArray<[QuestionType, QuestionType]> = [
  ['NEXT_OVER_RUNS', 'BOUNDARY'],
  ['WICKET', 'BATTER_RUNS'],
  ['NEXT_OVER_RUNS', 'WICKET'],
  ['BOUNDARY', 'BATTER_RUNS'],
];

export function buildQuestionSpec(params: {
  overIndex: number;
  type: QuestionType;
  inningsState: InningsState;
  triggerBallIndex: number;
  opensAt: Date;
  locksAt: Date;
}): GeneratedQuestionSpec {
  const { overIndex, type, inningsState, triggerBallIndex, opensAt, locksAt } = params;
  const batter = inningsState.currentBatter;
  const bowler = inningsState.currentBowler;

  switch (type) {
    case 'NEXT_OVER_RUNS':
      return {
        overIndex,
        type,
        prompt: `How many runs will ${bowler} concede in the next over?`,
        options: ['0-4', '5-9', '10+'],
        multiplier: QUESTION_MULTIPLIERS.NEXT_OVER_RUNS,
        targetBatter: null,
        targetBowler: bowler,
        triggerBallIndex,
        opensAt,
        locksAt,
      };
    case 'BOUNDARY':
      return {
        overIndex,
        type,
        prompt: `Will ${batter} hit a four or six in the next over?`,
        options: ['Yes', 'No'],
        multiplier: QUESTION_MULTIPLIERS.BOUNDARY,
        targetBatter: batter,
        targetBowler: null,
        triggerBallIndex,
        opensAt,
        locksAt,
      };
    case 'WICKET':
      return {
        overIndex,
        type,
        prompt: 'Will a wicket fall in the next over?',
        options: ['Yes', 'No'],
        multiplier: QUESTION_MULTIPLIERS.WICKET,
        targetBatter: null,
        targetBowler: null,
        triggerBallIndex,
        opensAt,
        locksAt,
      };
    case 'BATTER_RUNS':
      return {
        overIndex,
        type,
        prompt: `Will ${batter} score 10+ runs in the next 6 balls?`,
        options: ['Yes', 'No'],
        multiplier: QUESTION_MULTIPLIERS.BATTER_RUNS,
        targetBatter: batter,
        targetBowler: null,
        triggerBallIndex,
        opensAt,
        locksAt,
      };
  }
}

/**
 * Generates up to two non-duplicate questions for the upcoming over.
 * Never generates a question if the match is already complete or the over already
 * has balls bowled (outcome partially known).
 */
export function generateQuestionsForOver(params: {
  overIndex: number;
  inningsState: InningsState;
  existingTypesForOver?: ReadonlySet<QuestionType>;
  triggerBallIndex: number;
  opensAt: Date;
  locksAt: Date;
  maxPerOver?: number;
}): GeneratedQuestionSpec[] {
  const {
    overIndex,
    inningsState,
    existingTypesForOver = new Set<QuestionType>(),
    triggerBallIndex,
    opensAt,
    locksAt,
    maxPerOver = 2,
  } = params;

  if (inningsState.isMatchComplete) {
    return [];
  }

  // Only generate at the start of an over (0 balls delivered in current over)
  if (inningsState.ballsInCurrentOver !== 0) {
    return [];
  }

  const remainingSlots = Math.max(0, maxPerOver - existingTypesForOver.size);
  if (remainingSlots === 0) {
    return [];
  }

  const pair = OVER_TYPE_PAIRS[overIndex % OVER_TYPE_PAIRS.length];
  const created: GeneratedQuestionSpec[] = [];

  for (const type of pair) {
    if (created.length >= remainingSlots) break;
    if (existingTypesForOver.has(type)) continue;

    created.push(
      buildQuestionSpec({
        overIndex,
        type,
        inningsState,
        triggerBallIndex,
        opensAt,
        locksAt,
      })
    );
  }

  return created;
}
