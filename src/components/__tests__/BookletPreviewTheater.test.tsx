import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { BookletPreviewTheater } from '../BookletPreviewTheater';
import { ThemeProvider } from '../../context/ThemeContext';
import { calculateImposition } from '../../utils/imposition';
import { BookletOptions, DocumentMetadata } from '../../types/booklet';

vi.mock('../../utils/pdfRenderer', () => ({
  renderPageThumbnail: vi.fn().mockResolvedValue('data:image/png;base64,stub'),
}));

vi.mock('../../utils/autoCrop', () => ({
  detectPageCropBox: vi.fn().mockResolvedValue({
    x: 0,
    y: 0,
    width: 420,
    height: 595,
    originalWidth: 420,
    originalHeight: 595,
    hasCropped: false,
  }),
}));

const defaultOptions: BookletOptions = {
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
  compressionLevel: 'standard',
  autoCropWhiteMargins: false,
  cropPaddingMm: 3,
  cropThreshold: 245,
};

const baseMetadata: DocumentMetadata = {
  filename: 'katalog-uji.pdf',
  fileSizeBytes: 85_000,
  originalPageCount: 8,
  paddedPageCount: 8,
  blankPagesAdded: 0,
  totalSheets: 2,
  pageWidthPt: 419.53,
  pageHeightPt: 595.28,
  isA5Estimated: true,
  dimensionsDescription: 'A5 Portrait (148 × 210 mm)',
  detectedWidthMm: 148,
  detectedHeightMm: 210,
};

