import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ImageRun,
  AlignmentType,
  ShadingType
} from 'docx';
import JSZip from 'jszip';
import { Note } from '../types';
import { htmlToPlainText } from './textUtils';

function formatDate(timestamp?: number): string {
  if (!timestamp) return new Date().toLocaleDateString();
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case '\'':
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return c;
    }
  });
}

function slugify(text: string): string {
  return (
    text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-')
      .substring(0, 50) || 'note'
  );
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatBodyToHtml(body: string): string {
  if (!body) return '';
  if (
    body.includes('<p>') ||
    body.includes('<div>') ||
    body.includes('<img') ||
    body.includes('<table') ||
    body.includes('<h')
  ) {
    return body;
  }
  return body
    .split('\n')
    .map((line) => {
      if (line.startsWith('[ ] ')) {
        return `<p><input type="checkbox" disabled /> ${escapeXml(line.substring(4))}</p>`;
      }
      if (line.startsWith('[x] ') || line.startsWith('[X] ')) {
        return `<p><input type="checkbox" checked disabled /> <del>${escapeXml(line.substring(4))}</del></p>`;
      }
      if (line.startsWith('# ')) return `<h1>${escapeXml(line.substring(2))}</h1>`;
      if (line.startsWith('## ')) return `<h2>${escapeXml(line.substring(3))}</h2>`;
      if (line.startsWith('### ')) return `<h3>${escapeXml(line.substring(4))}</h3>`;
      if (line.startsWith('> ')) return `<blockquote>${escapeXml(line.substring(2))}</blockquote>`;
      if (!line.trim()) return '<p>&nbsp;</p>';
      return `<p>${escapeXml(line)}</p>`;
    })
    .join('');
}

/**
 * Decode a base64 data URL (from uploaded images or scribbles) into Uint8Array + image type for OOXML docx embedding
 */
function decodeDataUrlToBytes(
  dataUrl: string
): { bytes: Uint8Array; type: 'png' | 'jpg' | 'gif' | 'bmp' } | null {
  try {
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif|bmp);base64,(.+)$/i);
    if (!match) return null;
    const rawExt = match[1].toLowerCase();
    const imgType: 'png' | 'jpg' | 'gif' | 'bmp' =
      rawExt === 'jpeg' || rawExt === 'jpg'
        ? 'jpg'
        : rawExt === 'gif'
        ? 'gif'
        : rawExt === 'bmp'
        ? 'bmp'
        : 'png';
    const binaryStr = atob(match[2]);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return { bytes, type: imgType };
  } catch {
    return null;
  }
}

async function resolveImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 480;
      const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
      resolve({
        width: Math.max(80, Math.round(img.width * ratio)),
        height: Math.max(60, Math.round(img.height * ratio))
      });
    };
    img.onerror = () => resolve({ width: 420, height: 260 });
    img.src = dataUrl;
  });
}

function collectInlineRuns(
  node: Node,
  inherited: { bold?: boolean; italics?: boolean; underline?: boolean; strike?: boolean } = {}
): TextRun[] {
  const runs: TextRun[] = [];
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    if (text) {
      runs.push(
        new TextRun({
          text,
          bold: inherited.bold,
          italics: inherited.italics,
          underline: inherited.underline ? {} : undefined,
          strike: inherited.strike,
          size: 22
        })
      );
    }
    return runs;
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'br') {
      runs.push(new TextRun({ break: 1 }));
      return runs;
    }
    const nextStyle = {
      bold: inherited.bold || tag === 'b' || tag === 'strong',
      italics: inherited.italics || tag === 'i' || tag === 'em',
      underline: inherited.underline || tag === 'u',
      strike: inherited.strike || tag === 's' || tag === 'del' || tag === 'strike'
    };
    el.childNodes.forEach((child) => {
      runs.push(...collectInlineRuns(child, nextStyle));
    });
  }
  return runs;
}

/**
 * Build a genuine OOXML .docx Blob for a note, supporting headings, lists, checkboxes, tables, uploaded photos, and handwritten scribbles.
 */
