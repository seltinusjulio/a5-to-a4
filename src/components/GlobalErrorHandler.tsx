import React, { useEffect, useRef } from 'react';
import { useToast } from '../context/ToastContext';
import { parseFileSaveError } from '../utils/errorParser';

const IGNORED_ERROR_PATTERNS = [
  /ResizeObserver loop/i,
  /WebSocket/i,
  /vite\/client/i,
  /^Script error\.?$/i,
];

const DEDUPE_COOLDOWN_MS = 4000;

export function isIgnoredGlobalError(error: unknown, fallbackMessage = ''): boolean {
  if (error && typeof error === 'object' && 'name' in error) {
    const name = String((error as { name: unknown }).name);
    if (name === 'AbortError') return true;
  }

  const msg =
    error instanceof Error
      ? error.message
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : fallbackMessage || String(error ?? '');

  if (!msg.trim()) return true;
  return IGNORED_ERROR_PATTERNS.some((pattern) => pattern.test(msg));
}

function extractMessage(error: unknown, fallbackMessage = ''): string {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    const m = String((error as { message: unknown }).message);
    if (m.trim()) return m;
  }
  if (typeof error === 'string' && error.trim()) return error;
  return fallbackMessage;
}

/**
 * Penangkap kesalahan global untuk operasi asinkron (unhandledrejection)
 * dan kesalahan runtime di luar batas render React (window error).
 */
export const GlobalErrorHandler: React.FC = () => {
  const { showError } = useToast();
  const lastReportRef = useRef<{ key: string; timestamp: number }>({ key: '', timestamp: 0 });

  useEffect(() => {
    const reportError = (rawError: unknown, fallbackMessage = '') => {
      if (isIgnoredGlobalError(rawError, fallbackMessage)) {
        return;
      }

      const messageText = extractMessage(rawError, fallbackMessage);
      const now = Date.now();
      const dedupeKey = messageText.slice(0, 120);

      if (
        lastReportRef.current.key === dedupeKey &&
        now - lastReportRef.current.timestamp < DEDUPE_COOLDOWN_MS
      ) {
        return;
      }

      lastReportRef.current = { key: dedupeKey, timestamp: now };
      console.error('GlobalErrorHandler caught unexpected error:', rawError ?? fallbackMessage);

      const diskError = parseFileSaveError(rawError ?? messageText, 'dokumen');
      if (diskError) {
        showError(diskError.title, diskError.message);
        return;
      }

      const conciseDetail =
        messageText && messageText.length <= 140
          ? `Terjadi kendala tak terduga: ${messageText}`
          : 'Terjadi kendala tak terduga saat memproses operasi di latar belakang. Silakan coba ulangi tindakan Anda.';

      showError('Gangguan Operasi Latar Belakang', conciseDetail);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      reportError(event.reason);
    };

    const handleWindowError = (event: ErrorEvent) => {
      reportError(event.error, event.message);
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleWindowError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleWindowError);
    };
  }, [showError]);

  return null;
};
