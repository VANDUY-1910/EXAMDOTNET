const THEME_KEY = 'exemdotnet_theme_v1';
const BEST_RESULTS_KEY = 'exemdotnet_best_results_v1';
const EXAM_HISTORY_KEY = 'exemdotnet_exam_history_v1';
const ACTIVE_SESSION_KEY = 'exemdotnet_active_session_v1';
const MAX_HISTORY_ITEMS = 100;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage access issues
  }
  return 'light';
}

export function applyAndSaveTheme(theme) {
  try {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage access issues
  }
}

export function loadBestResults() {
  try {
    const raw = localStorage.getItem(BEST_RESULTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveBestResults(results) {
  try {
    if (!isPlainObject(results)) return;
    localStorage.setItem(BEST_RESULTS_KEY, JSON.stringify(results));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadExamHistory() {
  try {
    const raw = localStorage.getItem(EXAM_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExamHistory(history) {
  try {
    if (!Array.isArray(history)) return;
    localStorage.setItem(EXAM_HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveSession() {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !isPlainObject(parsed) ||
      !isPlainObject(parsed.exam) ||
      !Array.isArray(parsed.exam.questions) ||
      parsed.exam.questions.length === 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveSession(session) {
  try {
    if (!isPlainObject(session)) return;
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearActiveSession() {
  try {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    // Ignore storage access issues
  }
}