export async function buildDocxBlob(note: Note): Promise<Blob> {
  const title = note.title || 'Untitled note';
  const dateStr = formatDate(note.updatedAt || note.createdAt);
  const tagsStr =
    note.tags && note.tags.length > 0 ? note.tags.map((t) => `#${t}`).join('  ') : 'No tags';

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 120 }
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `${note.type}  ·  ${tagsStr}  ·  ${dateStr}`,
          italics: true,
          color: '6C6A64',
          size: 20
        })
      ],
      spacing: { after: 240 }
    })
  ];

  const html = formatBodyToHtml(note.body || '');
  const container = document.createElement('div');
  container.innerHTML = html;

  const processElement = async (el: Element): Promise<void> => {
    const tag = el.tagName.toLowerCase();

    if (tag === 'img') {
      const src = el.getAttribute('src') || '';
      const decoded = decodeDataUrlToBytes(src);
      if (decoded) {
        const dims = await resolveImageDimensions(src);
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 160, after: 120 },
            children: [
              new ImageRun({
                data: decoded.bytes,
                transformation: dims,
                type: decoded.type
              })
            ]
          })
        );
      }
      return;
    }

    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr'));
      if (rows.length > 0) {
        const docxRows = rows.map(
          (tr, rIdx) =>
            new TableRow({
              children: Array.from(tr.cells).map(
                (cell) =>
                  new TableCell({
                    shading:
                      cell.tagName.toLowerCase() === 'th' || rIdx === 0
                        ? { fill: 'F3F1EB', type: ShadingType.CLEAR, color: 'auto' }
                        : undefined,
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 4, color: 'D9D6CB' },
                      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D9D6CB' },
                      left: { style: BorderStyle.SINGLE, size: 4, color: 'D9D6CB' },
                      right: { style: BorderStyle.SINGLE, size: 4, color: 'D9D6CB' }
                    },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: (cell.textContent || '').trim(),
                            bold: cell.tagName.toLowerCase() === 'th',
                            size: 20
                          })
                        ]
                      })
                    ]
                  })
              )
            })
        );
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: docxRows
          })
        );
      }
      return;
    }

    if (el.classList.contains('todo-item')) {
      const checkbox = el.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
      const checked = !!(checkbox && (checkbox.checked || checkbox.hasAttribute('checked')));
      const spanText = (el.querySelector('span')?.textContent || el.textContent || '').trim();
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `${checked ? '☑' : '☐'}  `,
              bold: true,
              color: 'C96442',
              size: 22
            }),
            new TextRun({
              text: spanText,
              strike: checked,
              color: checked ? '6C6A64' : '141413',
              size: 22
            })
          ]
        })
      );
      return;
    }

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const level =
        tag === 'h1'
          ? HeadingLevel.HEADING_1
          : tag === 'h2'
          ? HeadingLevel.HEADING_2
          : tag === 'h3'
          ? HeadingLevel.HEADING_3
          : HeadingLevel.HEADING_4;
      children.push(
        new Paragraph({
          text: (el.textContent || '').trim(),
          heading: level,
          spacing: { before: 180, after: 80 }
        })
      );
      return;
    }

    if (tag === 'blockquote') {
      children.push(
        new Paragraph({
          indent: { left: 360 },
          spacing: { before: 120, after: 120 },
          children: [
            new TextRun({
              text: (el.textContent || '').trim(),
              italics: true,
              color: '4A4843',
              size: 22
            })
          ]
        })
      );
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll('li'));
      items.forEach((li, idx) => {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `${tag === 'ol' ? `${idx + 1}.` : '•'}  ${(li.textContent || '').trim()}`,
                size: 22
              })
            ]
          })
        );
      });
      return;
    }

    // Container wrapper like note-img-wrap / scribble-wrap / div with nested images/tables/todos
    if (el.querySelector('img, table, .todo-item')) {
      for (const child of Array.from(el.children)) {
        await processElement(child);
      }
      const captionDiv = Array.from(el.children).find(
        (c) => c.tagName.toLowerCase() === 'div' && !c.querySelector('img')
      );
      if (!captionDiv) return;
      return;
    }

    const runs = collectInlineRuns(el);
    if (runs.length > 0) {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: runs
        })
      );
    }
  };

  for (const node of Array.from(container.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent || '').trim();
      if (t) {
        children.push(
          new Paragraph({
            spacing: { after: 120 },
            children: [new TextRun({ text: t, size: 22 })]
          })
        );
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      await processElement(node as Element);
    }
  }

  if (note.ev && note.ev.length > 0) {
    children.push(
      new Paragraph({
        text: 'Attached References & Quotes',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 280, after: 120 }
      })
    );
    note.ev.forEach((e) => {
      children.push(
        new Paragraph({
          indent: { left: 280 },
          spacing: { after: 100 },
          children: [
            new TextRun({ text: `“${e.text}” `, italics: true, size: 21 }),
            new TextRun({
              text: `— ${e.sourceTitle || 'Wikipedia'}${e.sourceUrl ? ` (${e.sourceUrl})` : ''}`,
              color: 'C96442',
              size: 19
            })
          ]
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children
      }
    ]
  });

  return Packer.toBlob(doc);
}

