import { describe, expect, it } from 'vitest';
import { generateRoomCode } from '../game/codeGenerator.js';

describe('generateRoomCode', () => {
  it('generates a 4-digit numeric string padded with leading zeros', () => {
    const code = generateRoomCode(new Set(), () => 0.0042);
    expect(code).toBe('0042');
    expect(code).toMatch(/^\d{4}$/);
  });

  it('retries on collision and returns a unique active code', () => {
    const active = new Set(['1234', '5678']);
    const seq = [0.1234, 0.5678, 0.4321];
    let i = 0;
    const code = generateRoomCode(active, () => seq[i++] ?? 0.9999);
    expect(code).toBe('4321');
    expect(active.has(code)).toBe(false);
  });

  it('falls back to scanning when random attempts collide', () => {
    const active = new Set<string>();
    for (let n = 0; n < 9999; n++) {
      active.add(String(n).padStart(4, '0'));
    }
    // Only "9999" is free; always return 0 for randomFn to force collisions
    const code = generateRoomCode(active, () => 0, 5);
    expect(code).toBe('9999');
  });

  it('throws a clear error when all 10,000 codes are in use', () => {
    const allCodes = new Set<string>();
    for (let n = 0; n < 10000; n++) {
      allCodes.add(String(n).padStart(4, '0'));
    }
    expect(() => generateRoomCode(allCodes)).toThrow(
      /All 4-digit room codes are currently in use/i
    );
  });
});
