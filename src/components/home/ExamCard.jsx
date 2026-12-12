import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CircleDashed,
  Clock,
  FileQuestion,
  Play,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { formatScore10 } from '../../utils/answerHelpers';

export default function ExamCard({ exam, bestResult, onStartExam }) {
  const [selectedMode, setSelectedMode] = useState('practice');
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);

  const isCompleted = Boolean(bestResult);
  const totalQuestions = exam.totalQuestions ?? exam.questions.length;
  const bestScore10 = bestResult
    ? formatScore10(bestResult.score10 ?? (bestResult.percentage || 0) / 10)
    : null;

  const handleStart = () => {
    onStartExam(exam, selectedMode, { shuffleQuestions, shuffleOptions });
  };

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/60">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
            <BookOpen className="h-3.5 w-3.5" />
            {exam.category || '.NET / C#'}
          </span>

          {isCompleted ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã làm{bestResult?.attempts > 1 ? ` (${bestResult.attempts} lần)` : ''}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              <CircleDashed className="h-3.5 w-3.5" />
              Chưa làm
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold leading-snug text-slate-900 dark:text-white">
          {exam.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
          {exam.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <FileQuestion className="h-4 w-4 text-slate-400 dark:text-slate-500" />
            {totalQuestions} câu hỏi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500" />
            {exam.durationMinutes || 15} phút
          </span>
          <span
            className={`inline-flex items-center gap-1.5 ${
              isCompleted ? 'font-semibold text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <Trophy className="h-4 w-4" />
            {isCompleted ? `Cao nhất: ${bestScore10}/10 (${bestResult.percentage}%)` : 'Chưa có điểm'}
          </span>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Chọn chế độ làm bài
          </p>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSelectedMode('practice')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                selectedMode === 'practice'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Ôn tập
            </button>
            <button
              type="button"
              onClick={() => setSelectedMode('exam')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                selectedMode === 'exam'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Thi thử
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {selectedMode === 'practice'
              ? 'Chọn đáp án xong hiện ngay đúng/sai và giải thích.'
              : `Tính giờ đếm ngược ${exam.durationMinutes || 15} phút, nộp bài xong mới chấm điểm.`}
          </p>
        </div>

        <div className="mt-3.5 space-y-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 select-none dark:text-slate-300">
            <input
              type="checkbox"
              checked={shuffleQuestions}
              onChange={(e) => setShuffleQuestions(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            />
            <Shuffle className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            <span>Trộn thứ tự câu hỏi</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 select-none dark:text-slate-300">
            <input
              type="checkbox"
              checked={shuffleOptions}
              onChange={(e) => setShuffleOptions(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            />
            <Shuffle className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            <span>Trộn thứ tự đáp án</span>
          </label>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={handleStart}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Play className="h-4 w-4" />
          {selectedMode === 'practice' ? 'Bắt đầu ôn tập' : 'Bắt đầu thi thử'}
        </button>
      </div>
    </div>
  );
}
