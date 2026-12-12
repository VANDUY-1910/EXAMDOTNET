import { ArrowLeft, Clock, Send } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';

function formatTime(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ExamHeader({
  title,
  mode,
  answeredCount,
  totalCount,
  remainingSeconds,
  theme,
  onToggleTheme,
  onExit,
  onSubmit,
}) {
  const isLowTime = mode === 'exam' && remainingSeconds <= 60;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:px-3 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Thoát</span>
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">
              {title}
            </h1>
            <p className="truncate text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
              {mode === 'practice' ? 'Ôn tập' : 'Thi thử'} •{' '}
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {answeredCount}/{totalCount}
              </span>{' '}
              • <span className="text-emerald-600 dark:text-emerald-400">Tự động lưu</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {mode === 'exam' && (
            <div
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-xs font-semibold sm:gap-1.5 sm:px-3 sm:text-sm ${
                isLowTime
                  ? 'animate-pulse border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {formatTime(remainingSeconds)}
            </div>
          )}

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />

          <button
            type="button"
            onClick={onSubmit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:px-4 sm:text-sm"
          >
            <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Nộp bài</span>
          </button>
        </div>
      </div>
    </header>
  );
}
