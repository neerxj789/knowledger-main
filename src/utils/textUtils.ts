/**
 * Convert HTML note body into a clean single-line plain text snippet for note card previews.
 * Ensures tags like <p><br></p>, <blockquote>, <span style=...>, etc. never leak onto cards.
 */
export function stripHtmlForPreview(html: string, maxLength = 160): string {
  if (!html) return '';

  // Quick check: replace block separators & tags with spaces so words don't glue together
  let normalized = html
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/blockquote|\/h[1-6])\s*\/?>/gi, ' ')
    .replace(/<li[^>]*>/gi, ' • ')
    .replace(/<input[^>]*type=["']checkbox["'][^>]*checked[^>]*>/gi, '☑ ')
    .replace(/<input[^>]*type=["']checkbox["'][^>]*>/gi, '☐ ')
    .replace(/<img[^>]*>/gi, ' ');

  if (typeof document !== 'undefined') {
    const tmp = document.createElement('div');
    tmp.innerHTML = normalized;
    normalized = tmp.textContent || tmp.innerText || '';
  } else {
    normalized = normalized.replace(/<[^>]+>/g, ' ');
  }

  const cleaned = normalized
    .replace(/\u200B/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength).trimEnd()}…` : cleaned;
}

/**
 * Convert HTML note body into structured readable plain text for .txt exports & search indexing.
 */
export function htmlToPlainText(html: string): string {
  if (!html) return '';

  let normalized = html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<input[^>]*type=["']checkbox["'][^>]*checked[^>]*>/gi, '[x] ')
    .replace(/<input[^>]*type=["']checkbox["'][^>]*>/gi, '[ ] ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|blockquote|li|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<\/(td|th)>/gi, '\t')
    .replace(/<img[^>]*alt=["']([^"']*)["'][^>]*>/gi, '[Image: $1]\n')
    .replace(/<img[^>]*>/gi, '[Embedded Image]\n');

  if (typeof document !== 'undefined') {
    const tmp = document.createElement('div');
    tmp.innerHTML = normalized;
    normalized = tmp.textContent || tmp.innerText || '';
  } else {
    normalized = normalized.replace(/<[^>]+>/g, '');
  }

  return normalized
    .replace(/\u200B/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Count actual written words in an HTML note body (ignoring HTML tags & base64 data).
 */
export function countWordsFromHtml(html: string): number {
  const plain = htmlToPlainText(html);
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

/**
 * Format byte count into human-readable memory metric (B, KB, MB).
 */
export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

/**
 * Convert legacy literal `[ ] ` / `[x] ` lines in HTML note bodies into real
 * interactive `<div class="todo-item"><input type="checkbox" /><span>...</span></div>`.
 */
export function normalizeTodoBracketsInHtml(html: string): string {
  if (!html || typeof document === 'undefined') return html;
  if (!/\[([xX ]?)\]/.test(html)) return html;

  const container = document.createElement('div');
  container.innerHTML = html;

  const createTodoEl = (checked: boolean, nodes: Node[]) => {
    const todo = document.createElement('div');
    todo.className = 'todo-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    if (checked) {
      cb.checked = true;
      cb.setAttribute('checked', 'checked');
    }
    const span = document.createElement('span');
    nodes.forEach((n) => span.appendChild(n));
    if (span.childNodes.length === 0) {
      span.innerHTML = '<br/>';
    }
    todo.appendChild(cb);
    todo.appendChild(span);
    return todo;
  };

  const tryMatchPrefix = (firstText: Text | null) => {
    if (!firstText || !firstText.nodeValue) return null;
    const match = firstText.nodeValue.match(/^[\s\u00a0]*\[([xX ]?)\](?:[\s\u00a0]+(.*))?$/);
    if (!match) return null;
    // Require either a space after ']' or sibling content (e.g. "[ ] <strong>...</strong>" -> firstText has trailing space)
    const raw = firstText.nodeValue;
    if (!/^[\s\u00a0]*\[([xX ]?)\][\s\u00a0]+/.test(raw) && !firstText.nextSibling) {
      return null;
    }
    return {
      isChecked: match[1].toLowerCase() === 'x',
      remainder: match[2] ?? ''
    };
  };

  // First, split any <p> or plain <div> containing <br> + "[ ] " lines into separate blocks
  const candidateContainers = Array.from(container.querySelectorAll('p, div'));
  candidateContainers.forEach((el) => {
    if (
      el.classList.contains('todo-item') ||
      el.classList.contains('note-img-wrap') ||
      el.classList.contains('scribble-wrap') ||
      el.querySelector('p, div, table, blockquote, img')
    ) {
      return;
    }
    const htmlPart = el.innerHTML;
    if (!/<br\s*\/?>/i.test(htmlPart) || !/\[([xX ]?)\]/.test(htmlPart)) return;

    const parts = htmlPart.split(/<br\s*\/?>/i);
    if (parts.length <= 1) return;
    const frag = document.createDocumentFragment();
    parts.forEach((part) => {
      const trimmed = part.trim();
      if (!trimmed) return;
      const p = document.createElement('p');
      p.innerHTML = trimmed;
      frag.appendChild(p);
    });
    if (frag.childNodes.length > 0) {
      el.parentNode?.replaceChild(frag, el);
    }
  });

  // Wrap any bare top-level text/inline lines before normalizing blocks
  const rootChildren = Array.from(container.childNodes);
  let inlineRun: Node[] = [];
  const flushInlineRun = (beforeNode: Node | null) => {
    if (inlineRun.length === 0) return;
    const p = document.createElement('p');
    inlineRun.forEach((n) => p.appendChild(n));
    inlineRun = [];
    if (p.textContent && /\[([xX ]?)\]/.test(p.textContent)) {
      container.insertBefore(p, beforeNode);
    } else {
      // Unwrap back if not a checklist line
      const frag = document.createDocumentFragment();
      while (p.firstChild) frag.appendChild(p.firstChild);
      container.insertBefore(frag, beforeNode);
    }
  };

  rootChildren.forEach((node) => {
    const isBlockEl =
      node.nodeType === Node.ELEMENT_NODE &&
      /^(P|DIV|UL|OL|LI|TABLE|BLOCKQUOTE|H[1-6]|HR)$/i.test((node as HTMLElement).tagName);
    const isBr = node.nodeType === Node.ELEMENT_NODE && (node as HTMLElement).tagName === 'BR';
    if (isBlockEl || isBr) {
      flushInlineRun(node);
      if (isBr && node.parentNode === container) {
        // Keep trailing breaks clean
      }
    } else {
      inlineRun.push(node);
    }
  });
  flushInlineRun(null);

  const blocks = Array.from(container.querySelectorAll('p, div, li'));
  blocks.forEach((block) => {
    if (
      block.classList.contains('todo-item') ||
      block.classList.contains('note-img-wrap') ||
      block.classList.contains('scribble-wrap') ||
      block.querySelector('input[type="checkbox"], .todo-item')
    ) {
      return;
    }

    // Only examine leaf-ish text blocks (not outer wrappers containing p/div)
    if (block.querySelector('p, div, table, blockquote')) return;

    const firstTextWalker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let firstText = firstTextWalker.nextNode() as Text | null;
    while (firstText && !(firstText.nodeValue || '').trim()) {
      firstText = firstTextWalker.nextNode() as Text | null;
    }
    const parsed = tryMatchPrefix(firstText);
    if (!parsed || !firstText) return;

    firstText.nodeValue = parsed.remainder;
    const children = Array.from(block.childNodes);
    const todoEl = createTodoEl(parsed.isChecked, children);
    block.parentNode?.replaceChild(todoEl, block);
  });

  return container.innerHTML;
}
