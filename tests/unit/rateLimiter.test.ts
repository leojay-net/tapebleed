import { describe, it, expect } from 'vitest';
import { createRateLimiter } from '../../server/rateLimiter';
import { validateMoodRequest } from '../../api/mood';

const WINDOW_MILLISECONDS = 1000;

describe('createRateLimiter', () => {
  it('allows requests up to the maximum and then refuses', () => {
    const limiter = createRateLimiter(2, WINDOW_MILLISECONDS);
    expect(limiter.isAllowed('client-a', 0)).toBe(true);
    expect(limiter.isAllowed('client-a', 10)).toBe(true);
    expect(limiter.isAllowed('client-a', 20)).toBe(false);
  });

  it('tracks each client separately', () => {
    const limiter = createRateLimiter(1, WINDOW_MILLISECONDS);
    expect(limiter.isAllowed('client-a', 0)).toBe(true);
    expect(limiter.isAllowed('client-b', 0)).toBe(true);
  });

  it('allows a client again after the window passes', () => {
    const limiter = createRateLimiter(1, WINDOW_MILLISECONDS);
    expect(limiter.isAllowed('client-a', 0)).toBe(true);
    expect(limiter.isAllowed('client-a', WINDOW_MILLISECONDS - 1)).toBe(false);
    expect(limiter.isAllowed('client-a', WINDOW_MILLISECONDS + 1)).toBe(true);
  });
});

describe('mood length limit', () => {
  it('rejects a mood longer than the limit', () => {
    expect(validateMoodRequest({ mood: 'x'.repeat(201) })).toEqual({ error: 'MOOD_TOO_LONG' });
  });

  it('accepts a mood at the limit', () => {
    expect(validateMoodRequest({ mood: 'x'.repeat(200) })).toEqual({ mood: 'x'.repeat(200) });
  });
});