/**
 * Build plain text string for a note
 */
export function buildNoteTxtContent(note: Note): string {
  const title = note.title || 'Untitled note';
  let txt = `${title}\n`;
  txt += `Type: ${note.type} | Tags: ${note.tags.map((t) => `#${t}`).join(' ') || 'None'}\n`;
  txt += `Date: ${formatDate(note.updatedAt || note.createdAt)}\n\n`;
  txt += `--------------------------------------------------\n\n`;
  txt += `${htmlToPlainText(note.body)}\n\n`;

  if (note.ev && note.ev.length > 0) {
    txt += `ATTACHED REFERENCES & QUOTES:\n`;
    note.ev.forEach((e) => {
      txt += `- "${e.text}"\n  Source: ${e.sourceTitle || 'Wikipedia'} (${e.sourceUrl || ''})\n\n`;
    });
  }

  return txt;
}

/**
 * Export a single note as genuine OOXML DOCX (.docx)
 */
export async function exportNoteAsDocx(note: Note): Promise<void> {
  const title = note.title || 'Untitled note';
  const blob = await buildDocxBlob(note);
  downloadBlob(blob, `${slugify(title)}.docx`);
}

/**
 * Export multiple notes as a single ZIP containing BOTH .txt and .docx for EVERY note
 */
