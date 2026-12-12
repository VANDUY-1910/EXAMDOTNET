/**
 * Parse a comma-separated answer string (e.g. "A, B") into a sorted array of uppercase keys.
 */
export function parseAnswerKeys(answerStr) {
  if (!answerStr || typeof answerStr !== 'string') return [];
  return answerStr
    .split(/[,;&]+/)
    .map((k) => k.trim().toUpperCase())
    .filter(Boolean)
    .sort();
}

export function isMultiSelectQuestion(question) {
  return parseAnswerKeys(question?.correctAnswer).length > 1;
}

export function formatScore10(value) {
  return Number(value ?? 0)
    .toFixed(2)
    .replace(/\.00$/, '')
    .replace(/(\.\d)0$/, '$1');
}

export function isCorrectUserAnswer(userAnswer, correctAnswer) {
  const expected = parseAnswerKeys(correctAnswer);
  if (expected.length === 0) return false;
  const actual = parseAnswerKeys(userAnswer);
  if (actual.length !== expected.length) return false;
  return expected.every((val, idx) => val === actual[idx]);
}
