import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export interface PlayerTokenPayload {
  playerId: string;
  roomCode: string;
  isHost: boolean;
  displayName: string;
}

export function signPlayerToken(payload: PlayerTokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '12h' });
}

export function verifyPlayerToken(token: string): PlayerTokenPayload | null {
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as PlayerTokenPayload;
    if (!decoded || typeof decoded.playerId !== 'string' || typeof decoded.roomCode !== 'string') {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token.trim();
}
