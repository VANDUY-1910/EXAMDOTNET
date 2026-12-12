import { useCallback, useEffect, useState } from 'react';
import { exams } from './data';
import HomePage from './pages/HomePage';
import ExamPage from './pages/ExamPage';
import ResultPage from './pages/ResultPage';
import { prepareExamForAttempt } from './utils/examHelpers';
import {
  applyAndSaveTheme,
  clearActiveSession,
  getInitialTheme,
  loadActiveSession,
  loadBestResults,
  loadExamHistory,
  saveActiveSession,
  saveBestResults,
  saveExamHistory,
} from './utils/storageHelpers';

export default function App() {
  const [theme, setTheme] = useState(() => getInitialTheme());
  const [restoredSession] = useState(() => loadActiveSession());

  const [screen, setScreen] = useState(() => (restoredSession ? 'exam' : 'home'));
  const [sourceExam, setSourceExam] = useState(() => {
    if (!restoredSession) return null;
    return exams.find((e) => e.id === restoredSession.sourceExamId) || restoredSession.exam;
  });
  const [activeExam, setActiveExam] = useState(() => restoredSession?.exam || null);
  const [examMode, setExamMode] = useState(() => restoredSession?.mode || 'exam');
  const [shuffleConfig, setShuffleConfig] = useState(
    () => restoredSession?.shuffleConfig || { shuffleQuestions: false, shuffleOptions: false }
  );
  const [initialProgress, setInitialProgress] = useState(() => restoredSession?.progress || null);
  const [lastResult, setLastResult] = useState(null);
  const [attemptKey, setAttemptKey] = useState(0);

  // Lazy initialization prevents overwriting existing localStorage data with empty defaults on mount
  const [bestResults, setBestResults] = useState(() => loadBestResults());
  const [examHistory, setExamHistory] = useState(() => loadExamHistory());

  useEffect(() => {
    applyAndSaveTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleStartExam = (
    exam,
    mode = 'exam',
    options = { shuffleQuestions: false, shuffleOptions: false }
  ) => {
    const prepared = prepareExamForAttempt(exam, options);
    setSourceExam(exam);
    setShuffleConfig(options);
    setActiveExam(prepared);
    setExamMode(mode);
    setInitialProgress(null);
    setAttemptKey((prev) => prev + 1);
    setScreen('exam');

    saveActiveSession({
      sourceExamId: exam.id,
      exam: prepared,
      mode,
      shuffleConfig: options,
      progress: {
        currentIndex: 0,
        answers: {},
        flaggedIds: [],
        remainingSeconds: (prepared.durationMinutes || 15) * 60,
        elapsedSeconds: 0,
      },
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProgress = useCallback(
    (progress) => {
      if (!activeExam) return;
      saveActiveSession({
        sourceExamId: sourceExam?.id || activeExam.id,
        exam: activeExam,
        mode: examMode,
        shuffleConfig,
        progress,
      });
    },
    [activeExam, examMode, shuffleConfig, sourceExam]
  );

  const handleFinishExam = (result) => {
    clearActiveSession();
    setInitialProgress(null);
    setLastResult(result);

    const fixedExamId = sourceExam?.id || result.exam.id;
    const completedAt = new Date().toISOString();

    // Always append completed attempt to history (both full attempts and wrong-only retries)
    setExamHistory((prev) => {
      const entry = {
        id: `${fixedExamId}-${Date.now()}`,
        examId: fixedExamId,
        examTitle: result.exam.title,
        mode: result.mode,
        isRetryWrongOnly: Boolean(result.exam.isRetryWrongOnly),
        score10: result.score10,
        percentage: result.percentage,
        correctCount: result.correctCount,
        wrongCount: result.wrongCount,
        unansweredCount: result.unansweredCount,
        totalQuestions: result.exam.questions.length,
        elapsedSeconds: result.elapsedSeconds,
        completedAt,
      };
      const updated = [entry, ...prev];
      saveExamHistory(updated);
      return updated;
    });

    // Only save best score to localStorage for full-exam attempts (keyed by fixed file-based exam ID)
    if (!result.exam.isRetryWrongOnly) {
      setBestResults((prev) => {
        const currentBest = prev[fixedExamId];
        const prevScore10 =
          currentBest?.score10 ??
          (currentBest ? Number(((currentBest.percentage || 0) / 10).toFixed(2)) : -1);
        const isBetter = !currentBest || result.score10 > prevScore10;

        const updated = {
          ...prev,
          [fixedExamId]: {
            score10: isBetter ? result.score10 : prevScore10,
            percentage: isBetter ? result.percentage : currentBest.percentage,
            correctCount: isBetter ? result.correctCount : currentBest.correctCount,
            lastScore10: result.score10,
            lastPercentage: result.percentage,
            attempts: (currentBest?.attempts || 0) + 1,
            completedAt,
          },
        };

        saveBestResults(updated);
        return updated;
      });
    }

    setScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetry = () => {
    if (!sourceExam) return;
    const prepared = prepareExamForAttempt(sourceExam, shuffleConfig);
    setActiveExam(prepared);
    setInitialProgress(null);
    setAttemptKey((prev) => prev + 1);
    setScreen('exam');

    saveActiveSession({
      sourceExamId: sourceExam.id,
      exam: prepared,
      mode: examMode,
      shuffleConfig,
      progress: {
        currentIndex: 0,
        answers: {},
        flaggedIds: [],
        remainingSeconds: (prepared.durationMinutes || 15) * 60,
        elapsedSeconds: 0,
      },
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetryWrong = (wrongQuestions) => {
    if (!wrongQuestions || wrongQuestions.length === 0 || !lastResult) return;
    const baseTitle = sourceExam?.title || lastResult.exam.title;
    const fixedExamId = sourceExam?.id || lastResult.exam.id;
    const wrongSubsetExam = {
      ...lastResult.exam,
      id: fixedExamId,
      title: `${baseTitle} — Ôn lại ${wrongQuestions.length} câu sai`,
      totalQuestions: wrongQuestions.length,
      questions: wrongQuestions,
      isRetryWrongOnly: true,
    };

    setActiveExam(wrongSubsetExam);
    setExamMode('practice');
    setInitialProgress(null);
    setAttemptKey((prev) => prev + 1);
    setScreen('exam');

    saveActiveSession({
      sourceExamId: fixedExamId,
      exam: wrongSubsetExam,
      mode: 'practice',
      shuffleConfig,
      progress: {
        currentIndex: 0,
        answers: {},
        flaggedIds: [],
        remainingSeconds: (wrongSubsetExam.durationMinutes || 15) * 60,
        elapsedSeconds: 0,
      },
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackHome = () => {
    clearActiveSession();
    setInitialProgress(null);
    setScreen('home');
    setActiveExam(null);
    setSourceExam(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (screen === 'exam' && activeExam) {
    return (
      <ExamPage
        key={`${activeExam.id}-${examMode}-${attemptKey}`}
        exam={activeExam}
        mode={examMode}
        initialProgress={initialProgress}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSaveProgress={handleSaveProgress}
        onFinishExam={handleFinishExam}
        onExit={handleBackHome}
      />
    );
  }

  if (screen === 'result' && lastResult) {
    const fixedExamId = sourceExam?.id || lastResult.exam.id;
    return (
      <ResultPage
        result={lastResult}
        bestResult={!lastResult.exam.isRetryWrongOnly ? bestResults[fixedExamId] : null}
        theme={theme}
        onToggleTheme={toggleTheme}
        onRetry={handleRetry}
        onRetryWrong={handleRetryWrong}
        onBackHome={handleBackHome}
      />
    );
  }

  return (
    <HomePage
      exams={exams}
      bestResults={bestResults}
      examHistory={examHistory}
      theme={theme}
      onToggleTheme={toggleTheme}
      onStartExam={handleStartExam}
    />
  );
}
