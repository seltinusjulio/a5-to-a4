import React from 'react';
import { Sun, Moon, Printer, Eye } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export type AppWorkspaceMode = 'print' | 'preview';

interface NavbarProps {
  onOpenGuide: () => void;
  onOpenFaq: () => void;
  onOpenWorkings: () => void;
  appMode?: AppWorkspaceMode;
  onChangeAppMode?: (mode: AppWorkspaceMode) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenGuide,
  onOpenFaq,
  onOpenWorkings,
  appMode = 'print',
  onChangeAppMode,
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 bg-[#F5F5F3] dark:bg-[#0D0D0D] border-b border-neutral-900 dark:border-neutral-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href={import.meta.env.BASE_URL}
          className="font-display text-lg font-extrabold tracking-tight text-neutral-950 dark:text-white hover:text-[#D9381E] dark:hover:text-[#F04A2E] transition-colors whitespace-nowrap shrink-0"
        >
          Katern
        </a>

        {/* Zone 2: Mode Switcher + Clean single-line text navigation links */}
        <div className="flex items-center gap-6 min-w-0">
          {onChangeAppMode && (
            <div
              role="group"
              aria-label="Pilih mode kerja"
              data-testid="navbar-mode-switcher"
              className="flex items-center border border-neutral-900 dark:border-neutral-600 text-xs font-semibold shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeAppMode('print')}
                aria-pressed={appMode === 'print'}
                className={`h-8 px-2.5 sm:px-3 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  appMode === 'print'
                    ? 'bg-neutral-950 dark:bg-neutral-100 text-white dark:text-neutral-950'
                    : 'bg-white dark:bg-[#161616] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Mode Cetak</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeAppMode('preview')}
                aria-pressed={appMode === 'preview'}
                className={`h-8 px-2.5 sm:px-3 border-l border-neutral-900 dark:border-neutral-600 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  appMode === 'preview'
                    ? 'bg-[#D9381E] dark:bg-[#F04A2E] text-white'
                    : 'bg-white dark:bg-[#161616] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Mode Pratinjau</span>
              </button>
            </div>
          )}

          {appMode === 'print' && (
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-neutral-700 dark:text-neutral-300">
              <button
                type="button"
                onClick={onOpenGuide}
                className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-4 decoration-neutral-950 dark:decoration-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Panduan Cetak
              </button>
              <button
                type="button"
                onClick={onOpenWorkings}
                className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-4 decoration-neutral-950 dark:decoration-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cara Kerja
              </button>
              <button
                type="button"
                onClick={onOpenFaq}
                className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-4 decoration-neutral-950 dark:decoration-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tanya Jawab
              </button>
            </nav>
          )}
        </div>

        {/* Zone 3: Single utility action (Theme Switcher) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            className="h-9 px-3 border border-neutral-900 dark:border-neutral-700 bg-white dark:bg-[#161616] text-neutral-900 dark:text-neutral-100 hover:bg-neutral-900 hover:text-white dark:hover:bg-neutral-100 dark:hover:text-neutral-950 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Terang</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Gelap</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
