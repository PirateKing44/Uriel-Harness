import { fromMarkdown } from 'mdast-util-from-markdown';

type Comparison = { name: 'Compare'; args: [string, string[], string[], string[][]] };
type Series = { name: 'Trend'; args: [string, string[], number[], string] };
type Workflow = { name: 'Steps'; args: [string, string[], string[]] };
export type Visual = Comparison | Series | Workflow;
type Part = { text: string } | { visual: Visual | null; complete: boolean };

const label = (value: unknown, limit = 120): value is string =>
  typeof value === 'string' && value.length <= limit && value.trim().length > 0;

const validLabels = (values: unknown, min: number, max: number, limit = 120): values is string[] =>
  Array.isArray(values) && values.length >= min && values.length <= max && values.every((v) => label(v, limit));

/** Only accept one literal call. Never pass a model-authored program into the evaluator. */
export function parseVisual(source: string): Visual | null {
  if (source.length > 16384 || new TextEncoder().encode(source).length > 16384) return null;
  const match = /^\s*root\s*=\s*(Compare|Trend|Steps)\s*\(([\s\S]*)\)\s*$/.exec(source);
  if (!match) return null;
  let args: unknown[];
  try {
    args = JSON.parse('[' + match[2] + ']');
  } catch {
    return null;
  }
  const [title, keys, values, last] = args;
  if (!label(title)) return null;
  if (
    match[1] === 'Compare' &&
    args.length === 4 &&
    validLabels(keys, 2, 6) &&
    validLabels(values, 1, 20) &&
    Array.isArray(last) &&
    last.length === values.length &&
    last.every((row) => validLabels(row, keys.length, keys.length, 500))
  ) {
    return { name: 'Compare', args: [title, keys, values, last] };
  }
  if (
    match[1] === 'Trend' &&
    args.length === 4 &&
    validLabels(keys, 2, 40) &&
    Array.isArray(values) &&
    values.length === keys.length &&
    values.every((v) => typeof v === 'number' && Math.abs(v) <= 1e12) &&
    typeof last === 'string' &&
    last.length <= 32
  ) {
    return { name: 'Trend', args: [title, keys, values, last] };
  }
  if (
    match[1] === 'Steps' &&
    args.length === 3 &&
    validLabels(keys, 2, 12) &&
    validLabels(values, keys.length, keys.length, 500)
  ) {
    return { name: 'Steps', args: [title, keys, values] };
  }
  return null;
}

/** Use Markdown's own block boundaries to leave quotes, lists and fenced examples alone. */
export function splitReply(text: string): Part[] {
  if (!text.includes('```openui')) return [{ text }];
  const parts: Part[] = [];
  let cursor = 0;
  for (const node of fromMarkdown(text).children) {
    if (node.type !== 'code' || node.lang !== 'openui' || node.meta) continue;
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined || !text.startsWith('```openui', start)) continue;
    const before = text.slice(cursor, start);
    if (before.trim()) parts.push({ text: before });
    const complete = /(?:^|\n) {0,3}```+[ \t]*\r?$/.test(text.slice(start, end));
    parts.push({ complete, visual: complete ? parseVisual(node.value) : null });
    cursor = end;
  }
  if (!cursor || text.slice(cursor).trim()) parts.push({ text: text.slice(cursor) });
  return parts;
}

export function visualText({ name, args }: Visual): string {
  if (name === 'Compare') {
    const [title, options, rows, cells] = args;
    return [
      title,
      ...rows.map((row, i) => row + ' — ' + options.map((option, j) => option + ' ' + cells[i][j]).join(' · ')),
    ].join('\n');
  }
  const [title, labels, values, unit] = args;
  return [title, ...labels.map((key, i) => key + ' — ' + values[i] + (unit ? ' ' + unit : ''))].join('\n');
}

export function plainReply(text: string): string {
  if (!text.includes('```openui')) return text;
  return splitReply(text)
    .map((part) => ('text' in part ? part.text : part.visual ? visualText(part.visual) : ''))
    .join('');
}
