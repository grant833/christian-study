import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Render trusted (owner-authored) Markdown to HTML. */
export function md(src: string | undefined): string {
  if (!src) return '';
  return marked.parse(src, { async: false }) as string;
}

/** Format a dates object as a short human string, e.g. "c. 296 – 373" or "325". */
export function formatDates(d?: { start?: number; end?: number; precision?: string } | null): string {
  if (!d || (d.start === undefined && d.end === undefined)) return '';
  const yr = (n: number) => (n < 0 ? `${-n} BC` : `${n}`);
  const approx = d.precision && d.precision !== 'exact' ? 'c. ' : '';
  if (d.start !== undefined && d.end !== undefined && d.start !== d.end) {
    return `${approx}${yr(d.start)} – ${yr(d.end)}`;
  }
  const only = d.start ?? d.end!;
  return `${approx}${yr(only)}`;
}
