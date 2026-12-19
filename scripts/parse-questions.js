import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const JSZip = require('jszip');
const { PDFParse } = require('pdf-parse');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT_DIR, 'raw-questions');
const TESTS_DIR = path.join(ROOT_DIR, 'src', 'data', 'tests');
const IMAGES_DIR = path.join(ROOT_DIR, 'public', 'images');
const INDEX_FILE = path.join(ROOT_DIR, 'src', 'data', 'tests-index.json');

const pdfjsPath = pathToFileURL(
  path.join(ROOT_DIR, 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.mjs')
).href;

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const VSCODE_COLORS = new Set([
  'CCCCCC',
  '569CD6',
  '9CDCFE',
  '4EC9B0',
  'DCDCAA',
  'C586C0',
  'CE9178',
  'B5CEA8',
  'D4D4D4',
]);

function toSlug(fileName) {
  return fileName
    .replace(/\.[^.]+$/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getTitleFromFileName(fileName) {
  return fileName.replace(/\.[^.]+$/, '').trim();
}

function detectSubjectMeta(title) {
  if (/\bjava\b/i.test(title)) {
    return { category: 'Java', language: 'java' };
  }
  return { category: '.NET / C#', language: 'csharp' };
}

function decodeXmlEntities(str) {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function normalizeText(str) {
  return str.replace(/\u00A0/g, ' ').replace(/\r/g, '');
}

/**
 * Join PDF text items on the same visual line using horizontal gap so kerning/ligature
 * splits (like "T ổ ng" or "text fi eld") collapse without spurious spaces.
 */
function joinPdfLineItems(parts) {
  let out = '';
  let prevEnd = null;
  for (const part of parts) {
    if (prevEnd !== null) {
      const gap = part.x - prevEnd;
      if (gap > 1.8 && !out.endsWith(' ') && !part.str.startsWith(' ')) {
        out += ' ';
      }
    }
    out += part.str;
    prevEnd = part.x + (part.width || 0);
  }
  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Extract virtual lines from a DOCX file's word/document.xml, splitting at <w:br/>
 * so run-level bold/color/background formatting stays accurate per line.
 */
async function extractDocxVirtualLines(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) return [];

  const xml = await docEntry.async('string');
  const paragraphs = xml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) || [];
  const virtualLines = [];

  for (const para of paragraphs) {
    const pPr = (para.match(/<w:pPr>[\s\S]*?<\/w:pPr>/) || [''])[0];
    const isListItem = /<w:numPr>/.test(pPr);
    const pBg = (pPr.match(/<w:shd[^>]+w:fill="([^"]+)"/) || [])[1]?.toUpperCase() || null;

    const runs = para.match(/<w:r[\s>][\s\S]*?<\/w:r>/g) || [];
    const segments = [[]];

    for (const run of runs) {
      const rPr = (run.match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0];
      const isBold = /<w:b(?:\s|\/|>)/.test(rPr) && !/<w:b\s+w:val="0"/.test(rPr);
      const isItalic = /<w:i(?:\s|\/|>)/.test(rPr) && !/<w:i\s+w:val="0"/.test(rPr);
      const color = (rPr.match(/<w:color\s+w:val="([^"]+)"/) || [])[1]?.toUpperCase() || null;
      const highlight = (rPr.match(/<w:highlight\s+w:val="([^"]+)"/) || [])[1] || null;
      const rBg = (rPr.match(/<w:shd[^>]+w:fill="([^"]+)"/) || [])[1]?.toUpperCase() || null;

      const tokens = run.match(/<w:t[^>]*>[\s\S]*?<\/w:t>|<w:br[^>]*\/>|<w:tab[^>]*\/>/g) || [];
      for (const tok of tokens) {
        if (tok.startsWith('<w:br')) {
          segments.push([]);
          continue;
        }
        const chunkText = tok.startsWith('<w:tab')
          ? '\t'
          : normalizeText(decodeXmlEntities(tok.replace(/<[^>]+>/g, '')));
        if (!chunkText) continue;

        segments[segments.length - 1].push({
          text: chunkText,
          isBold,
          isItalic,
          isRed: color === 'FF0000' || color === 'C00000',
          isHighlighted: Boolean(highlight && highlight !== 'none'),
          isCodeBg: rBg === '1F1F1F' || pBg === '1F1F1F',
          isSyntaxColored: Boolean(color && VSCODE_COLORS.has(color)),
        });
      }
    }

    for (let sIdx = 0; sIdx < segments.length; sIdx++) {
      const segRuns = segments[sIdx];
      const text = segRuns.map((r) => r.text).join('');
      const meta = summarizeRuns(segRuns);
      virtualLines.push({
        text,
        runs: segRuns,
        isListItem: isListItem && sIdx === 0,
        ...meta,
      });
    }
  }

  return virtualLines;
}

function summarizeRuns(runs) {
  let total = 0;
  let bold = 0;
  let red = 0;
  let italic = 0;
  let highlighted = 0;
  let codeBg = 0;
  let syntaxColored = 0;

  for (const r of runs) {
    const len = r.text.replace(/\s+/g, '').length;
    total += len;
    if (r.isBold) bold += len;
    if (r.isRed) red += len;
    if (r.isItalic) italic += len;
    if (r.isHighlighted) highlighted += len;
    if (r.isCodeBg) codeBg += len;
    if (r.isSyntaxColored) syntaxColored += len;
  }

  return {
    isBold: total > 0 && bold / total >= 0.55,
    isRed: total > 0 && red / total >= 0.5,
    isItalic: total > 0 && italic / total >= 0.6,
    isHighlighted: total > 0 && highlighted / total >= 0.5,
    isCodeBg: total > 0 && codeBg / total >= 0.5,
    isSyntaxColored: total > 0 && syntaxColored / total >= 0.5,
  };
}

function splitPackedOptionLine(line) {
  const trimmed = line.text.trim();
  if (!/^[A-E]\.\s*/.test(trimmed)) return [line];

  const markerRegex = /([A-E]\.\s+)/g;
  const matches = [];
  let match;
  while ((match = markerRegex.exec(line.text)) !== null) {
    const letter = match[1][0];
    const prevChar = match.index > 0 ? line.text[match.index - 1] : '';
    if (matches.length === 0 && match.index <= 2) {
      matches.push({ index: match.index, letter });
    } else if (
      matches.length > 0 &&
      letter > matches[matches.length - 1].letter &&
      (prevChar === ' ' || prevChar === '\t' || /\d/.test(prevChar) || /[A-Za-z)]/.test(prevChar))
    ) {
      matches.push({ index: match.index, letter });
    }
  }

  if (matches.length <= 1) return [line];

  const splitLines = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : line.text.length;
    const sliceText = line.text.slice(start, end).trim();
    const sliceRuns = sliceRunsByRange(line.runs, start, end);
    splitLines.push({
      text: sliceText,
      runs: sliceRuns,
      isListItem: false,
      ...summarizeRuns(sliceRuns),
    });
  }
  return splitLines;
}

function sliceRunsByRange(runs, start, end) {
  const result = [];
  let cursor = 0;
  for (const run of runs) {
    const runEnd = cursor + run.text.length;
    if (runEnd > start && cursor < end) {
      const s = Math.max(0, start - cursor);
      const e = Math.min(run.text.length, end - cursor);
      const piece = run.text.slice(s, e);
      if (piece) {
        result.push({ ...run, text: piece });
      }
    }
    cursor = runEnd;
  }
  return result;
}

function looksLikeCodeLine(text) {
  const t = text.trim();
  if (!t) return false;
  return (
    /^(using\s+System|import\s+java|package\s+|namespace\s+|public\s+|private\s+|protected\s+|internal\s+|static\s+|class\s+|struct\s+|interface\s+|enum\s+|void\s+|int\s+|long\s+|float\s+|double\s+|boolean\s+|bool\s+|char\s+|String\s+|string\s+|var\s+|for\s*\(|foreach\s*\(|while\s*\(|if\s*\(|else\b|switch\s*\(|case\s+|return\b|try\b|catch\b|finally\b|throw\b|Console\.|System\.|[{};]$)/.test(
      t
    ) || /[{};]\s*(\/\/.*)?$/.test(t)
  );
}

function matchExplicitOption(text, allowNumeric = false) {
  const t = text.trim();
  const m = t.match(/^\(([A-Ha-h])\)\s*(.*)$/) || t.match(/^([A-Ha-h])[.)]\s*(.*)$/);
  if (m) {
    return {
      key: m[1].toUpperCase(),
      text: m[2].trim(),
    };
  }
  if (allowNumeric) {
    const nm = t.match(/^([1-8])\.\s+(.+)$/);
    if (nm) {
      const idx = Number.parseInt(nm[1], 10) - 1;
      return {
        key: OPTION_LETTERS[idx] || nm[1],
        text: nm[2].trim(),
      };
    }
  }
  return null;
}

function matchExplicitAnswer(text) {
  const t = text.trim();
  const m = t.match(/^(?:Đáp án|Dap an|Answer|Ans)\s*:\s*(.+)$/i);
  if (!m) return null;

  const val = m[1].trim();
  const letterOnly = val.match(/^([A-Ha-h](?:\s*[,;&]\s*[A-Ha-h])*)\.?$/);
  if (letterOnly) {
    return {
      type: 'keys',
      value: letterOnly[1]
        .split(/[,;&]+/)
        .map((k) => k.trim().toUpperCase())
        .filter(Boolean)
        .join(', '),
    };
  }

  const digitOnly = val.match(/^([1-8])$/);
  if (digitOnly) {
    const idx = Number.parseInt(digitOnly[1], 10) - 1;
    return {
      type: 'keys',
      value: OPTION_LETTERS[idx] || digitOnly[1],
    };
  }

  return {
    type: 'text',
    value: val,
  };
}

function cleanQuestionStem(text) {
  return text
    .replace(/^(?:Câu|Question|Q)\s*\d+\s*[.:)]?\s*/i, '')
    .replace(/^\d+[.)]\s*/, '')
    .trim();
}

function inferCorrectAnswerFromFormatting(options) {
  if (options.length === 0) return '';

  const redAndBold = options.filter((o) => o.isRed && o.isBold);
  const allRed = options.every((o) => o.isRed);
  if (redAndBold.length === 1 && (allRed || options.some((o) => !o.isRed))) {
    return redAndBold[0].key;
  }

  const redOpts = options.filter((o) => o.isRed);
  if (redOpts.length === 1) return redOpts[0].key;

  const hlOpts = options.filter((o) => o.isHighlighted);
  if (hlOpts.length === 1) return hlOpts[0].key;

  const boldOpts = options.filter((o) => o.isBold);
  if (boldOpts.length === 1) return boldOpts[0].key;

  const starOrNote = options.find((o) => /⭐️|đáp án/i.test(o.text));
  if (starOrNote) return starOrNote.key;

  const nonItalicBold = boldOpts.filter((o) => !o.isItalic);
  if (nonItalicBold.length === 1) return nonItalicBold[0].key;

  if (redAndBold.length >= 1) return redAndBold[0].key;
  if (boldOpts.length >= 1) return boldOpts[0].key;

  return '';
}

function resolveAnswerByText(answerText, options) {
  const normTarget = answerText.replace(/\.$/, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const found = options.find(
    (o) => o.text.replace(/\.$/, '').replace(/\s+/g, ' ').trim().toLowerCase() === normTarget
  );
  return found ? found.key : '';
}

function buildQuestionObject(
  index,
  stemLines,
  codeLines,
  rawOptions,
  explicitAnswer,
  explanation,
  extra = {}
) {
  const questionText = cleanQuestionStem(stemLines.join('\n'));
  const codeSnippet = codeLines.join('\n').replace(/\s+$/, '');
  const options = rawOptions
    .map((opt) => ({
      key: opt.key,
      text: opt.text.includes('\n')
        ? opt.text
            .split('\n')
            .map((l) => l.trimEnd())
            .join('\n')
            .trim()
        : opt.text.replace(/\s+/g, ' ').trim(),
    }))
    .filter((opt) => opt.text.length > 0);

  if ((!questionText && !codeSnippet && !extra.image) || options.length < 2) return null;

  let correctAnswer = '';
  if (explicitAnswer) {
    if (typeof explicitAnswer === 'string') {
      correctAnswer = explicitAnswer;
    } else if (explicitAnswer.type === 'keys') {
      correctAnswer = explicitAnswer.value;
    } else if (explicitAnswer.type === 'text') {
      correctAnswer = resolveAnswerByText(explicitAnswer.value, options);
    }
  } else {
    correctAnswer = inferCorrectAnswerFromFormatting(rawOptions);
  }

  const obj = {
    id: index,
    question:
      questionText ||
      (codeSnippet
        ? 'Kết quả của đoạn code sau là gì?'
        : 'Quan sát đoạn code trong ảnh và chọn đáp án đúng:'),
  };
  if (codeSnippet) {
    obj.codeSnippet = codeSnippet;
    if (extra.language) obj.language = extra.language;
  }
  if (extra.image) obj.image = extra.image;
  obj.options = options;
  obj.correctAnswer = correctAnswer;
  if (
    explanation &&
    !/^(?:none\.?|no explanation is available for this question!?)$/i.test(explanation.trim())
  ) {
    obj.explanation = explanation.trim();
  }
  return obj;
}

/**
 * Parse a DOCX block that starts with "Câu N".
 */
function parseStructuredDocxBlock(blockLines, qIndex, language) {
  const expanded = blockLines.flatMap(splitPackedOptionLine);
  const stemLines = [];
  const codeLines = [];
  const rawOptions = [];
  let explicitAnswer = null;
  let explanation = '';
  let inOptions = false;
  let seenCode = false;

  for (const line of expanded) {
    const trimmed = line.text.trim();
    if (!trimmed) {
      if (seenCode && !inOptions && codeLines.length > 0) {
        codeLines.push('');
      }
      continue;
    }

    const ans = matchExplicitAnswer(trimmed);
    if (ans) {
      explicitAnswer = ans;
      continue;
    }

    const expMatch = trimmed.match(/^(?:Explanation|Giải thích|Giai thich)\s*:\s*(.+)$/i);
    if (expMatch) {
      explanation = expMatch[1].trim();
      continue;
    }

    const optMatch = matchExplicitOption(trimmed);
    if (optMatch) {
      inOptions = true;
      rawOptions.push({
        key: optMatch.key,
        text: optMatch.text,
        isBold: line.isBold,
        isRed: line.isRed,
        isItalic: line.isItalic,
        isHighlighted: line.isHighlighted,
      });
      continue;
    }

    if (line.isListItem && !line.isCodeBg && !line.isSyntaxColored) {
      inOptions = true;
      const key = OPTION_LETTERS[rawOptions.length] || String(rawOptions.length + 1);
      rawOptions.push({
        key,
        text: trimmed,
        isBold: line.isBold,
        isRed: line.isRed,
        isItalic: line.isItalic,
        isHighlighted: line.isHighlighted,
      });
      continue;
    }

    if (inOptions && rawOptions.length > 0) {
      const lastOpt = rawOptions[rawOptions.length - 1];
      const sep = lastOpt.text ? (line.isCodeBg || line.isSyntaxColored ? '\n' : ' ') : '';
      lastOpt.text += `${sep}${line.text.trimEnd()}`;
      if (line.isBold && !lastOpt.isBold) lastOpt.isBold = true;
      if (line.isRed && !lastOpt.isRed) lastOpt.isRed = true;
      continue;
    }

    const isCode =
      line.isCodeBg ||
      line.isSyntaxColored ||
      (stemLines.length > 0 && looksLikeCodeLine(trimmed) && !line.isBold);

    if (isCode) {
      seenCode = true;
      codeLines.push(line.text.replace(/\s+$/, ''));
    } else {
      stemLines.push(trimmed);
    }
  }

  while (codeLines.length > 0 && codeLines[codeLines.length - 1] === '') {
    codeLines.pop();
  }

  return buildQuestionObject(qIndex, stemLines, codeLines, rawOptions, explicitAnswer, explanation, {
    language,
  });
}

/**
 * Parse unnumbered DOCX format (e.g. DotNET_MidTerms .docx).
 */
function parseUnnumberedDocx(lines, language) {
  const blocks = [];
  let current = [];
  let seenOptionsInCurrent = false;
  let explicitOptionCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.text.trim();

    if (!trimmed) {
      if (explicitOptionCount > 0) {
        let j = i + 1;
        while (j < lines.length && !lines[j].text.trim()) j++;
        if (j < lines.length && matchExplicitOption(lines[j].text.trim())) {
          continue;
        }
      }
      if (seenOptionsInCurrent && current.length > 0) {
        blocks.push(current);
        current = [];
        seenOptionsInCurrent = false;
        explicitOptionCount = 0;
      }
      continue;
    }

    const isCode = line.isCodeBg || line.isSyntaxColored;
    const explicitOpt = matchExplicitOption(trimmed);
    const looksLikeNewBoldStem =
      seenOptionsInCurrent &&
      line.isBold &&
      !line.isRed &&
      !isCode &&
      !explicitOpt &&
      !line.isListItem &&
      current.length >= 2;

    if (looksLikeNewBoldStem) {
      blocks.push(current);
      current = [line];
      seenOptionsInCurrent = false;
      explicitOptionCount = 0;
      continue;
    }

    current.push(line);

    if (explicitOpt) {
      explicitOptionCount += 1;
      seenOptionsInCurrent = true;
    } else if (line.isListItem || (!isCode && current.length > 1 && (!line.isBold || line.isRed))) {
      seenOptionsInCurrent = true;
    }
  }

  if (current.length > 0) {
    blocks.push(current);
  }

  const questions = [];
  for (const block of blocks) {
    const expanded = block.flatMap(splitPackedOptionLine);
    const hasExplicitLetterOptions = expanded.some((l) =>
      Boolean(matchExplicitOption(l.text.trim()))
    );
    const hasOnlyNumericSummary =
      !hasExplicitLetterOptions &&
      expanded.some((l) => /^(?:Only\s+\d|\d,\s*\d)/i.test(l.text.trim()));

    const stemLines = [];
    const codeLines = [];
    const rawOptions = [];
    let inOptions = false;

    for (const line of expanded) {
      const trimmed = line.text.trim();
      if (!trimmed) continue;

      const isCode = line.isCodeBg || line.isSyntaxColored;
      const optMatch = matchExplicitOption(trimmed);

      if (optMatch) {
        inOptions = true;
        rawOptions.push({
          key: optMatch.key,
          text: optMatch.text,
          isBold: line.isBold,
          isRed: line.isRed,
          isItalic: line.isItalic,
          isHighlighted: line.isHighlighted,
        });
        continue;
      }

      if (
        !inOptions &&
        (hasExplicitLetterOptions || hasOnlyNumericSummary) &&
        (line.isListItem || /^\d+[.)]\s+/.test(trimmed)) &&
        !isCode
      ) {
        stemLines.push(trimmed);
        continue;
      }

      if (line.isListItem && !isCode) {
        inOptions = true;
        const key = OPTION_LETTERS[rawOptions.length] || String(rawOptions.length + 1);
        rawOptions.push({
          key,
          text: trimmed,
          isBold: line.isBold,
          isRed: line.isRed,
          isItalic: line.isItalic,
          isHighlighted: line.isHighlighted,
        });
        continue;
      }

      if (inOptions && hasExplicitLetterOptions && rawOptions.length > 0) {
        const lastOpt = rawOptions[rawOptions.length - 1];
        const sep = lastOpt.text ? '\n' : '';
        lastOpt.text += `${sep}${line.text.trimEnd()}`;
        if (line.isBold && !lastOpt.isBold) lastOpt.isBold = true;
        if (line.isRed && !lastOpt.isRed) lastOpt.isRed = true;
        continue;
      }

      if (!inOptions && isCode) {
        codeLines.push(line.text.replace(/\s+$/, ''));
        continue;
      }

      if (!inOptions && line.isBold && !line.isRed && codeLines.length === 0) {
        stemLines.push(trimmed);
        continue;
      }

      inOptions = true;
      const key = OPTION_LETTERS[rawOptions.length] || String(rawOptions.length + 1);
      rawOptions.push({
        key,
        text: trimmed,
        isBold: line.isBold,
        isRed: line.isRed,
        isItalic: line.isItalic,
        isHighlighted: line.isHighlighted,
      });
    }

    const q = buildQuestionObject(
      questions.length + 1,
      stemLines,
      codeLines,
      rawOptions,
      null,
      '',
      { language }
    );
    if (q) questions.push(q);
  }

  return questions;
}

async function parseDocxExam(buffer, title, id) {
  const { category, language } = detectSubjectMeta(title);
  const lines = await extractDocxVirtualLines(buffer);
  const nonEmpty = lines.filter((l) => l.text.trim() !== '');

  const cauHeaderIndices = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*Câu\s+\d+\b/i.test(lines[i].text)) {
      cauHeaderIndices.push(i);
    }
  }

  let questions = [];
  if (cauHeaderIndices.length >= 3) {
    for (let k = 0; k < cauHeaderIndices.length; k++) {
      const start = cauHeaderIndices[k];
      const end = k + 1 < cauHeaderIndices.length ? cauHeaderIndices[k + 1] : lines.length;
      const q = parseStructuredDocxBlock(lines.slice(start, end), questions.length + 1, language);
      if (q) questions.push(q);
    }
  } else if (nonEmpty.length >= 5) {
    questions = parseUnnumberedDocx(lines, language);
  }

  if (questions.length === 0) return null;

  return {
    id,
    title,
    category,
    language,
    totalQuestions: questions.length,
    questions,
  };
}

