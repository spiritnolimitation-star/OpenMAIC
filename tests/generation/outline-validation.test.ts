import { describe, expect, it } from 'vitest';
import {
  MAX_OUTLINE_OUTPUT_TOKENS,
  normalizeGeneratedOutline,
  resolveOutlineOutputTokenLimit,
} from '@/lib/generation/outline-validation';

describe('normalizeGeneratedOutline', () => {
  it('derives a missing title from the description', () => {
    const outline = normalizeGeneratedOutline(
      {
        type: 'slide',
        description: 'Grace is covenant favor.',
        keyPoints: ['  chen  ', null, 7],
      },
      3,
    );

    expect(outline).toMatchObject({
      type: 'slide',
      title: 'Grace is covenant favor.',
      description: 'Grace is covenant favor.',
      keyPoints: ['chen'],
      order: 3,
    });
  });

  it('falls back to a safe slide and fills required content fields', () => {
    const outline = normalizeGeneratedOutline(
      {
        type: 'unexpected',
        title: '  Biblical grace  ',
      },
      1,
    );

    expect(outline).toMatchObject({
      type: 'slide',
      title: 'Biblical grace',
      description: 'Biblical grace',
      keyPoints: ['Biblical grace'],
      order: 1,
    });
  });

  it('rejects objects with no usable teaching content', () => {
    expect(normalizeGeneratedOutline({ type: 'slide', title: null }, 1)).toBeNull();
    expect(normalizeGeneratedOutline(null, 1)).toBeNull();
  });
});

describe('resolveOutlineOutputTokenLimit', () => {
  it('caps oversized model output windows for outline generation', () => {
    expect(resolveOutlineOutputTokenLimit(393_216)).toBe(MAX_OUTLINE_OUTPUT_TOKENS);
  });

  it('preserves smaller valid limits and supplies a safe default', () => {
    expect(resolveOutlineOutputTokenLimit(8_192)).toBe(8_192);
    expect(resolveOutlineOutputTokenLimit(undefined)).toBe(MAX_OUTLINE_OUTPUT_TOKENS);
  });
});
