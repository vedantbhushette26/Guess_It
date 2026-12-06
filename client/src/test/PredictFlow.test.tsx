import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { QuestionPublic } from '@guess-it/shared';
import { QuestionCard } from '../components/QuestionCard';

const mockQuestion: QuestionPublic = {
  id: 'q1',
  roomId: 'r1',
  overIndex: 0,
  type: 'NEXT_OVER_RUNS',
  prompt: 'How many runs will Shaheen Afridi concede in the next over?',
  options: ['0-4', '5-9', '10+'],
  multiplier: 3.0,
  targetBatter: null,
  targetBowler: 'Shaheen Afridi',
  status: 'open',
  opensAt: new Date().toISOString(),
  locksAt: new Date(Date.now() + 20000).toISOString(),
  triggerBallIndex: 0,
  correctOption: null,
  myPrediction: null,
};

describe('QuestionCard predict and pass flows', () => {
  it('allows selecting an option, picking a preset point amount, and submitting prediction', async () => {
    const user = userEvent.setup();
    const onPredict = vi.fn().mockResolvedValue(undefined);
    const onPass = vi.fn().mockResolvedValue(undefined);

    render(
      <QuestionCard
        question={mockQuestion}
        balance={666}
        onPredict={onPredict}
        onPass={onPass}
      />
    );

    await user.click(screen.getByRole('button', { name: '5-9' }));
    await user.click(screen.getByRole('button', { name: '50' }));
    await user.click(screen.getByRole('button', { name: /predict \(50 pts\)/i }));

    await waitFor(() => {
      expect(onPredict).toHaveBeenCalledWith('5-9', 50);
    });
    expect(onPass).not.toHaveBeenCalled();
  });

  it('allows passing on a question', async () => {
    const user = userEvent.setup();
    const onPredict = vi.fn().mockResolvedValue(undefined);
    const onPass = vi.fn().mockResolvedValue(undefined);

    render(
      <QuestionCard
        question={mockQuestion}
        balance={500}
        onPredict={onPredict}
        onPass={onPass}
      />
    );

    await user.click(screen.getByRole('button', { name: /^pass$/i }));

    await waitFor(() => {
      expect(onPass).toHaveBeenCalledTimes(1);
    });
  });

  it('shows a clear message when player has 0 points and disables Predict while keeping Pass enabled', () => {
    render(
      <QuestionCard
        question={mockQuestion}
        balance={0}
        onPredict={vi.fn()}
        onPass={vi.fn()}
      />
    );

    expect(screen.getByText(/you have 0 points and cannot predict/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /predict/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^pass$/i })).toBeEnabled();
  });
});
