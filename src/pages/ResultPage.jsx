import { useMemo } from 'react';
import ScoreSummary from '../components/result/ScoreSummary';
import QuestionReviewList from '../components/result/QuestionReviewList';
import ThemeToggle from '../components/common/ThemeToggle';
import { isCorrectUserAnswer, parseAnswerKeys } from '../utils/answerHelpers';

export default function ResultPage({
  result,
  bestResult,
  theme,
  onToggleTheme,
  onRetry,
  onRetryWrong,
  onBackHome,
}) {
  const wrongQuestions = useMemo(() => {
    return result.exam.questions.filter((q) => {
      const userAnswer = result.answers[q.id];
      const hasKey = parseAnswerKeys(q.correctAnswer).length > 0;
      return hasKey && Boolean(userAnswer) && !isCorrectUserAnswer(userAnswer, q.correctAnswer);
    });
  }, [result]);

  return (
    <div className="min-h-screen bg-slate-50 py-6 transition-colors sm:py-8 dark:bg-slate-950">
      <main className="mx-auto max-w-4xl px-3 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Kết quả bài làm
          </span>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>

        <ScoreSummary
          result={result}
          bestResult={bestResult}
          wrongCountForRetry={wrongQuestions.length}
          onRetry={onRetry}
          onRetryWrong={() => onRetryWrong(wrongQuestions)}
          onBackHome={onBackHome}
        />
        <QuestionReviewList questions={result.exam.questions} answers={result.answers} />
      </main>
    </div>
  );
}
