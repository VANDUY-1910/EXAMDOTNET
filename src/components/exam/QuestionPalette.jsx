import { Clock, Flag, Send, Sparkles } from 'lucide-react';

function formatTime(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function QuestionPalette({
  questions,
  currentIndex,
  answers,
  flaggedIds,
  mode,
  remainingSeconds,
  elapsedSeconds,
  answeredCount,
  onSelectQuestion,
  onSubmit,
}) {
  const isLowTime = mode === 'exam' && remainingSeconds <= 60;
  const flaggedCount = flaggedIds.length;

  return (
    <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      {mode === 'exam' ? (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
            isLowTime
              ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
              : 'border-indigo-100 bg-indigo-50/70 text-indigo-900 dark:border-indigo-900/70 dark:bg-indigo-950/50 dark:text-indigo-200'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
            <Clock
              className={`h-4 w-4 ${
                isLowTime
                  ? 'animate-pulse text-rose-600 dark:text-rose-400'
                  : 'text-indigo-600 dark:text-indigo-400'
              }`}
            />
            <span>Thời gian còn lại</span>
          </div>
          <span className="font-mono text-lg font-extrabold">{formatTime(remainingSeconds)}</span>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Chế độ ôn tập</span>
          </div>
          <span className="font-mono text-sm font-bold">{formatTime(elapsedSeconds)}</span>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Danh sách câu hỏi</h3>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {answeredCount}/{questions.length} đã làm
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Bấm vào số câu để chuyển nhanh
        </p>
      </div>

      <div className="grid max-h-72 grid-cols-5 gap-2 overflow-y-auto pr-1 sm:grid-cols-6 lg:grid-cols-5">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = Boolean(answers[q.id]);
          const isFlagged = flaggedIds.includes(q.id);

          let btnClass =
            'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500';
          if (isCurrent) {
            btnClass =
              'border-indigo-600 bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-200 dark:ring-indigo-900';
          } else if (isFlagged) {
            btnClass =
              'border-amber-400 bg-amber-100 text-amber-900 hover:border-amber-500 dark:border-amber-600 dark:bg-amber-950/70 dark:text-amber-200';
          } else if (isAnswered) {
            btnClass =
              'border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-400 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelectQuestion(idx)}
              className={`relative flex h-10 items-center justify-center rounded-xl border text-sm font-semibold transition ${btnClass}`}
            >
              {idx + 1}
              {isFlagged && (
                <Flag
                  className={`absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-white p-0.5 dark:bg-slate-900 ${
                    isCurrent
                      ? 'fill-amber-400 text-amber-500'
                      : 'fill-amber-500 text-amber-600 dark:text-amber-400'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded border border-indigo-600 bg-indigo-600" />
          <span>Đang xem</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded border border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/60" />
          <span>Đã làm ({answeredCount})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded border border-amber-400 bg-amber-100 dark:border-amber-600 dark:bg-amber-950/70" />
          <span>Đã cắm cờ ({flaggedCount})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800" />
          <span>Chưa làm ({questions.length - answeredCount})</span>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={onSubmit}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Send className="h-4 w-4" />
          <span>Nộp bài</span>
        </button>
      </div>
    </aside>
  );
}
