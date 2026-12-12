import {
  Award,
  CheckCircle2,
  Clock,
  Home,
  MinusCircle,
  RefreshCw,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { formatScore10 } from '../../utils/answerHelpers';

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins} phút ${secs} giây`;
}

export default function ScoreSummary({
  result,
  bestResult,
  wrongCountForRetry,
  onRetry,
  onRetryWrong,
  onBackHome,
}) {
  const {
    exam,
    correctCount,
    wrongCount,
    unansweredCount,
    gradableCount,
    percentage,
    score10,
    elapsedSeconds,
  } = result;

  const computedScore10 = score10 ?? Number(((percentage || 0) / 10).toFixed(2));
  const bestScore10 =
    bestResult?.score10 ??
    (bestResult ? Number(((bestResult.percentage || 0) / 10).toFixed(2)) : null);
  const passed = computedScore10 >= 5;
  const totalGradable = gradableCount || exam.questions.length;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
        <div className="min-w-0 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                passed
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
              }`}
            >
              <Award className="h-4 w-4" />
              {computedScore10 >= 7
                ? 'Khá / Giỏi'
                : passed
                  ? 'Đạt yêu cầu (≥ 5.0)'
                  : 'Cần ôn tập thêm'}
            </span>

            {bestScore10 !== null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                Điểm cao nhất: {formatScore10(bestScore10)} / 10
              </span>
            )}
          </div>

          <h1 className="mt-3 break-words text-xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            {exam.title}
          </h1>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
            <Clock className="h-4 w-4 shrink-0" />
            Thời gian hoàn thành:{' '}
            <strong className="text-slate-700 dark:text-slate-200">
              {formatDuration(elapsedSeconds)}
            </strong>
          </p>
        </div>

        <div className="flex w-full flex-col items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50/70 px-8 py-5 text-center md:w-auto dark:border-indigo-900/60 dark:bg-indigo-950/40">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            Tổng điểm (thang 10)
          </span>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-4xl font-black text-indigo-700 dark:text-indigo-300">
              {formatScore10(computedScore10)}
            </span>
            <span className="text-lg font-bold text-indigo-400 dark:text-indigo-500">/ 10</span>
          </div>
          <span className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            {correctCount}/{totalGradable} câu đúng ({percentage}%)
          </span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/40">
          <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Số câu đúng</p>
            <p className="text-xl font-bold text-emerald-900 dark:text-emerald-100">
              {correctCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-800/70 dark:bg-rose-950/40">
          <XCircle className="h-8 w-8 shrink-0 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="text-xs font-medium text-rose-700 dark:text-rose-300">Số câu sai</p>
            <p className="text-xl font-bold text-rose-900 dark:text-rose-100">{wrongCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <MinusCircle className="h-8 w-8 shrink-0 text-slate-500 dark:text-slate-400" />
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Bỏ trống</p>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {unansweredCount}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:flex-wrap dark:border-slate-800">
        {wrongCountForRetry > 0 && (
          <button
            type="button"
            onClick={onRetryWrong}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-600 sm:w-auto"
          >
            <RefreshCw className="h-4 w-4" />
            Làm lại các câu bị sai ({wrongCountForRetry})
          </button>
        )}

        <button
          type="button"
          onClick={onRetry}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:w-auto"
        >
          <RotateCcw className="h-4 w-4" />
          Làm lại đề này
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Home className="h-4 w-4" />
          Quay về trang chủ
        </button>
      </div>
    </div>
  );
}
