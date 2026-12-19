import testsIndex from './tests-index.json';

const testModules = import.meta.glob('./tests/*.json', { eager: true });

export const exams = testsIndex
  .map((entry) => {
    const mod = testModules[`./tests/${entry.id}.json`];
    const data = mod?.default || mod;
    if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
      return null;
    }

    const total = data.totalQuestions ?? data.questions.length;
    const isJava = /\bjava\b/i.test(entry.title || data.title || entry.id);
    const category = data.category || (isJava ? 'Java' : '.NET / C#');
    return {
      ...data,
      id: entry.id,
      title: entry.title || data.title,
      totalQuestions: total,
      description:
        data.description || `Bộ đề gồm ${total} câu hỏi trắc nghiệm ôn tập môn ${category}.`,
      category,
      language: data.language || (isJava ? 'java' : 'csharp'),
      difficulty: data.difficulty || (total >= 80 ? 'Tổng hợp' : 'Trung bình'),
      durationMinutes: data.durationMinutes || Math.min(90, Math.max(15, Math.ceil(total * 0.8))),
    };
  })
  .filter(Boolean);
