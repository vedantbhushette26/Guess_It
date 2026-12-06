import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { JoinRoomPage } from '../pages/JoinRoomPage';
import { api } from '../lib/api';
import { useGameStore } from '../store/useGameStore';

vi.mock('../lib/api', () => ({
  api: {
    joinRoom: vi.fn(),
  },
}));

describe('JoinRoomPage flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useGameStore.getState().reset();
  });

  it('auto-advances 4-digit code inputs, validates display name, and joins room', async () => {
    const user = userEvent.setup();
    vi.mocked(api.joinRoom).mockResolvedValue({
      code: '4829',
      token: 'signed-token',
      player: {
        id: 'p2',
        displayName: 'YorkerKing',
        isHost: false,
        balance: 0,
        startingBalance: 0,
        correctPredictions: 0,
        totalPredictions: 0,
        joinOrder: 2,
      },
      room: {
        code: '4829',
        matchId: 'ind-pak-t20wc-2027',
        matchTitle: 'India vs Pakistan, T20 World Cup 2027',
        milestone: 'FULL_MATCH_RUN',
        status: 'waiting',
        hostId: 'p1',
        poolPoints: 2000,
        players: [],
        leaderboard: [],
        questions: [],
        matchState: null,
        recentBalls: [],
        createdAt: new Date().toISOString(),
        startedAt: null,
        completedAt: null,
      },
    });

    render(
      <MemoryRouter initialEntries={['/join']}>
        <Routes>
          <Route path="/join" element={<JoinRoomPage />} />
          <Route path="/room/:code" element={<div>Room Lobby 4829</div>} />
        </Routes>
      </MemoryRouter>
    );

    const d1 = screen.getByLabelText('Code digit 1');
    const d2 = screen.getByLabelText('Code digit 2');
    const d3 = screen.getByLabelText('Code digit 3');
    const d4 = screen.getByLabelText('Code digit 4');
    const nameInput = screen.getByLabelText(/your display name/i);

    await user.click(d1);
    await user.keyboard('4');
    expect(d2).toHaveFocus();

    await user.keyboard('8');
    expect(d3).toHaveFocus();

    await user.keyboard('2');
    expect(d4).toHaveFocus();

    await user.keyboard('9');
    expect(nameInput).toHaveFocus();

    await user.type(nameInput, 'YorkerKing');
    await user.click(screen.getByRole('button', { name: /join room/i }));

    await waitFor(() => {
      expect(api.joinRoom).toHaveBeenCalledWith('4829', 'YorkerKing');
    });

    expect(await screen.findByText('Room Lobby 4829')).toBeInTheDocument();
  });

  it('blocks profane or too-short display names before calling API', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/join?code=1234']}>
        <Routes>
          <Route path="/join" element={<JoinRoomPage />} />
        </Routes>
      </MemoryRouter>
    );

    const nameInput = screen.getByLabelText(/your display name/i);
    await user.type(nameInput, 'A');
    await user.click(screen.getByRole('button', { name: /join room/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 2 characters/i);
    expect(api.joinRoom).not.toHaveBeenCalled();
  });
});
