import { parseAnswerKeys } from './answerHelpers.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Prepare an exam instance for an attempt, optionally shuffling question order
 * and/or option order (re-lettering A, B, C... and remapping correctAnswer).
 */
export function prepareExamForAttempt(exam, { shuffleQuestions = false, shuffleOptions = false } = {}) {
  const baseQuestions = shuffleQuestions ? shuffleArray(exam.questions) : exam.questions;

  const preparedQuestions = baseQuestions.map((q) => {
    if (!shuffleOptions || !Array.isArray(q.options) || q.options.length < 2) {
      return q;
    }

    const oldCorrectKeys = new Set(parseAnswerKeys(q.correctAnswer));
    const shuffledOpts = shuffleArray(q.options);
    const newCorrectKeys = [];

    const remappedOptions = shuffledOpts.map((opt, idx) => {
      const newKey = OPTION_LETTERS[idx] || String(idx + 1);
      if (oldCorrectKeys.has(opt.key.toUpperCase())) {
        newCorrectKeys.push(newKey);
      }
      return {
        ...opt,
        key: newKey,
      };
    });

    return {
      ...q,
      options: remappedOptions,
      correctAnswer: newCorrectKeys.sort().join(', '),
    };
  });

  return {
    ...exam,
    questions: preparedQuestions,
  };
}