/**
 * Split Google Forms stem lines into natural prose and optional inline code snippet.
 */
function splitStemAndInlineCode(stemLines) {
  const prose = [];
  const code = [];
  let inCode = false;

  for (const raw of stemLines) {
    const t = raw.trim();
    if (!t) continue;
    if (looksLikeCodeLine(t) || (inCode && !/[?:]$/.test(t) && !/^(Phần nào|Khẳng định|Chọn|Câu|Hãy|Lệnh|What|Which)/i.test(t))) {
      inCode = true;
      code.push(raw);
    } else {
      inCode = false;
      prose.push(t);
    }
  }

  // Only treat as codeSnippet when it's clearly multi-line code or standalone statement with ; or {
  if (code.length === 1 && !/[;{}]/.test(code[0])) {
    return { stemLines, codeLines: [] };
  }
  return { stemLines: prose, codeLines: code };
}

/**
 * Parse Google Forms Print-to-PDF score export ("viewscore") using visual (x, y) coordinates,
 * #1e8e3e green checkmarks, "Câu trả lời đúng" blocks, and embedded PNG image extraction.
 */
async function parseGoogleFormsPdfExam(buffer, title, id) {
  const { category, language } = detectSubjectMeta(title);
  const pdfjs = await import(pdfjsPath);
  const OPS = pdfjs.OPS;

  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), verbosity: 0 }).promise;
  const pdfParser = new PDFParse({ data: buffer });
  const imgRes = await pdfParser.getImage();
  const imageDataMap = new Map();
  for (const pg of imgRes.pages) {
    for (const im of pg.images) {
      if (im.data) {
        imageDataMap.set(`${pg.pageNumber}:${im.name}`, im.data);
      }
    }
  }

  const stream = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();

    const rawItems = tc.items
      .filter((it) => it.str.trim() !== '')
      .map((it) => ({
        str: it.str,
        x: it.transform[4],
        y: vp.height - it.transform[5],
        width: it.width || 0,
      }))
      .filter((it) => it.y > 35 && it.y < vp.height - 32)
      .sort((a, b) => (Math.abs(a.y - b.y) > 3.5 ? a.y - b.y : a.x - b.x));

    const scoreItems = rawItems.filter((it) => it.x >= 485 && /^[01]\/1$/.test(it.str.trim()));
    const textItems = rawItems.filter((it) => !(it.x >= 485 && /^[01]\/1$/.test(it.str.trim())));

    const lines = [];
    for (const it of textItems) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - it.y) <= 3.5) {
        last.parts.push(it);
      } else {
        lines.push({ page: pageNum, y: it.y, x: it.x, parts: [it] });
      }
    }

    const ops = await page.getOperatorList();
    let ctm = [1, 0, 0, 1, 0, 0];
    const stack = [];
    let curFill = null;
    const optionMarkers = [];
    const greenChecks = [];
    const pageImages = [];

    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      const args = ops.argsArray[i];
      if (fn === OPS.save) stack.push([...ctm]);
      else if (fn === OPS.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
      else if (fn === OPS.transform) {
        const [a, b, c, d, e, f] = args;
        const [ca, cb, cc, cd, ce, cf] = ctm;
        ctm = [
          ca * a + cc * b,
          cb * a + cd * b,
          ca * c + cc * d,
          cb * c + cd * d,
          ca * e + cc * f + ce,
          cb * e + cd * f + cf,
        ];
      } else if (fn === OPS.setFillRGBColor) {
        curFill = args[0];
      } else if (fn === OPS.paintImageXObject) {
        const bottomY = vp.height - ctm[5];
        const h = Math.abs(ctm[3]);
        pageImages.push({ page: pageNum, y: bottomY - h, name: args[0] });
      } else if (fn === OPS.constructPath) {
        const minMax = args[2];
        if (minMax && minMax.length === 4) {
          const x1 = ctm[0] * minMax[0] + ctm[4];
          const yTop = vp.height - (ctm[3] * minMax[3] + ctm[5]);
          const yBot = vp.height - (ctm[3] * minMax[1] + ctm[5]);
          const yMid = (yTop + yBot) / 2;
          const w = Math.abs(ctm[0] * (minMax[2] - minMax[0]));
          const h = Math.abs(yBot - yTop);

          if (x1 >= 88 && x1 <= 98 && w >= 12 && w <= 17 && h >= 12 && h <= 17) {
            optionMarkers.push({ y: yMid });
          }
          if (curFill === '#1e8e3e' && x1 > 480 && w < 25) {
            greenChecks.push({ y: yMid });
          }
        }
      }
    }

    const dedupMarkers = [];
    for (const m of optionMarkers.sort((a, b) => a.y - b.y)) {
      if (!dedupMarkers.length || Math.abs(dedupMarkers[dedupMarkers.length - 1].y - m.y) > 5) {
        dedupMarkers.push(m);
      }
    }

    const base = (pageNum - 1) * 1000;
    for (const sc of scoreItems) {
      stream.push({
        type: 'score',
        globalY: base + sc.y - 0.5,
        score: sc.str.trim(),
      });
    }
    for (const l of lines) {
      const text = joinPdfLineItems(l.parts);
      if (!text) continue;
      if (pageNum === 1 && l.y < 105) continue;
      if (
        /^(?:Nội dung này không phải do Google|Does this form look suspicious|Biểu mẫu$)/i.test(
          text
        )
      ) {
        continue;
      }

      stream.push({
        type: 'line',
        globalY: base + l.y,
        text,
        hasOptionMarker: dedupMarkers.some((m) => Math.abs(m.y - l.y) <= 10),
        hasGreenCheck: greenChecks.some((g) => Math.abs(g.y - l.y) <= 10),
      });
    }

    for (const im of pageImages) {
      stream.push({
        type: 'image',
        globalY: base + im.y,
        imageKey: `${im.page}:${im.name}`,
        fileName: `p${im.page}-${im.name}.png`,
      });
    }
  }

  stream.sort((a, b) => a.globalY - b.globalY);

  const examImageDir = path.join(IMAGES_DIR, id);
  const questions = [];
  let cur = null;

  async function flushCurrent() {
    if (!cur) return;

    const rawOptions = cur.options.map((opt, idx) => {
      const cleaned = opt.text.replace(/^[A-Ha-h][.)]\s+/, '').replace(/^[a-h][.)]\s+/, '').trim();
      return {
        key: OPTION_LETTERS[idx] || String(idx + 1),
        text: cleaned,
        hasGreenCheck: opt.hasGreenCheck,
      };
    });

    let correctKeys = [];
    if (cur.score === '1/1') {
      correctKeys = rawOptions.filter((o) => o.hasGreenCheck).map((o) => o.key);
    } else if (cur.correctTexts.length > 0) {
      for (const ct of cur.correctTexts) {
        const normCt = ct
          .replace(/^[A-Ha-h][.)]\s+/, '')
          .replace(/^[a-h][.)]\s+/, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
        const found = rawOptions.find(
          (o) => o.text.replace(/\s+/g, ' ').trim().toLowerCase() === normCt
        );
        if (found && !correctKeys.includes(found.key)) {
          correctKeys.push(found.key);
        }
      }
    }

    let imageUrl = null;
    if (cur.image && imageDataMap.has(cur.image.imageKey)) {
      await fs.mkdir(examImageDir, { recursive: true });
      await fs.writeFile(
        path.join(examImageDir, cur.image.fileName),
        imageDataMap.get(cur.image.imageKey)
      );
      imageUrl = `/images/${id}/${cur.image.fileName}`;
    }

    const { stemLines, codeLines } = splitStemAndInlineCode(cur.stemLines);
    const q = buildQuestionObject(
      questions.length + 1,
      stemLines,
      codeLines,
      rawOptions,
      correctKeys.sort().join(', '),
      '',
      { image: imageUrl, language }
    );
    if (q) questions.push(q);
  }

  for (const item of stream) {
    if (item.type === 'score') {
      await flushCurrent();
      cur = {
        score: item.score,
        stemLines: [],
        image: null,
        options: [],
        inCorrectSection: false,
        correctTexts: [],
      };
      continue;
    }

    if (item.type === 'image') {
      if (cur) cur.image = item;
      continue;
    }

    if (!cur) continue;

    if (/^Câu trả lời đúng$/i.test(item.text)) {
      cur.inCorrectSection = true;
      continue;
    }

    if (cur.inCorrectSection) {
      if (item.hasOptionMarker) {
        cur.correctTexts.push(item.text);
      } else if (cur.correctTexts.length > 0) {
        cur.correctTexts[cur.correctTexts.length - 1] += ` ${item.text}`;
      }
      continue;
    }

    if (item.hasOptionMarker) {
      cur.options.push({
        text: item.text,
        hasGreenCheck: item.hasGreenCheck,
      });
      continue;
    }

    if (cur.options.length > 0) {
      cur.options[cur.options.length - 1].text += ` ${item.text}`;
    } else {
      cur.stemLines.push(item.text);
    }
  }

  await flushCurrent();

  if (questions.length === 0) return null;

  return {
    id,
    title,
    category,
    language,
    totalQuestions: questions.length,
    questions,
  };
}

