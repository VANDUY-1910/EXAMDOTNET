import { CheckCircle2, Flag, HelpCircle, XCircle } from 'lucide-react';
import CodeBlock from '../common/CodeBlock';
import InlineText from '../common/InlineText';
import {
  isCorrectUserAnswer,
  isMultiSelectQuestion,
  parseAnswerKeys,
} from '../../utils/answerHelpers';

export default function QuestionCard({
  question,
  questionIndex,
  totalQuestions,
  selectedAnswer,
  isFlagged,
  mode,
  onSelectAnswer,
  onToggleFlag,
}) {
  const code = question.codeSnippet || question.code;
  const isMulti = isMultiSelectQuestion(question);
  const selectedKeys = parseAnswerKeys(selectedAnswer);
  const expectedKeys = parseAnswerKeys(question.correctAnswer);
  const hasAnswerKey = expectedKeys.length > 0;
  const showInstantFeedback =
    mode === 'practice' &&
    selectedKeys.length > 0 &&
    (!isMulti || selectedKeys.length >= expectedKeys.length);
  const isUserCorrect = isCorrectUserAnswer(selectedAnswer, question.correctAnswer);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
            Câu {questionIndex + 1} / {totalQuestions}
          </span>
          {isMulti && (
            <span className="inline-flex items-center rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              Chọn nhiều đáp án
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleFlag}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            isFlagged
              ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-600 dark:bg-amber-950/70 dark:text-amber-200'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-amber-500 text-amber-600 dark:text-amber-400' : ''}`} />
          <span>{isFlagged ? 'Đã cắm cờ' : 'Đánh dấu xem lại (Cắm cờ)'}</span>
        </button>
      </div>

      <h2 className="whitespace-pre-line break-words text-base font-semibold leading-relaxed text-slate-900 sm:text-lg dark:text-slate-100">
        <InlineText text={question.question} />
      </h2>

      {question.image && (
        <div className="my-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xs dark:border-slate-700 dark:bg-slate-950">
          <img
            src={question.image}
            alt={`Minh họa câu ${questionIndex + 1}`}
            className="mx-auto max-h-96 w-auto rounded-lg object-contain"
            loading="lazy"
          />
        </div>
      )}

      {code && <CodeBlock code={code} language={question.language || 'csharp'} />}

      <div className="mt-5 space-y-3">
        {question.options.map((option, optIdx) => {
          const isSelected = selectedKeys.includes(option.key);
          const isCorrectOption = expectedKeys.includes(option.key);

          let containerClass =
            'border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 text-slate-800 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200 dark:hover:border-indigo-500/70 dark:hover:bg-indigo-950/30';
          let badgeClass =
            'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';

          if (showInstantFeedback && hasAnswerKey) {
            if (isCorrectOption) {
              containerClass =
                'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-100';
              badgeClass = 'border-emerald-600 bg-emerald-600 text-white';
            } else if (isSelected && !isCorrectOption) {
              containerClass =
                'border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-100';
              badgeClass = 'border-rose-500 bg-rose-500 text-white';
            }
          } else if (isSelected) {
            containerClass =
              'border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-1 ring-indigo-600 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-100 dark:ring-indigo-500';
            badgeClass = 'border-indigo-600 bg-indigo-600 text-white';
          }

          return (
            <button
              key={option.key}
              type="button"
              onClick={() => onSelectAnswer(option.key, isMulti)}
              className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition sm:gap-3.5 sm:p-4 ${containerClass}`}
            >
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-sm font-bold ${badgeClass}`}
              >
                {option.key}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre-line break-words pt-0.5 text-sm leading-relaxed sm:text-base">
                <InlineText text={option.text} />
              </span>
              {optIdx < 8 && (
                <span className="mt-1 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500">
                  {optIdx + 1}
                </span>
              )}
              {showInstantFeedback && hasAnswerKey && isCorrectOption && (
                <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {showInstantFeedback && hasAnswerKey && isSelected && !isCorrectOption && (
                <XCircle className="mt-1 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {showInstantFeedback && (
        <div
          className={`mt-5 rounded-xl border p-4 text-sm ${
            !hasAnswerKey
              ? 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              : isUserCorrect
                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200'
          }`}
        >
          <div className="mb-1 flex items-center gap-1.5 font-semibold">
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>
              {!hasAnswerKey
                ? 'Câu này chưa có đáp án trong file đề gốc.'
                : isUserCorrect
                  ? 'Chính xác!'
                  : `Chưa đúng — Đáp án đúng là ${question.correctAnswer}`}
            </span>
          </div>
          {question.explanation && (
            <p className="leading-relaxed">
              <InlineText text={question.explanation} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}
