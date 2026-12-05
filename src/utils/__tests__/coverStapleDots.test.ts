import { describe, it, expect } from 'vitest';
import {
  A4_HEIGHT_MM,
  COVER_STAPLE_CROWN_MM,
  COVER_STAPLE_DOT_POSITIONS,
  COVER_STAPLE_DOT_RADIUS_PT,
  shouldRenderCoverStapleDots,
} from '../coverStapleDots';

describe('coverStapleDots', () => {
  it('defines 4 symmetric staple leg dot positions forming 2 pairs of 12mm crown spacing', () => {
    expect(COVER_STAPLE_DOT_POSITIONS).toHaveLength(4);

    const ys = COVER_STAPLE_DOT_POSITIONS.map((d) => d.yFromTopMm);
    expect(ys).toEqual([46.5, 58.5, 151.5, 163.5]);

    // Each pair has exact 12 mm spacing
    expect(ys[1] - ys[0]).toBeCloseTo(COVER_STAPLE_CROWN_MM, 5);
    expect(ys[3] - ys[2]).toBeCloseTo(COVER_STAPLE_CROWN_MM, 5);

    // Vertically symmetric across the 210 mm spine center
    expect(ys[0] + ys[3]).toBeCloseTo(A4_HEIGHT_MM, 5);
    expect(ys[1] + ys[2]).toBeCloseTo(A4_HEIGHT_MM, 5);

    // Subtle radius (~1.134 pt = 0.4 mm radius / 0.8 mm diameter)
    expect(COVER_STAPLE_DOT_RADIUS_PT).toBeGreaterThan(0.8);
    expect(COVER_STAPLE_DOT_RADIUS_PT).toBeLessThan(1.5);
  });

  it('enables cover staple dots exclusively on Sheet 1 Front when toggled on', () => {
    expect(shouldRenderCoverStapleDots(1, 'front', true)).toBe(true);
    expect(shouldRenderCoverStapleDots(1, 'back', true)).toBe(false);
    expect(shouldRenderCoverStapleDots(2, 'front', true)).toBe(false);
    expect(shouldRenderCoverStapleDots(2, 'back', true)).toBe(false);

    expect(shouldRenderCoverStapleDots(1, 'front', false)).toBe(false);
    expect(shouldRenderCoverStapleDots(1, 'front', undefined)).toBe(false);
  });
});