function extractTrailingPdfAnswerKey(lines) {
  const idx = lines.findIndex((l) => /^\s*Here are the correct answers\s*:/i.test(l));
  if (idx === -1) return { cleanedLines: lines, trailingKey: {} };

  const trailingKey = {};
  let endIdx = lines.length;
  let currentQNum = null;

  for (let i = idx + 1; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t) continue;

    const qMatch = t.match(/^Question\s+(\d+)\s*:\s*(.+)$/i);
    if (qMatch) {
      currentQNum = Number.parseInt(qMatch[1], 10);
      trailingKey[currentQNum] = qMatch[2].trim();
      continue;
    }

    if (/^\d+\)\s+/.test(t)) {
      endIdx = i;
      break;
    }

    if (currentQNum !== null) {
      trailingKey[currentQNum] = `${trailingKey[currentQNum]} ${t}`.trim();
    }
  }

  const cleanedLines = [...lines.slice(0, idx), ...lines.slice(endIdx)];
  return { cleanedLines, trailingKey };
}

/**
 * Parse text-based PDFs (Google Forms score-view exports as well as standard Q&A PDFs).
 */
async function parsePdfExam(buffer, title, id) {
  const { category, language } = detectSubjectMeta(title);
  const parser = new PDFParse({ data: buffer });
  const res = await parser.getText();
  const rawText = normalizeText(res.text || '');

  // Detect Google Forms Print-to-PDF export
  if (
    /\b[01]\/1\b/.test(rawText) &&
    (/docs\.google\.com\/forms/i.test(rawText) ||
      /Tổng điểm/i.test(rawText) ||
      /Câu trả lời đúng/i.test(rawText))
  ) {
    return parseGoogleFormsPdfExam(buffer, title, id);
  }

  const rawLines = rawText
    .split('\n')
    .filter((line) => !/^\s*--\s*\d+\s+of\s+\d+\s*--\s*$/.test(line));

  if (rawLines.every((l) => !l.trim())) {
    return null;
  }

  const { cleanedLines: lines, trailingKey } = extractTrailingPdfAnswerKey(rawLines);

  const blocks = [];
  let current = [];
  let seenViewAnswerOrOptions = false;
  let optionCountInCurrent = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      if (current.length > 0) current.push('');
      continue;
    }

    if (/^(?:View Answer|Answer Explanation|-\s*Published on\b|ADO\.NET MCQs\b)/i.test(trimmed)) {
      if (/^View Answer$/i.test(trimmed)) seenViewAnswerOrOptions = true;
      continue;
    }

    const firstCurrentTrim = (current[0] || '').trim();
    const isNumericQuestionMode = /^\d+\)\s+/.test(firstCurrentTrim);

    if (
      (seenViewAnswerOrOptions || optionCountInCurrent >= 2) &&
      (/^\d+\)\s+/.test(trimmed) ||
        (!isNumericQuestionMode && /^\d+\.\s+[A-Z"']/.test(trimmed) && optionCountInCurrent >= 3))
    ) {
      blocks.push(current);
      current = [];
      seenViewAnswerOrOptions = false;
      optionCountInCurrent = 0;
    }

    current.push(lines[i]);

    if (matchExplicitOption(trimmed, /^\d+\)\s+/.test((current[0] || '').trim()))) {
      optionCountInCurrent += 1;
    }

    const isAns = Boolean(matchExplicitAnswer(trimmed));
    const isExp = /^(?:Explanation|Giải thích)\s*:/i.test(trimmed);

    if (isAns) {
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      if (j < lines.length && /^(?:Explanation|Giải thích)\s*:/i.test(lines[j].trim())) {
        continue;
      }
      blocks.push(current);
      current = [];
      seenViewAnswerOrOptions = false;
      optionCountInCurrent = 0;
    } else if (isExp) {
      while (i + 1 < lines.length) {
        const nextTrim = lines[i + 1].trim();
        if (
          !nextTrim ||
          /^\d+[.)]\s+/.test(nextTrim) ||
          /^(?:Câu|Question)\s+\d+/i.test(nextTrim) ||
          /^To create your application/i.test(nextTrim)
        ) {
          break;
        }
        current.push(lines[++i]);
      }
      blocks.push(current);
      current = [];
      seenViewAnswerOrOptions = false;
      optionCountInCurrent = 0;
    }
  }
  if (current.some((l) => l.trim())) {
    blocks.push(current);
  }

  const questions = [];
  for (const block of blocks) {
    const firstNonEmpty = (block.find((l) => l.trim()) || '').trim();
    const numericOptionSection =
      /^\d+\)\s+/.test(firstNonEmpty) && block.some((l) => /^[1-4]\.\s+/.test(l.trim()));
    const qNumMatch = firstNonEmpty.match(/^(\d+)\)\s+/);
    const trailingNum = qNumMatch ? Number.parseInt(qNumMatch[1], 10) : null;

    const stemLines = [];
    const codeLines = [];
    const rawOptions = [];
    let explicitAnswer = null;
    let explanation = '';
    let inOptions = false;
    let inCode = false;

    for (const rawLine of block) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        if (inCode && !inOptions) codeLines.push('');
        continue;
      }

      const ans = matchExplicitAnswer(trimmed);
      if (ans) {
        explicitAnswer = ans;
        continue;
      }

      const expMatch = trimmed.match(/^(?:Explanation|Giải thích)\s*:\s*(.*)$/i);
      if (expMatch) {
        explanation = expMatch[1].trim() || ' ';
        continue;
      }

      if (explanation) {
        explanation = `${explanation.trim()} ${trimmed}`.trim();
        continue;
      }

      const optMatch = matchExplicitOption(trimmed, numericOptionSection && stemLines.length > 0);
      if (optMatch) {
        inOptions = true;
        rawOptions.push({ key: optMatch.key, text: optMatch.text });
        continue;
      }

      if (inOptions && rawOptions.length > 0) {
        const lastOpt = rawOptions[rawOptions.length - 1];
        const sep = lastOpt.text ? (looksLikeCodeLine(trimmed) ? '\n' : ' ') : '';
        lastOpt.text += `${sep}${rawLine.trimEnd()}`;
        continue;
      }

      if (
        stemLines.length > 0 &&
        (inCode ||
          /^(?:namespace\s+|using\s+System|import\s+java|class\s+|struct\s+|static\s+void|public\s+|private\s+|{)/.test(
            trimmed
          ))
      ) {
        inCode = true;
        codeLines.push(rawLine.replace(/\s+$/, ''));
      } else {
        stemLines.push(trimmed);
      }
    }

    while (codeLines.length > 0 && codeLines[codeLines.length - 1] === '') {
      codeLines.pop();
    }

    if (!explicitAnswer && numericOptionSection && trailingNum && trailingKey[trailingNum]) {
      explicitAnswer = { type: 'text', value: trailingKey[trailingNum] };
    }

    const q = buildQuestionObject(
      questions.length + 1,
      stemLines,
      codeLines,
      rawOptions,
      explicitAnswer,
      explanation,
      { language }
    );
    if (q) questions.push(q);
  }

  if (questions.length === 0) return null;

  return {
    id,
    title,
    category,
    language,
    totalQuestions: questions.length,
    questions,
  };
}