export async function exportNotesAsZip(notesToExport: Note[]): Promise<void> {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const n of notesToExport) {
    const base = slugify(n.title || 'untitled-note');
    const count = (usedNames.get(base) || 0) + 1;
    usedNames.set(base, count);
    const fileBase = count === 1 ? base : `${base}-${count}`;

    const txtContent = buildNoteTxtContent(n);
    const docxBlob = await buildDocxBlob(n);

    zip.file(`${fileBase}.txt`, txtContent);
    zip.file(`${fileBase}.docx`, docxBlob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const dateTag = new Date().toISOString().slice(0, 10);
  downloadBlob(zipBlob, `knowledger-notes-${dateTag}.zip`);
}

/**
 * Export as legacy Microsoft Word DOC (.doc)
 */
export function exportNoteAsDoc(note: Note): void {
  const title = note.title || 'Untitled note';
  const htmlContent = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>${escapeXml(title)}</title>
  <style>
    body { font-family: 'DM Sans', Arial, sans-serif; font-size: 11.5pt; line-height: 1.6; color: #0a0a0a; }
    h1 { font-size: 22pt; font-weight: 600; color: #0a0a0a; margin-bottom: 6pt; }
    .meta { font-size: 10pt; color: #52525b; margin-bottom: 18pt; border-bottom: 1pt solid #e4e4e7; padding-bottom: 6pt; }
    blockquote { border: 1pt solid #e4e4e7; border-left: 2pt solid #a1a1aa; background: #f7f7f8; padding: 8pt 12pt; margin: 12pt 0; color: #0a0a0a; font-style: italic; }
    blockquote::before { content: '“'; margin-right: 2pt; color: #52525b; }
    blockquote::after { content: '”'; margin-left: 2pt; color: #52525b; }
    table { border-collapse: collapse; width: 100%; margin: 12pt 0; clear: both; }
    th, td { border: 1pt solid #d4d4d8; padding: 6pt 10pt; text-align: left; }
    th { background: #f7f7f8; font-weight: 600; }
  </style>
</head>
<body>
  <h1>${escapeXml(title)}</h1>
  <div class="meta">
    Type: ${note.type} &middot; Tags: ${note.tags.map((t) => `#${t}`).join(' ')} &middot; Updated: ${formatDate(note.updatedAt)}
  </div>
  <div>
    ${formatBodyToHtml(note.body)}
  </div>
  ${
    note.ev && note.ev.length > 0
      ? `
    <h2>References &amp; Citations</h2>
    ${note.ev
      .map(
        (e) => `
      <blockquote>
        &ldquo;${escapeXml(e.text)}&rdquo;
        <br><small>&mdash; ${escapeXml(e.sourceTitle || 'Wikipedia')} &middot; ${escapeXml(e.sourceUrl || '')}</small>
      </blockquote>`
      )
      .join('')}
  `
      : ''
  }
</body>
</html>`;

  const blob = new Blob(['\ufeff', htmlContent], {
    type: 'application/msword'
  });
  downloadBlob(blob, `${slugify(title)}.doc`);
}

/**
 * Export as PDF (triggers styled print dialog)
 */
export function exportNoteAsPdf(note: Note): void {
  const title = note.title || 'Untitled note';
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    return;
  }

  const printHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${escapeXml(title)} - Knowledger</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&display=swap" rel="stylesheet">
  <style>
    @media print {
      @page { margin: 20mm; size: A4; }
      body { margin: 0; }
    }
    body {
      font-family: 'DM Sans', system-ui, sans-serif;
      font-size: 11pt;
      line-height: 1.65;
      color: #0a0a0a;
      background: #ffffff;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 20px;
    }
    h1 {
      font-family: 'DM Sans', system-ui, sans-serif;
      font-size: 24pt;
      font-weight: 600;
      letter-spacing: -0.02em;
      margin: 0 0 8px;
    }
    .meta-bar {
      display: flex;
      gap: 8px;
      align-items: center;
      font-size: 9pt;
      color: #52525b;
      border-bottom: 1px solid #e4e4e7;
      padding-bottom: 12px;
      margin-bottom: 24px;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 6px;
      background: rgba(62, 84, 211, 0.1);
      color: #3e54d3;
      font-weight: 600;
    }
    blockquote {
      border: 1px solid #e4e4e7;
      border-radius: 10px;
      background-color: #f7f7f8;
      background-image: linear-gradient(#d4d4d8, #d4d4d8);
      background-size: 2px calc(100% - 20px);
      background-position: 12px center;
      background-repeat: no-repeat;
      padding: 11px 16px 11px 24px;
      margin: 16px 0;
      font-style: italic;
    }
    blockquote::before { content: '“'; margin-right: 2px; color: #52525b; }
    blockquote::after { content: '”'; margin-left: 2px; color: #52525b; }
    .note-img-wrap[data-align="left"], .scribble-wrap[data-align="left"] { float: left; width: 46%; margin: 6px 18px 12px 0; text-align: left; }
    .note-img-wrap[data-align="right"], .scribble-wrap[data-align="right"] { float: right; width: 46%; margin: 6px 0 12px 18px; text-align: right; }
    img { max-width: 100%; height: auto; border-radius: 8px; margin: 14px 0; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; clear: both; }
    th, td { border: 1px solid #d4d4d8; padding: 8px 12px; text-align: left; }
    th { background: #f7f7f8; font-weight: 600; }
    .footer {
      margin-top: 40px;
      border-top: 1px solid #e4e4e7;
      padding-top: 10px;
      font-size: 8pt;
      color: #71717a;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <h1>${escapeXml(title)}</h1>
  <div class="meta-bar">
    <span class="badge">${note.type}</span>
    <span>Tags: ${note.tags.map((t) => `#${t}`).join(' ') || 'None'}</span>
    <span>&middot;</span>
    <span>Date: ${formatDate(note.updatedAt || note.createdAt)}</span>
  </div>
  <div class="content">
    ${formatBodyToHtml(note.body)}
  </div>
  ${
    note.ev && note.ev.length > 0
      ? `
    <h3 style="font-family: 'DM Sans', sans-serif; font-weight: 600; margin-top: 28px;">References &amp; Citations</h3>
    ${note.ev
      .map(
        (e) => `
      <blockquote>
        &ldquo;${escapeXml(e.text)}&rdquo;
        <div style="font-size: 9pt; font-style: normal; color: #6c6a64; margin-top: 4px;">
          &mdash; ${escapeXml(e.sourceTitle || 'Wikipedia')} (${escapeXml(e.sourceUrl || '')})
        </div>
      </blockquote>`
      )
      .join('')}
  `
      : ''
  }
  <div class="footer">
    <span>Knowledger</span>
    <span>Exported ${new Date().toLocaleDateString()}</span>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 350);
    };
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(printHtml);
  printWindow.document.close();
}

/**
 * Export as Markdown (.md)
 */
export function exportNoteAsMarkdown(note: Note): void {
  const title = note.title || 'Untitled note';
  let md = `# ${title}\n\n`;
  md += `**Type:** ${note.type}  \n`;
  md += `**Tags:** ${note.tags.map((t) => `#${t}`).join(' ') || 'None'}  \n`;
  md += `**Date:** ${formatDate(note.updatedAt || note.createdAt)}  \n\n`;
  md += `---\n\n`;
  md += `${htmlToPlainText(note.body)}\n\n`;

  if (note.ev && note.ev.length > 0) {
    md += `## References & Citations\n\n`;
    note.ev.forEach((e) => {
      md += `> "${e.text}"\n`;
      md += `> — *${e.sourceTitle || 'Wikipedia'}* (${e.sourceUrl || ''})\n\n`;
    });
  }

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, `${slugify(title)}.md`);
}

/**
 * Export as standalone HTML (.html)
 */
export function exportNoteAsHtml(note: Note): void {
  const title = note.title || 'Untitled note';
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeXml(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&display=swap" rel="stylesheet">
  <style>
    :root { --bg: #f7f7f8; --surface: #ffffff; --ink: #0a0a0a; --mute: #52525b; --line: #e4e4e7; --accent: #3e54d3; }
    body { background: var(--bg); color: var(--ink); font-family: 'DM Sans', system-ui, sans-serif; line-height: 1.7; margin: 0; padding: 40px 20px; }
    .container { max-width: 740px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 36px 40px; }
    h1 { font-family: 'DM Sans', sans-serif; font-weight: 600; font-size: 26pt; margin: 0 0 12px; letter-spacing: -0.02em; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 6px; background: rgba(62, 84, 211, 0.1); color: var(--accent); font-size: 12px; font-weight: 600; }
    .meta { display: flex; gap: 10px; align-items: center; color: var(--mute); font-size: 13px; margin-bottom: 24px; border-bottom: 1px solid var(--line); padding-bottom: 14px; }
    blockquote { border: 1px solid var(--line); border-radius: 10px; background-color: #f7f7f8; background-image: linear-gradient(#d4d4d8, #d4d4d8); background-size: 2px calc(100% - 20px); background-position: 12px center; background-repeat: no-repeat; padding: 11px 16px 11px 24px; margin: 18px 0; font-style: italic; }
    blockquote::before { content: '“'; margin-right: 2px; color: var(--mute); }
    blockquote::after { content: '”'; margin-left: 2px; color: var(--mute); }
    .note-img-wrap[data-align="left"], .scribble-wrap[data-align="left"] { float: left; width: 46%; margin: 6px 18px 12px 0; text-align: left; }
    .note-img-wrap[data-align="right"], .scribble-wrap[data-align="right"] { float: right; width: 46%; margin: 6px 0 12px 18px; text-align: right; }
    img { max-width: 100%; border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; margin: 18px 0; clear: both; }
    th, td { border: 1px solid #d4d4d8; padding: 8px 12px; text-align: left; }
    th { background: #f7f7f8; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <div class="badge">${note.type}</div>
    <h1>${escapeXml(title)}</h1>
    <div class="meta">
      <span>Tags: ${note.tags.map((t) => `#${t}`).join(' ') || 'None'}</span>
      <span>&middot;</span>
      <span>${formatDate(note.updatedAt || note.createdAt)}</span>
    </div>
    <div class="body">${formatBodyToHtml(note.body)}</div>
    ${
      note.ev && note.ev.length > 0
        ? `
      <h3 style="font-family: 'DM Sans', sans-serif; font-weight: 600; margin-top: 32px;">References &amp; Citations</h3>
      ${note.ev
        .map(
          (e) => `
        <blockquote>
          &ldquo;${escapeXml(e.text)}&rdquo;
          <div style="font-size: 12px; font-style: normal; color: var(--mute); margin-top: 4px;">
            &mdash; ${escapeXml(e.sourceTitle || 'Wikipedia')} (${escapeXml(e.sourceUrl || '')})
          </div>
        </blockquote>`
        )
        .join('')}
    `
        : ''
    }
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  downloadBlob(blob, `${slugify(title)}.html`);
}

/**
 * Export a single note as Plain Text (.txt)
 */
export function exportNoteAsTxt(note: Note): void {
  const title = note.title || 'Untitled note';
  const txt = buildNoteTxtContent(note);
  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, `${slugify(title)}.txt`);
}
