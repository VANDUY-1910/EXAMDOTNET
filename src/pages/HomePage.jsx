import { useMemo, useState } from 'react';
import { Code2, FileCode2, FolderInput, History, ListFilter, Search, Sparkles } from 'lucide-react';
import ExamCard from '../components/home/ExamCard';
import ThemeToggle from '../components/common/ThemeToggle';
import { formatScore10 } from '../utils/answerHelpers';

const STATUS_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'unattempted', label: 'Chưa làm' },
  { key: 'completed', label: 'Đã làm' },
];

export default function HomePage({
  exams,
  bestResults,
  examHistory = [],
  theme,
  onToggleTheme,
  onStartExam,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exams.filter((exam) => {
      const isCompleted = Boolean(bestResults[exam.id]);
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed' && isCompleted) ||
        (statusFilter === 'unattempted' && !isCompleted);

      const matchQuery =
        !q ||
        exam.title.toLowerCase().includes(q) ||
        (exam.description || '').toLowerCase().includes(q);

      return matchStatus && matchQuery;
    });
  }, [exams, bestResults, searchQuery, statusFilter]);

  const totalQuestions = useMemo(
    () => exams.reduce((sum, exam) => sum + (exam.totalQuestions ?? exam.questions.length), 0),
    [exams]
  );

  const completedCount = useMemo(
    () => exams.filter((exam) => Boolean(bestResults[exam.id])).length,
    [exams, bestResults]
  );

  const subjectSummary = useMemo(() => {
    const categories = Array.from(new Set(exams.map((e) => e.category).filter(Boolean)));
    if (categories.length === 1 && categories[0] === 'Java') {
      return { badge: 'Java Quiz Studio', heading: 'Ôn thi trắc nghiệm môn Java' };
    }
    if (categories.length === 1 && categories[0].includes('.NET')) {
      return { badge: 'C# & .NET Quiz Studio', heading: 'Ôn thi trắc nghiệm môn .NET' };
    }
    return {
      badge: 'IT Quiz Studio',
      heading: `Ôn thi trắc nghiệm ${categories.join(' & ') || '.NET & Java'}`,
    };
  }, [exams]);

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                  <Code2 className="h-4 w-4" />
                  {subjectSummary.badge}
                </div>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} className="md:hidden" />
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {subjectSummary.heading}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base dark:text-slate-300">
                Chọn đề thi, chế độ Ôn tập hoặc Thi thử, và tùy chỉnh trộn câu hỏi/đáp án trước khi
                bắt đầu.
              </p>
            </div>

            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-center sm:px-4 sm:py-3 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
                    Số bộ đề
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                    {exams.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-center sm:px-4 sm:py-3 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
                    Tổng câu hỏi
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-indigo-600 sm:text-xl dark:text-indigo-400">
                    {totalQuestions}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-center sm:px-4 sm:py-3 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
                    Đã làm
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-emerald-600 sm:text-xl dark:text-emerald-400">
                    {completedCount}/{exams.length}
                  </p>
                </div>
              </div>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} className="hidden md:inline-flex" />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm đề thi theo tên..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-indigo-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ListFilter className="h-4 w-4 text-slate-400" />
            {STATUS_FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === item.key
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filteredExams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <FileCode2 className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
            <h2 className="mt-3 text-base font-bold text-slate-800 dark:text-slate-200">
              Không tìm thấy đề thi phù hợp
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Thử đổi bộ lọc/từ khóa tìm kiếm hoặc thêm file câu hỏi mới vào{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
                raw-questions/
              </code>
              .
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredExams.map((exam) => (
              <ExamCard
                key={exam.id}
                exam={exam}
                bestResult={bestResults[exam.id]}
                onStartExam={onStartExam}
              />
            ))}
          </div>
        )}

        {examHistory.length > 0 && (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <History className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Lịch sử làm bài gần đây
            </h3>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {examHistory.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2 py-3 text-sm sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                      {item.examTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.mode === 'practice' ? 'Ôn tập' : 'Thi thử'} •{' '}
                      {new Date(item.completedAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs font-semibold">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {item.correctCount}/{item.totalQuestions} câu đúng
                    </span>
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                      {formatScore10(item.score10)} / 10
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-xl bg-indigo-100 p-2.5 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300">
              <FolderInput className="h-5 w-5" />
            </div>
            <div className="min-w-0 text-sm text-slate-700 dark:text-slate-300">
              <h3 className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Thêm đề thi mới tự động
              </h3>
              <p className="mt-1 leading-relaxed">
                Bỏ các file câu hỏi (<code className="rounded bg-white px-1.5 py-0.5 dark:bg-slate-800">.docx</code>,{' '}
                <code className="rounded bg-white px-1.5 py-0.5 dark:bg-slate-800">.pdf</code>,{' '}
                <code className="rounded bg-white px-1.5 py-0.5 dark:bg-slate-800">.md</code>,{' '}
                <code className="rounded bg-white px-1.5 py-0.5 dark:bg-slate-800">.txt</code>) vào thư mục{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-semibold dark:bg-slate-800">
                  raw-questions/
                </code>{' '}
                rồi chạy{' '}
                <code className="rounded bg-slate-900 px-2 py-0.5 text-xs text-white dark:bg-slate-800">
                  npm run parse
                </code>
                . Danh sách trong{' '}
                <code className="rounded bg-white px-1.5 py-0.5 dark:bg-slate-800">
                  src/data/tests-index.json
                </code>{' '}
                sẽ tự động cập nhật.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