describe('BookletPreviewTheater', () => {
  const onExit = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  const renderTheater = (initialDisplayMode: 'spread' | 'flipbook' = 'spread') => {
    const imposition = calculateImposition(8, defaultOptions, baseMetadata);
    return render(
      <ThemeProvider>
        <BookletPreviewTheater
          imposition={imposition}
          pdfDocument={null}
          onExitToPrintMode={onExit}
          initialDisplayMode={initialDisplayMode}
        />
      </ThemeProvider>
    );
  };

  it('supports keyboard navigation across front cover, spreads, and back cover', () => {
    renderTheater();

    expect(screen.getByTestId('theater-front-cover')).toBeTruthy();
    expect(screen.getByTestId('theater-spread-status').textContent).toBe('Sampul Depan');
    expect(screen.getByTestId('theater-spread-counter').textContent).toBe('0 / 4');

    // ArrowRight -> first open spread (Hal 2 – 3)
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('theater-open-spread')).toBeTruthy();
    expect(screen.getByTestId('theater-spread-status').textContent).toBe('Hal 2 – 3');
    expect(screen.getByTestId('theater-spread-counter').textContent).toBe('1 / 4');

    // Space -> next spread (Hal 4 – 5)
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.getByTestId('theater-spread-status').textContent).toBe('Hal 4 – 5');
    expect(screen.getByTestId('theater-spread-counter').textContent).toBe('2 / 4');

    // Shift+Space -> previous spread (Hal 2 – 3)
    fireEvent.keyDown(window, { key: ' ', shiftKey: true });
    expect(screen.getByTestId('theater-spread-status').textContent).toBe('Hal 2 – 3');

    // End -> jump directly to Back Cover
    fireEvent.keyDown(window, { key: 'End' });
    expect(screen.getByTestId('theater-back-cover')).toBeTruthy();
    expect(screen.getByTestId('theater-spread-status').textContent).toBe('Sampul Belakang');
    expect(screen.getByTestId('theater-spread-counter').textContent).toBe('4 / 4');

    // Home -> jump back to Front Cover
    fireEvent.keyDown(window, { key: 'Home' });
    expect(screen.getByTestId('theater-front-cover')).toBeTruthy();
    expect(screen.getByTestId('theater-spread-counter').textContent).toBe('0 / 4');
  });

  it('switches between Spread 2D and Flipbook 3D via keyboard while syncing spread index', () => {
    renderTheater();

    // Advance to spread 2 (Hal 4 – 5)
    fireEvent.keyDown(window, { key: 'j' });
    fireEvent.keyDown(window, { key: 'j' });
    expect(screen.getByTestId('theater-spread-counter').textContent).toBe('2 / 4');

    // Press '2' to switch to Flipbook 3D — spread index stays synced at 2 / 4
    fireEvent.keyDown(window, { key: '2' });
    expect(screen.getByTestId('theater-flipbook-stage')).toBeTruthy();
    expect(screen.getByTestId('theater-spread-counter').textContent).toBe('2 / 4');
    expect(screen.getByTestId('flipbook-leaf-0').getAttribute('data-flipped')).toBe('true');
    expect(screen.getByTestId('flipbook-leaf-1').getAttribute('data-flipped')).toBe('true');
    expect(screen.getByTestId('flipbook-leaf-2').getAttribute('data-flipped')).toBe('false');

    // Press 'v' to toggle back to Spread 2D
    fireEvent.keyDown(window, { key: 'v' });
    expect(screen.getByTestId('theater-spread-stage')).toBeTruthy();
    expect(screen.getByTestId('theater-spread-status').textContent).toBe('Hal 4 – 5');
  });

  it('controls zoom with +, -, and 0 keys in 2D spread mode', () => {
    renderTheater();

    const zoomReadout = screen.getByTestId('theater-zoom-readout');
    expect(zoomReadout.textContent).toBe('100%');

    fireEvent.keyDown(window, { key: '+' });
    expect(zoomReadout.textContent).toBe('125%');

    fireEvent.keyDown(window, { key: '=' });
    expect(zoomReadout.textContent).toBe('150%');

    fireEvent.keyDown(window, { key: '-' });
    expect(zoomReadout.textContent).toBe('125%');

    fireEvent.keyDown(window, { key: '0' });
    expect(zoomReadout.textContent).toBe('100%');
  });

  it('toggles thin bars with H, opens shortcut help with ?, and handles tiered Escape exit', () => {
    renderTheater();

    const topBar = screen.getByTestId('theater-top-bar');
    const bottomBar = screen.getByTestId('theater-bottom-bar');
    expect(topBar.getAttribute('aria-hidden')).toBe('false');
    expect(bottomBar.getAttribute('aria-hidden')).toBe('false');

    // Press H to hide thin bars
    fireEvent.keyDown(window, { key: 'h' });
    expect(topBar.getAttribute('aria-hidden')).toBe('true');
    expect(bottomBar.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByTestId('restore-theater-bars')).toBeTruthy();

    // Press ? to open shortcut help modal
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByTestId('theater-shortcut-modal')).toBeTruthy();

    // First Esc closes shortcut help modal (bars remain hidden, still in theater)
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('theater-shortcut-modal')).toBeNull();
    expect(topBar.getAttribute('aria-hidden')).toBe('true');
    expect(onExit).not.toHaveBeenCalled();

    // Second Esc restores hidden bars (still in theater)
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(topBar.getAttribute('aria-hidden')).toBe('false');
    expect(onExit).not.toHaveBeenCalled();

    // Third Esc exits back to Print Mode
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('triggers browser fullscreen API on F key cleanly', () => {
    renderTheater();

    const theaterEl = screen.getByTestId('booklet-preview-theater');
    const requestFsMock = vi.fn().mockResolvedValue(undefined);
    theaterEl.requestFullscreen = requestFsMock;

    fireEvent.keyDown(window, { key: 'f' });
    expect(requestFsMock).toHaveBeenCalledTimes(1);
  });

  it('turns pages with mouse wheel scroll in Spread 2D and Flipbook 3D with cooldown throttling', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(10_000));
      renderTheater();

      const stage = screen.getByTestId('theater-spread-stage').parentElement as HTMLElement;
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('0 / 4');

      // Scroll down -> next spread (1 / 4)
      fireEvent.wheel(stage, { deltaY: 100 });
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('1 / 4');
      expect(screen.getByTestId('theater-spread-status').textContent).toBe('Hal 2 – 3');

      // Rapid inertia burst inside cooldown (< 260ms) is ignored
      vi.advanceTimersByTime(100);
      fireEvent.wheel(stage, { deltaY: 100 });
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('1 / 4');

      // After cooldown, scroll down advances to 2 / 4
      vi.advanceTimersByTime(250);
      fireEvent.wheel(stage, { deltaY: 100 });
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('2 / 4');

      // Scroll up goes back to 1 / 4
      vi.advanceTimersByTime(300);
      fireEvent.wheel(stage, { deltaY: -100 });
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('1 / 4');

      // Switch to Flipbook 3D and verify wheel scrolling works there too
      fireEvent.keyDown(window, { key: '2' });
      const flipStage = screen.getByTestId('theater-flipbook-stage').parentElement as HTMLElement;
      vi.advanceTimersByTime(300);
      fireEvent.wheel(flipStage, { deltaY: 100 });
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('2 / 4');
      expect(screen.getByTestId('flipbook-leaf-1').getAttribute('data-flipped')).toBe('true');
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not hijack mouse wheel for page turns when zoomed in, pinching, or help modal is open', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(10_000));
      renderTheater();

      const stage = screen.getByTestId('theater-spread-stage').parentElement as HTMLElement;

      // Zoom in to 125% -> wheel should not flip page
      fireEvent.keyDown(window, { key: '+' });
      expect(screen.getByTestId('theater-zoom-readout').textContent).toBe('125%');
      fireEvent.wheel(stage, { deltaY: 120 });
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('0 / 4');

      // Reset zoom to 100%, test Ctrl+wheel (pinch zoom) -> ignored
      fireEvent.keyDown(window, { key: '0' });
      vi.advanceTimersByTime(300);
      fireEvent.wheel(stage, { deltaY: 120, ctrlKey: true });
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('0 / 4');

      // Open shortcut help modal -> wheel ignored
      fireEvent.keyDown(window, { key: '?' });
      vi.advanceTimersByTime(300);
      fireEvent.wheel(stage, { deltaY: 120 });
      expect(screen.getByTestId('theater-spread-counter').textContent).toBe('0 / 4');
    } finally {
      vi.useRealTimers();
    }
  });
});
