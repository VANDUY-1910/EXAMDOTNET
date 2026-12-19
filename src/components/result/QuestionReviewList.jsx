import { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, MinusCircle, XCircle } from 'lucide-react';
import CodeBlock from '../common/CodeBlock';
import InlineText from '../common/InlineText';
import { isCorrectUserAnswer, parseAnswerKeys } from '../../utils/answerHelpers';

export default function QuestionReviewList({ questions, answers }) {
  const [filter, setFilter] = useState('all');

  const annotated = useMemo(() => {
    return questions.map((q, idx) => {
      const userAnswer = answers[q.id] || null;
      const expectedKeys = parseAnswerKeys(q.correctAnswer);
      const userKeys = parseAnswerKeys(userAnswer);
      const hasKey = expectedKeys.length > 0;
      const isCorrect = hasKey && isCorrectUserAnswer(userAnswer, q.correctAnswer);
      const isWrong = hasKey && userKeys.length > 0 && !isCorrect;
      const isUnanswered = userKeys.length === 0;

      return {
        question: q,
        index: idx,
        userAnswer,
        expectedKeys,
        userKeys,
        hasKey,
        isCorrect,
        isWrong,
        isUnanswered,
      };
    });
  }, [questions, answers]);

  const counts = useMemo(() => {
    return {
      all: annotated.length,
      wrong: annotated.filter((item) => item.isWrong).length,
      correct: annotated.filter((item) => item.isCorrect).length,
      unanswered: annotated.filter((item) => item.isUnanswered).length,
    };
  }, [annotated]);

  const filters = [
    { key: 'all', label: `Tất cả (${counts.all})` },
    { key: 'wrong', label: `Chỉ xem câu sai (${counts.wrong})` },
    { key: 'correct', label: `Chỉ xem câu đúng (${counts.correct})` },
    ...(counts.unanswered > 0
      ? [{ key: 'unanswered', label: `Bỏ trống (${counts.unanswered})` }]
      : []),
  ];

  const filtered = annotated.filter((item) => {
    if (filter === 'correct') return item.isCorrect;
    if (filter === 'wrong') return item.isWrong;
    if (filter === 'unanswered') return item.isUnanswered;
    return true;
  });

  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Xem lại chi tiết bài làm
        </h2>

        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === item.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          Không có câu hỏi nào trong nhóm lọc này.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(
            ({
              question,
              index,
              userAnswer,
              expectedKeys,
              userKeys,
              hasKey,
              isCorrect,
              isUnanswered,
            }) => {
              const code = question.codeSnippet || question.code;

              return (
                <div
                  key={question.id}
                  className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Câu {index + 1}
                    </span>
                    {!hasKey ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <HelpCircle className="h-3.5 w-3.5" />
                        Đề gốc chưa có đáp án {userAnswer ? `(Bạn chọn ${userAnswer})` : ''}
                      </span>
                    ) : isUnanswered ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <MinusCircle className="h-3.5 w-3.5" />
                        Bỏ trống
                      </span>
                    ) : isCorrect ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đúng
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                        <XCircle className="h-3.5 w-3.5" />
                        Sai (Bạn chọn {userAnswer} • Đúng: {question.correctAnswer})
                      </span>
                    )}
                  </div>

                  <h3 className="whitespace-pre-line break-words text-base font-semibold text-slate-900 dark:text-slate-100">
                    <InlineText text={question.question} />
                  </h3>

                  {question.image && (
                    <div className="my-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xs dark:border-slate-700 dark:bg-slate-950">
                      <img
                        src={question.image}
                        alt={`Minh họa câu ${index + 1}`}
                        className="mx-auto max-h-96 w-auto rounded-lg object-contain"
                        loading="lazy"
                      />
                    </div>
                  )}

                  {code && <CodeBlock code={code} language={question.language || 'csharp'} />}

                  <div className="mt-4 space-y-2">
                    {question.options.map((opt) => {
                      const isRightOpt = expectedKeys.includes(opt.key);
                      const isUserOpt = userKeys.includes(opt.key);

                      let style =
                        'border-slate-200 bg-slate-50/50 text-slate-700 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300';
                      if (isRightOpt) {
                        style =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-100';
                      } else if (isUserOpt && !isRightOpt && hasKey) {
                        style =
                          'border-rose-400 bg-rose-50 text-rose-900 font-medium dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-100';
                      } else if (isUserOpt && !hasKey) {
                        style =
                          'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-200';
                      }

                      return (
                        <div
                          key={opt.key}
                          className={`flex flex-col gap-2 rounded-xl border px-3.5 py-3 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-4 ${style}`}
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <span className="font-bold">{opt.key}.</span>
                            <span className="min-w-0 flex-1 whitespace-pre-line break-words">
                              <InlineText text={opt.text} />
                            </span>
                          </div>

                          {isRightOpt && (
                            <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {isUserOpt ? 'Bạn chọn (Đúng)' : 'Đáp án đúng'}
                            </span>
                          )}
                          {isUserOpt && !isRightOpt && hasKey && (
                            <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-900/70 dark:text-rose-200">
                              <XCircle className="h-3.5 w-3.5" />
                              Bạn chọn (Sai)
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {question.explanation && (
                    <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 text-sm text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
                      <div className="mb-1 flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-300">
                        <HelpCircle className="h-4 w-4" />
                        Giải thích
                      </div>
                      <p className="leading-relaxed">
                        <InlineText text={question.explanation} />
                      </p>
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      )}
    </section>
  );
}
