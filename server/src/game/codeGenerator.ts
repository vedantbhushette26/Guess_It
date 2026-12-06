const TOTAL_CODES = 10000;

/**
 * Generates a unique 4-digit numeric room code ("0000" - "9999") not present
 * in activeCodes. Retries on collision and falls back to scanning free codes
 * if random probing hits repeated collisions.
 */
export function generateRoomCode(
  activeCodes: ReadonlySet<string>,
  randomFn: () => number = Math.random,
  maxRandomAttempts = 200
): string {
  if (activeCodes.size >= TOTAL_CODES) {
    throw new Error('All 4-digit room codes are currently in use. Please try again later.');
  }

  for (let attempt = 0; attempt < maxRandomAttempts; attempt++) {
    const num = Math.floor(randomFn() * TOTAL_CODES);
    const code = String(num).padStart(4, '0');
    if (!activeCodes.has(code)) {
      return code;
    }
  }

  // Fallback linear probe from a random offset when code space is heavily occupied
  const start = Math.floor(randomFn() * TOTAL_CODES);
  for (let offset = 0; offset < TOTAL_CODES; offset++) {
    const candidate = String((start + offset) % TOTAL_CODES).padStart(4, '0');
    if (!activeCodes.has(candidate)) {
      return candidate;
    }
  }

  throw new Error('All 4-digit room codes are currently in use. Please try again later.');
}
