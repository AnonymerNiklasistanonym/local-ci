import { describe, expect, it } from 'vite-plus/test';

import { humanTimeDuration } from './humanTimeDuration.js';

describe('humanTimeDuration', () => {
  it('ms', () => {
    expect(humanTimeDuration(0)).toBe('0ms');
    expect(humanTimeDuration(1)).toBe('1ms');
    expect(humanTimeDuration(10)).toBe('10ms');
    expect(humanTimeDuration(100)).toBe('100ms');
    expect(humanTimeDuration(999)).toBe('999ms');
    // Rounding always down
    expect(humanTimeDuration(10.9)).toBe('10ms');
    expect(humanTimeDuration(11.0)).toBe('11ms');
    expect(humanTimeDuration(11.1)).toBe('11ms');
  });
  it('s', () => {
    expect(humanTimeDuration(1000)).toBe('1s');
    expect(humanTimeDuration(1500)).toBe('1s');
    expect(humanTimeDuration(1999)).toBe('1s');
    expect(humanTimeDuration(2000)).toBe('2s');
    expect(humanTimeDuration(60000 - 1)).toBe('59s');
  });
  it('min', () => {
    expect(humanTimeDuration(60000)).toBe('1min 0s');
    expect(humanTimeDuration(65000)).toBe('1min 5s');
  });
  it('h', () => {
    expect(humanTimeDuration(60000 * 60)).toBe('1h 0min');
    expect(humanTimeDuration(60000 * 90)).toBe('1h 30min');
  });
});
