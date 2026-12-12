export default function InlineText({ text }) {
  if (!text) return null;

  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="mx-0.5 break-all rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.875em] font-medium text-indigo-700 dark:bg-slate-800 dark:text-indigo-300"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}
