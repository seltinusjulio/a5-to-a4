import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ToastProvider } from '../../context/ToastContext';
import { GlobalErrorHandler, isIgnoredGlobalError } from '../GlobalErrorHandler';

describe('GlobalErrorHandler', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('filters harmless ResizeObserver, WebSocket, and AbortError noise', () => {
    expect(
      isIgnoredGlobalError(new Error('ResizeObserver loop completed with undelivered notifications.'))
    ).toBe(true);
    expect(isIgnoredGlobalError(new Error('WebSocket connection closed'))).toBe(true);
    expect(isIgnoredGlobalError(new DOMException('Cancelled', 'AbortError'))).toBe(true);
    expect(isIgnoredGlobalError(new Error('Unexpected PDF worker crash'))).toBe(false);
  });

  it('surfaces unhandled promise rejections via toast and deduplicates rapid repeats', () => {
    render(
      <ToastProvider>
        <GlobalErrorHandler />
      </ToastProvider>
    );

    const dispatchRejection = (reason: unknown) => {
      const event = new Event('unhandledrejection') as PromiseRejectionEvent;
      Object.defineProperty(event, 'reason', { value: reason });
      window.dispatchEvent(event);
    };

    act(() => {
      dispatchRejection(new Error('Worker gagal menginisialisasi memori'));
      // Rapid duplicate should be suppressed within cooldown window
      dispatchRejection(new Error('Worker gagal menginisialisasi memori'));
    });

    const toasts = screen.getAllByText('Gangguan Operasi Latar Belakang');
    expect(toasts).toHaveLength(1);
    expect(screen.getByText(/Worker gagal menginisialisasi memori/)).toBeTruthy();
  });

  it('classifies disk write errors caught globally into friendly filesystem toasts', () => {
    render(
      <ToastProvider>
        <GlobalErrorHandler />
      </ToastProvider>
    );

    act(() => {
      const errEvent = new ErrorEvent('error', {
        error: new Error('ENOSPC: no space left on device'),
        message: 'ENOSPC: no space left on device',
      });
      window.dispatchEvent(errEvent);
    });

    expect(screen.getByText('Ruang Penyimpanan Penuh')).toBeTruthy();
  });
});