/**
 * Parse Markdown or plain-text question files.
 */
function parseTextExam(content, title, id) {
  const { category, language } = detectSubjectMeta(title);
  const normalized = normalizeText(content.replace(/^\uFEFF/, '')).trim();
  const sections = normalized.split(/\n-{3,}\n/);

  let questionSections = sections;
  if (sections.length > 1 && !/^\s*\*?[A-Ha-h][.)]\s+/m.test(sections[0])) {
    questionSections = sections.slice(1);
  } else {
    const splitByHeading = normalized.split(/\n(?=(?:Câu|Question|Q)\s*\d+\s*[.:)]|\d+[.)]\s+)/i);
    questionSections =
      splitByHeading.length > 1 && !/^\s*\*?[A-Ha-h][.)]\s+/m.test(splitByHeading[0])
        ? splitByHeading.slice(1)
        : splitByHeading;
  }

  const questions = [];
  for (const block of questionSections) {
    const lines = block.trim().split('\n');
    const stemLines = [];
    const codeLines = [];
    const rawOptions = [];
    let explicitAnswer = null;
    let explanation = '';
    let inFence = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('```')) {
        inFence = !inFence;
        continue;
      }
      if (inFence) {
        codeLines.push(line.replace(/\s+$/, ''));
        continue;
      }

      const ans = matchExplicitAnswer(trimmed);
      if (ans) {
        explicitAnswer = ans;
        continue;
      }

      const expMatch = trimmed.match(/^(?:Explanation|Giải thích|Giai thich)\s*:\s*(.+)$/i);
      if (expMatch) {
        explanation = expMatch[1].trim();
        continue;
      }

      const starOpt = trimmed.match(/^\*\s*([A-Ha-h])[.)]\s+(.+)$/);
      if (starOpt) {
        explicitAnswer = { type: 'keys', value: starOpt[1].toUpperCase() };
        rawOptions.push({ key: starOpt[1].toUpperCase(), text: starOpt[2].trim() });
        continue;
      }

      const optMatch = matchExplicitOption(trimmed);
      if (optMatch) {
        rawOptions.push({ key: optMatch.key, text: optMatch.text });
        continue;
      }

      if (explanation) {
        explanation = `${explanation} ${trimmed}`.trim();
      } else if (rawOptions.length === 0) {
        if (trimmed) stemLines.push(trimmed);
      } else if (trimmed) {
        rawOptions[rawOptions.length - 1].text += ` ${trimmed}`;
      }
    }

    const q = buildQuestionObject(
      questions.length + 1,
      stemLines,
      codeLines,
      rawOptions,
      explicitAnswer,
      explanation,
      { language }
    );
    if (q) questions.push(q);
  }

  if (questions.length === 0) return null;

  return {
    id,
    title,
    category,
    language,
    totalQuestions: questions.length,
    questions,
  };
}

