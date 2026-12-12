import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Keyboard } from 'lucide-react';
import ExamHeader from '../components/exam/ExamHeader';
import QuestionCard from '../components/exam/QuestionCard';
import QuestionPalette from '../components/exam/QuestionPalette';
import {
  isCorrectUserAnswer,
  isMultiSelectQuestion,
  parseAnswerKeys,
} from '../utils/answerHelpers';

export default function ExamPage({
  exam,
  mode,
  initialProgress,
  theme,
  onToggleTheme,
  onSaveProgress,
  onFinishExam,
  onExit,
}) {
  const questions = exam.questions;
  const totalSeconds = (exam.durationMinutes || 15) * 60;

  const [currentIndex, setCurrentIndex] = useState(() => {
    const idx = initialProgress?.currentIndex ?? 0;
    return Math.min(Math.max(0, idx), Math.max(0, questions.length - 1));
  });
  const [answers, setAnswers] = useState(() => initialProgress?.answers || {});
  const [flaggedIds, setFlaggedIds] = useState(() => initialProgress?.flaggedIds || []);
  const [remainingSeconds, setRemainingSeconds] = useState(
    () => initialProgress?.remainingSeconds ?? totalSeconds
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(
    () => initialProgress?.elapsedSeconds ?? 0
  );
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const hasSubmittedRef = useRef(false);
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  const submitExam = useCallback(
    (finalElapsed) => {
      if (hasSubmittedRef.current) return;
      hasSubmittedRef.current = true;

      let correctCount = 0;
      let wrongCount = 0;
      let unansweredCount = 0;
      let gradableCount = 0;

      for (const q of questions) {
        const userChoice = answers[q.id];
        const hasKey = parseAnswerKeys(q.correctAnswer).length > 0;
        if (hasKey) gradableCount += 1;

        if (!userChoice) {
          unansweredCount += 1;
        } else if (hasKey && isCorrectUserAnswer(userChoice, q.correctAnswer)) {
          correctCount += 1;
        } else if (hasKey) {
          wrongCount += 1;
        }
      }

      const denominator = gradableCount > 0 ? gradableCount : questions.length;
      const percentage = denominator > 0 ? Math.round((correctCount / denominator) * 100) : 0;
      const score10 = denominator > 0 ? Number(((correctCount / denominator) * 10).toFixed(2)) : 0;

      onFinishExam({
        exam,
        mode,
        answers,
        correctCount,
        wrongCount,
        unansweredCount,
        gradableCount,
        percentage,
        score10,
        elapsedSeconds: finalElapsed,
      });
    },
    [answers, exam, mode, onFinishExam, questions]
  );

  // Persist progress automatically to localStorage so F5 reload never loses state
  useEffect(() => {
    if (hasSubmittedRef.current || !onSaveProgress) return;
    onSaveProgress({
      currentIndex,
      answers,
      flaggedIds,
      remainingSeconds,
      elapsedSeconds,
    });
  }, [answers, currentIndex, elapsedSeconds, flaggedIds, onSaveProgress, remainingSeconds]);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (mode === 'exam') {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [mode]);

  useEffect(() => {
    if (mode === 'exam' && remainingSeconds === 0) {
      submitExam(totalSeconds);
    }
  }, [mode, remainingSeconds, submitExam, totalSeconds]);

  const handleSelectAnswer = useCallback(
    (optionKey, isMulti = false) => {
      if (!currentQuestion) return;
      setAnswers((prev) => {
        if (!isMulti) {
          return {
            ...prev,
            [currentQuestion.id]: optionKey,
          };
        }

        const currentKeys = parseAnswerKeys(prev[currentQuestion.id]);
        const updated = currentKeys.includes(optionKey)
          ? currentKeys.filter((k) => k !== optionKey)
          : [...currentKeys, optionKey].sort();

        if (updated.length === 0) {
          const copy = { ...prev };
          delete copy[currentQuestion.id];
          return copy;
        }

        return {
          ...prev,
          [currentQuestion.id]: updated.join(', '),
        };
      });
    },
    [currentQuestion]
  );

  const handleToggleFlag = useCallback(() => {
    if (!currentQuestion) return;
    setFlaggedIds((prev) =>
      prev.includes(currentQuestion.id)
        ? prev.filter((id) => id !== currentQuestion.id)
        : [...prev, currentQuestion.id]
    );
  }, [currentQuestion]);

  // Keyboard shortcuts: 1-4 (or A-D) to select option, ArrowLeft/ArrowRight to navigate
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (showConfirmModal || event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || event.target?.isContentEditable) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
        return;
      }

      if (!currentQuestion?.options?.length) return;
      const isMulti = isMultiSelectQuestion(currentQuestion);

      if (/^[1-8]$/.test(event.key)) {
        const idx = Number.parseInt(event.key, 10) - 1;
        const opt = currentQuestion.options[idx];
        if (opt) {
          event.preventDefault();
          handleSelectAnswer(opt.key, isMulti);
        }
        return;
      }

      if (/^[a-hA-H]$/.test(event.key)) {
        const letter = event.key.toUpperCase();
        const opt = currentQuestion.options.find((o) => o.key.toUpperCase() === letter);
        if (opt) {
          event.preventDefault();
          handleSelectAnswer(opt.key, isMulti);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQuestion, handleSelectAnswer, questions.length, showConfirmModal]);

  const handleSubmitClick = () => {
    if (answeredCount < questions.length) {
      setShowConfirmModal(true);
      return;
    }
    submitExam(elapsedSeconds);
  };

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      <ExamHeader
        title={exam.title}
        mode={mode}
        answeredCount={answeredCount}
        totalCount={questions.length}
        remainingSeconds={remainingSeconds}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onExit={onExit}
        onSubmit={handleSubmitClick}
      />

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-3 py-5 sm:px-6 sm:py-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <QuestionCard
            question={currentQuestion}
            questionIndex={currentIndex}
            totalQuestions={questions.length}
            selectedAnswer={answers[currentQuestion.id]}
            isFlagged={flaggedIds.includes(currentQuestion.id)}
            mode={mode}
            onSelectAnswer={handleSelectAnswer}
            onToggleFlag={handleToggleFlag}
          />

          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none sm:px-5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
              Câu trước
            </button>

            <button
              type="button"
              disabled={currentIndex === questions.length - 1}
              onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none sm:px-5 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              Câu sau
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 hidden items-center justify-center gap-2 text-xs text-slate-400 sm:flex dark:text-slate-500">
            <Keyboard className="h-3.5 w-3.5" />
            <span>
              Phím tắt: nhấn <strong className="text-slate-500 dark:text-slate-300">1–4</strong> hoặc{' '}
              <strong className="text-slate-500 dark:text-slate-300">A–D</strong> để chọn đáp án •{' '}
              <strong className="text-slate-500 dark:text-slate-300">← / →</strong> để chuyển câu
            </span>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <QuestionPalette
              questions={questions}
              currentIndex={currentIndex}
              answers={answers}
              flaggedIds={flaggedIds}
              mode={mode}
              remainingSeconds={remainingSeconds}
              elapsedSeconds={elapsedSeconds}
              answeredCount={answeredCount}
              onSelectQuestion={setCurrentIndex}
              onSubmit={handleSubmitClick}
            />
          </div>
        </div>
      </main>

      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-amber-100 p-2.5 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Xác nhận nộp bài
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Bạn mới hoàn thành{' '}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {answeredCount}/{questions.length}
                  </span>{' '}
                  câu hỏi (còn{' '}
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    {questions.length - answeredCount}
                  </span>{' '}
                  câu chưa làm). Bạn có chắc muốn nộp bài ngay bây giờ không?
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmModal(false);
                  submitExam(elapsedSeconds);
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Nộp bài ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
