import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { BookletSettings } from '../BookletSettings';
import { BookletOptions } from '../../types/booklet';

const baseOptions: BookletOptions = {
  blankPlacement: 'end',
  outerMarginMm: 3,
  gutterMarginMm: 2,
  marginMm: 3,
  showFoldLine: true,
  showCoverStapleDots: false,
  scaleMode: 'fit',
  alignment: 'center',
  sourceDimensionPreset: 'auto',
  customSourceWidthMm: 148,
  customSourceHeightMm: 210,
  compressionLevel: 'balanced',
  autoCropWhiteMargins: false,
  cropPaddingMm: 3,
  cropThreshold: 245,
};

describe('BookletSettings - Cover Staple Dots Toggle', () => {
  afterEach(() => {
    cleanup();
  });

  it('toggles showCoverStapleDots independently without altering showFoldLine', () => {
    const onChange = vi.fn();
    render(
      <BookletSettings
        options={baseOptions}
        onChangeOptions={onChange}
        blankPagesAdded={0}
      />
    );

    const checkbox = screen.getByLabelText(
      /Titik Panduan Lipat & Staples Sampul/i
    ) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        showCoverStapleDots: true,
        showFoldLine: true,
      })
    );
  });
});