async function main() {
  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.mkdir(TESTS_DIR, { recursive: true });

  // Clean previously generated test JSON files and extracted PDF images
  const oldTests = await fs.readdir(TESTS_DIR);
  for (const oldFile of oldTests) {
    if (oldFile.endsWith('.json')) {
      await fs.unlink(path.join(TESTS_DIR, oldFile));
    }
  }
  await fs.rm(IMAGES_DIR, { recursive: true, force: true });

  const entries = await fs.readdir(RAW_DIR, { withFileTypes: true });
  const sourceFiles = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => /\.(docx|pdf|md|txt|json)$/i.test(name) && name.toLowerCase() !== 'readme.md')
    .sort((a, b) => a.localeCompare(b, 'vi'));

  if (sourceFiles.length === 0) {
    await fs.writeFile(INDEX_FILE, '[]\n', 'utf8');
    console.log('Không tìm thấy file câu hỏi nào trong raw-questions/.');
    return;
  }

  const testsIndex = [];
  const usedIds = new Set();

  for (const fileName of sourceFiles) {
    const srcPath = path.join(RAW_DIR, fileName);
    const title = getTitleFromFileName(fileName);
    let id = toSlug(fileName);
    if (usedIds.has(id)) {
      let suffix = 2;
      while (usedIds.has(`${id}-${suffix}`)) suffix++;
      id = `${id}-${suffix}`;
    }
    usedIds.add(id);

    const ext = path.extname(fileName).toLowerCase();
    let examData = null;

    try {
      if (ext === '.docx') {
        const buffer = await fs.readFile(srcPath);
        examData = await parseDocxExam(buffer, title, id);
      } else if (ext === '.pdf') {
        const buffer = await fs.readFile(srcPath);
        examData = await parsePdfExam(buffer, title, id);
      } else if (ext === '.json') {
        const parsed = JSON.parse(await fs.readFile(srcPath, 'utf8'));
        const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
        if (questions.length > 0) {
          const subjectMeta = detectSubjectMeta(parsed.title || title);
          examData = {
            id,
            title: parsed.title || title,
            category: parsed.category || subjectMeta.category,
            language: parsed.language || subjectMeta.language,
            totalQuestions: questions.length,
            questions,
          };
        }
      } else {
        const text = await fs.readFile(srcPath, 'utf8');
        examData = parseTextExam(text, title, id);
      }
    } catch (err) {
      console.warn(`✖ Lỗi khi đọc "${fileName}": ${err.message}`);
      continue;
    }

    if (!examData || examData.totalQuestions === 0) {
      console.warn(
        `⚠ Bỏ qua "${fileName}" — không trích xuất được câu hỏi dạng text (có thể là PDF scan ảnh hoặc file chỉ chứa link).`
      );
      continue;
    }

    const outPath = path.join(TESTS_DIR, `${examData.id}.json`);
    await fs.writeFile(outPath, `${JSON.stringify(examData, null, 2)}\n`, 'utf8');

    testsIndex.push({
      id: examData.id,
      title: examData.title,
      totalQuestions: examData.totalQuestions,
    });

    const missingAns = examData.questions.filter((q) => !q.correctAnswer).length;
    const warnSuffix =
      missingAns > 0 ? ` (lưu ý: ${missingAns} câu chưa có đáp án trong file gốc)` : '';
    console.log(
      `✔ ${fileName} -> src/data/tests/${examData.id}.json (${examData.totalQuestions} câu)${warnSuffix}`
    );
  }

  await fs.writeFile(INDEX_FILE, `${JSON.stringify(testsIndex, null, 2)}\n`, 'utf8');
  console.log(`\n✔ Đã tạo src/data/tests-index.json (${testsIndex.length} đề thi).`);
}

main().catch((err) => {
  console.error('Lỗi nghiêm trọng khi chạy parse-questions:', err);
  process.exit(1);
});
