// Single-source-of-truth geometry for the 4 optional subtle cover staple & fold guide dots
// Printed exclusively along the center spine axis of Sheet 1 Front (outer cover) on A4 Landscape.

export const A4_WIDTH_MM = 297;
export const A4_HEIGHT_MM = 210;
export const A4_SPINE_X_MM = A4_WIDTH_MM / 2; // 148.5 mm

const MM_TO_PT = 72 / 25.4;

/**
 * Standard precision saddle-stitch layout for A5 booklets (210 mm spine height):
 * - Two staples centered symmetrically at 25% (52.5 mm) and 75% (157.5 mm) of spine height
 * - Standard 12 mm staple crown leg spacing (±6 mm from each staple center)
 * - Resulting 4 leg entry/exit points from top edge: 46.5, 58.5, 151.5, 163.5 mm
 */
export const COVER_STAPLE_CENTERS_MM = [52.5, 157.5] as const;
export const COVER_STAPLE_CROWN_MM = 12;

export const COVER_STAPLE_DOT_Y_FROM_TOP_MM = [
  COVER_STAPLE_CENTERS_MM[0] - COVER_STAPLE_CROWN_MM / 2, // 46.5 mm
  COVER_STAPLE_CENTERS_MM[0] + COVER_STAPLE_CROWN_MM / 2, // 58.5 mm
  COVER_STAPLE_CENTERS_MM[1] - COVER_STAPLE_CROWN_MM / 2, // 151.5 mm
  COVER_STAPLE_CENTERS_MM[1] + COVER_STAPLE_CROWN_MM / 2, // 163.5 mm
] as const;

export interface CoverStapleDotPosition {
  index: number;
  pairIndex: 0 | 1;
  yFromTopMm: number;
  yRatioFromTop: number; // 0 (top) .. 1 (bottom)
  yPercentFromTop: number; // 0 .. 100
  yPtFromBottom: number; // PostScript points from bottom edge (pdf-lib coordinate space)
}

export const COVER_STAPLE_DOT_POSITIONS: readonly CoverStapleDotPosition[] =
  COVER_STAPLE_DOT_Y_FROM_TOP_MM.map((yFromTopMm, index) => ({
    index,
    pairIndex: index < 2 ? 0 : 1,
    yFromTopMm,
    yRatioFromTop: yFromTopMm / A4_HEIGHT_MM,
    yPercentFromTop: (yFromTopMm / A4_HEIGHT_MM) * 100,
    yPtFromBottom: (A4_HEIGHT_MM - yFromTopMm) * MM_TO_PT,
  }));

// Subtle dot sizing & neutral ink tone (0.8 mm diameter ≈ 1.134 pt radius)
export const COVER_STAPLE_DOT_DIAMETER_MM = 0.8;
export const COVER_STAPLE_DOT_RADIUS_PT = (COVER_STAPLE_DOT_DIAMETER_MM / 2) * MM_TO_PT;
export const COVER_STAPLE_DOT_PDF_RGB = { r: 0.45, g: 0.45, b: 0.48 } as const;

/**
 * Cover staple dots are strictly printed ONLY on the outer cover surface:
 * Sheet 1, Front side.
 */
export function shouldRenderCoverStapleDots(
  sheetNumber: number,
  side: 'front' | 'back',
  showCoverStapleDots?: boolean
): boolean {
  return Boolean(showCoverStapleDots) && sheetNumber === 1 && side === 'front';
}
