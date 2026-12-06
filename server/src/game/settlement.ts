import type { BallEvent, QuestionType } from '@guess-it/shared';

export interface QuestionEvalInput {
  type: QuestionType;
  targetBatter?: string | null;
  multiplier: number;
}

export interface PredictionEvalInput {
  id: string;
  playerId: string;
  choice: string | null;
  stake: number;
  passed: boolean;
}

export interface PredictionSettlementOutcome {
  predictionId: string;
  playerId: string;
  choice: string | null;
  passed: boolean;
  stake: number;
  isCorrect: boolean;
  payout: number;
  net: number;
}

/**
 * Determines the authoritative winning option from the over's completed ball events.
 */
export function evaluateQuestionOutcome(
  question: Pick<QuestionEvalInput, 'type' | 'targetBatter'>,
  overBalls: readonly BallEvent[]
): string {
  switch (question.type) {
    case 'NEXT_OVER_RUNS': {
      const totalRuns = overBalls.reduce((sum, b) => sum + b.runs + b.extras, 0);
      if (totalRuns <= 4) return '0-4';
      if (totalRuns <= 9) return '5-9';
      return '10+';
    }
    case 'BOUNDARY': {
      const hitBoundary = overBalls.some(
        (b) =>
          (!question.targetBatter || b.batter === question.targetBatter) &&
          (b.boundary === 4 || b.boundary === 6)
      );
      return hitBoundary ? 'Yes' : 'No';
    }
    case 'WICKET': {
      const fell = overBalls.some((b) => b.wicket === true);
      return fell ? 'Yes' : 'No';
    }
    case 'BATTER_RUNS': {
      const batterRuns = overBalls
        .filter((b) => !question.targetBatter || b.batter === question.targetBatter)
        .reduce((sum, b) => sum + b.runs, 0);
      return batterRuns >= 10 ? 'Yes' : 'No';
    }
  }
}

/**
 * Calculates payout for a single prediction.
 * Correct predictions return total payout = round(stake * multiplier) (stake + winnings).
 * Incorrect predictions lose the stake (already deducted on submission, so payout = 0).
 */
export function calculatePayout(params: {
  passed: boolean;
  choice: string | null;
  stake: number;
  correctOption: string;
  multiplier: number;
}): { isCorrect: boolean; payout: number; net: number } {
  const { passed, choice, stake, correctOption, multiplier } = params;

  if (passed || !choice || stake <= 0) {
    return { isCorrect: false, payout: 0, net: 0 };
  }

  if (choice === correctOption) {
    const payout = Math.round(stake * multiplier);
    return {
      isCorrect: true,
      payout,
      net: payout - stake,
    };
  }

  return {
    isCorrect: false,
    payout: 0,
    net: -stake,
  };
}

export function settleQuestionPure(
  question: QuestionEvalInput,
  overBalls: readonly BallEvent[],
  predictions: readonly PredictionEvalInput[]
): {
  correctOption: string;
  outcomes: PredictionSettlementOutcome[];
} {
  const correctOption = evaluateQuestionOutcome(question, overBalls);
  const outcomes: PredictionSettlementOutcome[] = predictions.map((pred) => {
    const { isCorrect, payout, net } = calculatePayout({
      passed: pred.passed,
      choice: pred.choice,
      stake: pred.stake,
      correctOption,
      multiplier: question.multiplier,
    });

    return {
      predictionId: pred.id,
      playerId: pred.playerId,
      choice: pred.choice,
      passed: pred.passed,
      stake: pred.stake,
      isCorrect,
      payout,
      net,
    };
  });

  return { correctOption, outcomes };
}
