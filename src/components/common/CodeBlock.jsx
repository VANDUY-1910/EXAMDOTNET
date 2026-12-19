import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import csharp from 'react-syntax-highlighter/dist/esm/languages/prism/csharp';
import java from 'react-syntax-highlighter/dist/esm/languages/prism/java';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

SyntaxHighlighter.registerLanguage('csharp', csharp);
SyntaxHighlighter.registerLanguage('cs', csharp);
SyntaxHighlighter.registerLanguage('java', java);
SyntaxHighlighter.registerLanguage('json', json);
SyntaxHighlighter.registerLanguage('sql', sql);
SyntaxHighlighter.registerLanguage('bash', bash);
SyntaxHighlighter.registerLanguage('xml', markup);
SyntaxHighlighter.registerLanguage('html', markup);

const LANGUAGE_LABELS = {
  csharp: 'C# / .NET',
  cs: 'C# / .NET',
  java: 'Java',
  json: 'JSON',
  sql: 'SQL',
  bash: 'Bash',
  xml: 'XML',
  html: 'HTML',
};

export default function CodeBlock({ code, language = 'csharp' }) {
  const [copied, setCopied] = useState(false);

  if (!code) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  return (
    <div className="my-4 w-full max-w-full overflow-hidden rounded-xl border border-slate-800 bg-[#1e1e1e] shadow-sm dark:border-slate-700">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-2 text-xs text-slate-300 sm:px-4">
        <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-indigo-300">
          <Terminal className="h-3.5 w-3.5" />
          {LANGUAGE_LABELS[language] || language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">Đã chép</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Sao chép</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto">
        <SyntaxHighlighter
          language={language}
          style={vscDarkPlus}
          customStyle={{
            margin: 0,
            padding: '0.875rem 1rem',
            fontSize: '0.8125rem',
            lineHeight: '1.6',
            background: 'transparent',
          }}
          showLineNumbers
          lineNumberStyle={{ color: '#64748b', minWidth: '2.25em', paddingRight: '1em' }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
