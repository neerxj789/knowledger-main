import React, { useState, useRef, useEffect } from 'react';
import { AppLanguage, Note, ScrapItem } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { translateTextClient } from '../utils/translateClient';
import { Icon } from './Icon';
import { ScribblePad } from './ScribblePad';
import { MediaEditorModal, MediaEditorTarget } from './MediaEditorModal';
import { ConfirmModal, ConfirmDialogState } from './ConfirmModal';
import { CustomSelectionToolbar } from './CustomSelectionToolbar';
import {
  exportNoteAsDocx,
  exportNoteAsDoc,
  exportNoteAsPdf,
  exportNoteAsMarkdown,
  exportNoteAsHtml,
  exportNoteAsTxt
} from '../utils/exportUtils';
import { normalizeTodoBracketsInHtml } from '../utils/textUtils';

interface NoteViewProps {
  note: Note;
  language: AppLanguage;
  edit: (updates: Partial<Note>) => void;
  noteScrap?: ScrapItem[];
  onDeleteScrapItem?: (id: number) => void;
  onMarkScrapReviewed?: (id: number) => void;
  onDeleteNote: (id: number) => void;
  onArchiveNote?: (id: number) => void;
  onDuplicateNote?: (note: Note) => void;
  onNotify?: (msg: string) => void;
  onBack?: () => void;
  onOpenResearch?: () => void;
  isMobile?: boolean;
}

function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const TEXT_COLORS = [
  { name: 'Ink', hex: '#0A0A0A' },
  { name: 'Muted', hex: '#52525B' },
  { name: 'Indigo', hex: '#3E54D3' },
  { name: 'Crimson', hex: '#DC2626' },
  { name: 'Forest', hex: '#059669' },
  { name: 'Amber', hex: '#D97706' },
  { name: 'Purple', hex: '#7C3AED' }
];

const HIGHLIGHT_COLORS = [
  { name: 'Indigo Tint', hex: '#E0E7FF' },
  { name: 'Amber', hex: '#FEF3C7' },
  { name: 'Mint', hex: '#D1FAE5' },
  { name: 'Sky', hex: '#E0F2FE' },
  { name: 'Lavender', hex: '#EDE9FE' },
  { name: 'Rose', hex: '#FFE4E6' },
  { name: 'Clear', hex: 'transparent' }
];

export function NoteView({
  note,
  language,
  edit,
  noteScrap = [],
  onDeleteScrapItem,
  onMarkScrapReviewed,
  onDeleteNote,
  onArchiveNote,
  onDuplicateNote,
  onNotify,
  onBack,
  onOpenResearch,
  isMobile = false
}: NoteViewProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const [activeDrawer, setActiveDrawer] = useState<'none' | 'aa' | 'camera'>('none');
  const [isNoteScrapOpen, setIsNoteScrapOpen] = useState(true);
  const [desktopColorPopover, setDesktopColorPopover] = useState<'none' | 'ink' | 'hl' | 'heading'>('none');
  const [isScribbleOpen, setIsScribbleOpen] = useState(false);
  const [editingScribbleSrc, setEditingScribbleSrc] = useState<string | null>(null);
  const [mediaEditorTarget, setMediaEditorTarget] = useState<MediaEditorTarget | null>(null);
  const [selectedMediaRect, setSelectedMediaRect] = useState<DOMRect | null>(null);
  const [selectedMediaMeta, setSelectedMediaMeta] = useState<{
    isScribble: boolean;
    widthPct: number;
  } | null>(null);
  const [noteConfirmDialog, setNoteConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showTagsPopover, setShowTagsPopover] = useState(false);
  const [tagsPopoverPos, setTagsPopoverPos] = useState<{ top: number; left: number; width: number }>({
    top: 56,
    left: 12,
    width: 260
  });
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [hasExistingLink, setHasExistingLink] = useState(false);
  const editingAnchorRef = useRef<HTMLAnchorElement | null>(null);

  // Tags
  const [tagInput, setTagInput] = useState('');

  // Undo / Redo history stack
  const [history, setHistory] = useState<string[]>([note.body]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Selection floating palette state
  const [selectionRange, setSelectionRange] = useState<{ x: number; y: number; text: string } | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  // Table management state
  const [activeTable, setActiveTable] = useState<HTMLTableElement | null>(null);
  const [activeCell, setActiveCell] = useState<HTMLTableCellElement | null>(null);

  // Active text format state
  const [activeFormat, setActiveFormat] = useState<'body' | 'H1' | 'H2' | 'H3' | 'H4'>('body');
  const [activeAlign, setActiveAlign] = useState<'left' | 'center' | 'right'>('left');
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    ul: false,
    ol: false,
    quote: false,
    link: false,
    indented: false
  });

  // Subtle status chip feedback
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const titleRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const tagsMenuRef = useRef<HTMLDivElement>(null);
  const desktopToolbarRef = useRef<HTMLDivElement>(null);
  const mediaBarRef = useRef<HTMLDivElement>(null);
  const selectedMediaElRef = useRef<HTMLImageElement | null>(null);
  const editingMediaElRef = useRef<HTMLImageElement | null>(null);
  const inputSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync title & body when note.id changes
  useEffect(() => {
    const normalizedBody = normalizeTodoBracketsInHtml(note.body || '');
    if (titleRef.current) {
      titleRef.current.innerText = note.title || '';
    }
    if (bodyRef.current) {
      bodyRef.current.innerHTML = normalizedBody;
    }
    setActiveDrawer('none');
    setDesktopColorPopover('none');
    setShowMoreMenu(false);
    setShowTagsPopover(false);
    setShowLinkInput(false);
    setLinkUrl('');
    setHasExistingLink(false);
    editingAnchorRef.current = null;
    setActiveTable(null);
    setActiveCell(null);
    setSelectionRange(null);
    selectedMediaElRef.current = null;
    editingMediaElRef.current = null;
    setSelectedMediaRect(null);
    setSelectedMediaMeta(null);
    setMediaEditorTarget(null);
    setEditingScribbleSrc(null);
    setHistory([normalizedBody]);
    setHistoryIndex(0);
  }, [note.id]);

  // Close menus & deselect media on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
      if (tagsMenuRef.current && !tagsMenuRef.current.contains(e.target as Node)) {
        setShowTagsPopover(false);
      }
      if (desktopToolbarRef.current && !desktopToolbarRef.current.contains(e.target as Node)) {
        setDesktopColorPopover('none');
      }
      const target = e.target as HTMLElement | null;
      if (
        selectedMediaElRef.current &&
        target &&
        target !== selectedMediaElRef.current &&
        !mediaBarRef.current?.contains(target)
      ) {
        selectedMediaElRef.current = null;
        setSelectedMediaRect(null);
        setSelectedMediaMeta(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Keep selected media overlay synchronized on scroll or resize
  useEffect(() => {
    const syncRect = () => {
      const el = selectedMediaElRef.current;
      if (el && document.contains(el)) {
        setSelectedMediaRect(el.getBoundingClientRect());
      } else if (el) {
        selectedMediaElRef.current = null;
        setSelectedMediaRect(null);
        setSelectedMediaMeta(null);
      }
    };
    window.addEventListener('resize', syncRect);
    window.addEventListener('scroll', syncRect, true);
    return () => {
      window.removeEventListener('resize', syncRect);
      window.removeEventListener('scroll', syncRect, true);
    };
  }, []);

  // Suppress OS native context menu when text is selected so only custom icon bar appears
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  const showStatus = (msg: string) => {
    setStatusMessage(msg);
    onNotify?.(msg);
    setTimeout(() => setStatusMessage(null), 3200);
  };

  const findAnchorAtSelection = (rangeOverride?: Range | null): HTMLAnchorElement | null => {
    if (!bodyRef.current) return null;
    const sel = window.getSelection();
    const range =
      rangeOverride ||
      (sel && sel.rangeCount > 0 && bodyRef.current.contains(sel.anchorNode)
        ? sel.getRangeAt(0)
        : savedRangeRef.current);
    if (!range) return null;

    const getAnchor = (node: Node | null): HTMLAnchorElement | null => {
      if (!node || !bodyRef.current?.contains(node)) return null;
      const el = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
      const found = el?.closest('a') as HTMLAnchorElement | null;
      return found && bodyRef.current.contains(found) ? found : null;
    };

    const direct = getAnchor(range.startContainer) || getAnchor(range.endContainer) || getAnchor(range.commonAncestorContainer);
    if (direct) return direct;

    const anchors = Array.from(bodyRef.current.querySelectorAll('a'));
    for (const a of anchors) {
      try {
        if (range.intersectsNode(a)) return a as HTMLAnchorElement;
      } catch {}
    }
    return null;
  };

  const syncEditorFormatState = () => {
    if (!bodyRef.current) return;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !bodyRef.current.contains(sel.anchorNode)) return;

    const anchorNode = sel.anchorNode;
    const el =
      anchorNode?.nodeType === Node.ELEMENT_NODE
        ? (anchorNode as HTMLElement)
        : anchorNode?.parentElement;

    if (el && bodyRef.current.contains(el)) {
      const headingEl = el.closest('h1, h2, h3, h4');
      if (headingEl && bodyRef.current.contains(headingEl)) {
        setActiveFormat(headingEl.tagName.toUpperCase() as 'H1' | 'H2' | 'H3' | 'H4');
      } else {
        setActiveFormat('body');
      }

      const blockEl = (el.closest('h1, h2, h3, h4, p, blockquote, li, div') as HTMLElement | null);
      if (blockEl && blockEl !== bodyRef.current && bodyRef.current.contains(blockEl)) {
        const alignRaw = blockEl.style.textAlign || window.getComputedStyle(blockEl).textAlign || 'left';
        if (alignRaw === 'center') setActiveAlign('center');
        else if (alignRaw === 'right' || alignRaw === 'end') setActiveAlign('right');
        else setActiveAlign('left');
      } else {
        setActiveAlign('left');
      }

      const padLeft = blockEl && blockEl !== bodyRef.current ? parseInt(blockEl.style.paddingLeft || '0', 10) : 0;
      const inNestedList = !!el.closest('ul ul, ol ol, ul ol, ol ul');
      const inQuote = !!el.closest('blockquote') && bodyRef.current.contains(el.closest('blockquote'));
      const onLink = !!findAnchorAtSelection(sel.getRangeAt(0));

      let bold = false;
      let italic = false;
      let underline = false;
      let strikeThrough = false;
      let ul = false;
      let ol = false;
      try {
        bold = document.queryCommandState('bold');
        italic = document.queryCommandState('italic');
        underline = document.queryCommandState('underline');
        strikeThrough = document.queryCommandState('strikeThrough');
        ul = document.queryCommandState('insertUnorderedList');
        ol = document.queryCommandState('insertOrderedList');
      } catch {}

      setActiveFormats({
        bold,
        italic,
        underline,
        strikeThrough,
        ul,
        ol,
        quote: inQuote,
        link: onLink,
        indented: padLeft > 0 || inNestedList
      });
    }
  };

  // Capture selection cleanly without forcing mobile keyboard open
  const handleBodySelect = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && bodyRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      syncEditorFormatState();
    }
    if (!sel || sel.isCollapsed || !bodyRef.current?.contains(sel.anchorNode)) {
      setSelectionRange(null);
      return;
    }
    const text = sel.toString().trim();
    if (text.length > 0) {
      try {
        const range = sel.getRangeAt(0);
        savedRangeRef.current = range.cloneRange();
        const rect = range.getBoundingClientRect();
        setSelectionRange({
          x: Math.max(rect.left + rect.width / 2, 80),
          y: Math.max(rect.top - 8, 52),
          text
        });
      } catch {
        setSelectionRange(null);
      }
    } else {
      setSelectionRange(null);
    }
  };

  const restoreSavedSelection = () => {
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const commitBodyChange = (newHtml: string) => {
    edit({ body: newHtml });
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), newHtml]);
    setHistoryIndex((prev) => prev + 1);
  };

  const tryConvertCurrentLineToTodo = (): boolean => {
    if (!bodyRef.current) return false;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !sel.isCollapsed) return false;
    const anchor = sel.anchorNode;
    if (!anchor || !bodyRef.current.contains(anchor)) return false;

    const anchorEl =
      anchor.nodeType === Node.ELEMENT_NODE
        ? (anchor as HTMLElement)
        : anchor.parentElement;
    if (!anchorEl) return false;
    if (anchorEl.closest('.todo-item, table, blockquote, .note-img-wrap, .scribble-wrap')) {
      return false;
    }

    const blockCandidate = anchorEl.closest('p, div, li') as HTMLElement | null;
    if (
      blockCandidate &&
      blockCandidate !== bodyRef.current &&
      bodyRef.current.contains(blockCandidate) &&
      !blockCandidate.querySelector('p, div, table, blockquote')
    ) {
      const walker = document.createTreeWalker(blockCandidate, NodeFilter.SHOW_TEXT);
      let firstText = walker.nextNode() as Text | null;
      while (firstText && !(firstText.nodeValue || '').trim()) {
        firstText = walker.nextNode() as Text | null;
      }
      if (!firstText || !firstText.nodeValue) return false;
      const match = firstText.nodeValue.match(/^[\s\u00a0]*\[([xX ]?)\][\s\u00a0]+(.*)$/);
      if (!match) return false;

      const isChecked = match[1].toLowerCase() === 'x';
      firstText.nodeValue = match[2];
      const children = Array.from(blockCandidate.childNodes);
      const todo = document.createElement('div');
      todo.className = 'todo-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      if (isChecked) {
        cb.checked = true;
        cb.setAttribute('checked', 'checked');
      }
      const span = document.createElement('span');
      children.forEach((c) => span.appendChild(c));
      if (!span.textContent && !span.querySelector('br')) {
        span.innerHTML = '<br/>';
      }
      todo.appendChild(cb);
      todo.appendChild(span);
      blockCandidate.parentNode?.replaceChild(todo, blockCandidate);

      const nextRange = document.createRange();
      if (firstText.nodeValue && span.contains(firstText)) {
        nextRange.setStart(firstText, 0);
      } else {
        nextRange.setStart(span, 0);
      }
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      return true;
    }

    // Direct text node inside .body
    if (anchor.nodeType === Node.TEXT_NODE && anchor.parentNode === bodyRef.current && anchor.nodeValue) {
      const match = anchor.nodeValue.match(/^[\s\u00a0]*\[([xX ]?)\][\s\u00a0]+(.*)$/);
      if (!match) return false;
      const isChecked = match[1].toLowerCase() === 'x';
      const remainderText = document.createTextNode(match[2]);
      const parent = anchor.parentNode;
      const todo = document.createElement('div');
      todo.className = 'todo-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      if (isChecked) {
        cb.checked = true;
        cb.setAttribute('checked', 'checked');
      }
      const span = document.createElement('span');
      if (match[2]) {
        span.appendChild(remainderText);
      } else {
        span.innerHTML = '<br/>';
      }
      todo.appendChild(cb);
      todo.appendChild(span);
      parent.replaceChild(todo, anchor);

      const nextRange = document.createRange();
      if (match[2]) {
        nextRange.setStart(remainderText, 0);
      } else {
        nextRange.setStart(span, 0);
      }
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      return true;
    }

    return false;
  };

  const handleBodyInput = () => {
    if (!bodyRef.current) return;
    const converted = tryConvertCurrentLineToTodo();
    const html = bodyRef.current.innerHTML;
    syncEditorFormatState();
    if (converted) {
      commitBodyChange(html);
      return;
    }
    if (inputSaveTimerRef.current) clearTimeout(inputSaveTimerRef.current);
    inputSaveTimerRef.current = setTimeout(() => {
      edit({ body: html });
    }, 300);
  };

  const handleBodyKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!bodyRef.current) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openLinkEditor();
      return;
    }

    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const anchor = sel.anchorNode;
    const anchorEl =
      anchor?.nodeType === Node.ELEMENT_NODE
        ? (anchor as HTMLElement)
        : anchor?.parentElement;

    if (e.key === 'Tab') {
      const td = anchorEl?.closest('td, th') as HTMLTableCellElement | null;
      if (td && bodyRef.current.contains(td)) {
        const table = td.closest('table');
        if (table) {
          e.preventDefault();
          const cells = Array.from(table.querySelectorAll('th, td')) as HTMLElement[];
          const idx = cells.indexOf(td);
          const nextCell = cells[e.shiftKey ? idx - 1 : idx + 1];
          if (nextCell) {
            const r = document.createRange();
            r.selectNodeContents(nextCell);
            r.collapse(false);
            sel.removeAllRanges();
            sel.addRange(r);
            setActiveCell(nextCell as HTMLTableCellElement);
          }
          return;
        }
      }
      if (bodyRef.current.contains(anchor || null)) {
        e.preventDefault();
        applyIndent(e.shiftKey ? 'out' : 'in');
        return;
      }
    }

    const todoEl = anchorEl?.closest('.todo-item') as HTMLElement | null;
    if (!todoEl || !bodyRef.current.contains(todoEl)) return;

    const spanEl = todoEl.querySelector('span');
    const cleanText = (spanEl?.textContent || '').replace(/\u200B/g, '').trim();

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!cleanText) {
        const p = document.createElement('p');
        p.innerHTML = '<br/>';
        todoEl.parentNode?.replaceChild(p, todoEl);
        const r = document.createRange();
        r.setStart(p, 0);
        r.collapse(true);
        sel.removeAllRanges();
        sel.addRange(r);
        commitBodyChange(bodyRef.current.innerHTML);
        return;
      }

      // Split trailing content after caret into new checklist item
      const newTodo = document.createElement('div');
      newTodo.className = 'todo-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      const newSpan = document.createElement('span');

      if (spanEl && sel.isCollapsed) {
        const tailRange = document.createRange();
        tailRange.setStart(sel.anchorNode!, sel.anchorOffset);
        tailRange.setEnd(spanEl, spanEl.childNodes.length);
        const extracted = tailRange.extractContents();
        newSpan.appendChild(extracted);
      }
      if (!newSpan.textContent && !newSpan.querySelector('br')) {
        newSpan.innerHTML = '<br/>';
      }
      if (spanEl && !spanEl.textContent && !spanEl.querySelector('br')) {
        spanEl.innerHTML = '<br/>';
      }

      newTodo.appendChild(cb);
      newTodo.appendChild(newSpan);
      todoEl.after(newTodo);

      const nextRange = document.createRange();
      nextRange.setStart(newSpan, 0);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      commitBodyChange(bodyRef.current.innerHTML);
    } else if (e.key === 'Backspace' && sel.isCollapsed && !cleanText) {
      e.preventDefault();
      const p = document.createElement('p');
      p.innerHTML = '<br/>';
      todoEl.parentNode?.replaceChild(p, todoEl);
      const r = document.createRange();
      r.setStart(p, 0);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
      commitBodyChange(bodyRef.current.innerHTML);
    }
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIdx = historyIndex - 1;
      setHistoryIndex(newIdx);
      const prevBody = history[newIdx];
      if (bodyRef.current) bodyRef.current.innerHTML = prevBody;
      edit({ body: prevBody });
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIdx = historyIndex + 1;
      setHistoryIndex(newIdx);
      const nextBody = history[newIdx];
      if (bodyRef.current) bodyRef.current.innerHTML = nextBody;
      edit({ body: nextBody });
    }
  };

  const handleCut = () => {
    if (!selectionRange) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(selectionRange.text).catch(() => {});
    }
    restoreSavedSelection();
    document.execCommand('delete');
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
    setSelectionRange(null);
  };

  const handleCopy = () => {
    if (!selectionRange) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(selectionRange.text).catch(() => {});
    }
    showStatus(t.copy);
  };

  const handleSelectAll = () => {
    if (!bodyRef.current) return;
    const range = document.createRange();
    range.selectNodeContents(bodyRef.current);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    savedRangeRef.current = range.cloneRange();
    const rect = range.getBoundingClientRect();
    setSelectionRange({
      x: Math.max(rect.left + rect.width / 2, 80),
      y: Math.max(rect.top - 8, 52),
      text: sel?.toString() || ''
    });
  };

  const handleTranslate = async () => {
    if (!selectionRange) return;
    const phrase = selectionRange.text;
    showStatus(`${t.translate}…`);
    const res = await translateTextClient(phrase, language);
    showStatus(`${res.targetLabel}: ${res.translatedText}`);
  };

  const applyCommand = (command: string, value: string | undefined = undefined) => {
    restoreSavedSelection();
    document.execCommand(command, false, value);
    if (bodyRef.current) {
      commitBodyChange(bodyRef.current.innerHTML);
      syncEditorFormatState();
    }
  };

  const applyHeading = (h: 'H1' | 'H2' | 'H3' | 'H4' | 'body') => {
    setActiveFormat(h);
    setDesktopColorPopover('none');
    restoreSavedSelection();
    if (h === 'body') {
      document.execCommand('formatBlock', false, '<p>');
    } else {
      document.execCommand('formatBlock', false, `<${h.toLowerCase()}>`);
    }
    if (bodyRef.current) {
      commitBodyChange(bodyRef.current.innerHTML);
      syncEditorFormatState();
    }
  };

  const applyAlignment = (align: 'left' | 'center' | 'right') => {
    setActiveAlign(align);
    restoreSavedSelection();
    const cmd =
      align === 'center' ? 'justifyCenter' : align === 'right' ? 'justifyRight' : 'justifyLeft';
    document.execCommand(cmd, false);

    // Ensure direct block alignment is updated cleanly even inside custom blocks
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && bodyRef.current?.contains(sel.anchorNode)) {
      const anchorEl =
        sel.anchorNode?.nodeType === Node.ELEMENT_NODE
          ? (sel.anchorNode as HTMLElement)
          : sel.anchorNode?.parentElement;
      const blockEl = anchorEl?.closest('p, h1, h2, h3, h4, blockquote, li, div') as HTMLElement | null;
      if (blockEl && blockEl !== bodyRef.current && bodyRef.current.contains(blockEl)) {
        if (align === 'left') blockEl.style.removeProperty('text-align');
        else blockEl.style.textAlign = align;
      }
    }

    if (bodyRef.current) {
      commitBodyChange(bodyRef.current.innerHTML);
      syncEditorFormatState();
    }
  };

  const applyIndent = (dir: 'in' | 'out') => {
    if (!bodyRef.current) return;
    restoreSavedSelection();
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !bodyRef.current.contains(sel.anchorNode)) {
      bodyRef.current.focus();
    }
    const activeSel = window.getSelection();
    const anchorNode = activeSel?.anchorNode;
    const anchorEl =
      anchorNode?.nodeType === Node.ELEMENT_NODE
        ? (anchorNode as HTMLElement)
        : anchorNode?.parentElement;

    const liEl = anchorEl?.closest('li');
    if (liEl && bodyRef.current.contains(liEl)) {
      document.execCommand(dir === 'in' ? 'indent' : 'outdent', false);
      commitBodyChange(bodyRef.current.innerHTML);
      syncEditorFormatState();
      return;
    }

    // Collect selected top-level blocks inside bodyRef, or format current block into <p> if loose text
    let targetBlocks: HTMLElement[] = [];
    const blockCandidates = Array.from(
      bodyRef.current.querySelectorAll('p, h1, h2, h3, h4, blockquote, div.todo-item')
    ) as HTMLElement[];

    if (activeSel && activeSel.rangeCount > 0 && !activeSel.isCollapsed) {
      const range = activeSel.getRangeAt(0);
      targetBlocks = blockCandidates.filter((blk) => {
        try {
          return range.intersectsNode(blk);
        } catch {
          return false;
        }
      });
    }

    if (targetBlocks.length === 0 && anchorEl) {
      let currentBlock = anchorEl.closest('p, h1, h2, h3, h4, blockquote, div.todo-item') as HTMLElement | null;
      if (!currentBlock || currentBlock === bodyRef.current || !bodyRef.current.contains(currentBlock)) {
        document.execCommand('formatBlock', false, '<p>');
        const nextSel = window.getSelection();
        const nextAnchor = nextSel?.anchorNode;
        const nextEl =
          nextAnchor?.nodeType === Node.ELEMENT_NODE
            ? (nextAnchor as HTMLElement)
            : nextAnchor?.parentElement;
        currentBlock = nextEl?.closest('p, h1, h2, h3, h4, blockquote, div.todo-item') as HTMLElement | null;
      }
      if (currentBlock && currentBlock !== bodyRef.current && bodyRef.current.contains(currentBlock)) {
        targetBlocks = [currentBlock];
      }
    }

    targetBlocks.forEach((blk) => {
      const cur = parseInt(blk.style.paddingLeft || '0', 10) || 0;
      const next = dir === 'in' ? Math.min(cur + 28, 168) : Math.max(cur - 28, 0);
      if (next === 0) blk.style.removeProperty('padding-left');
      else blk.style.paddingLeft = `${next}px`;
    });

    commitBodyChange(bodyRef.current.innerHTML);
    syncEditorFormatState();
  };

  const handleToggleFont = () => {
    const next: 'H1' | 'H2' | 'H3' | 'body' =
      activeFormat === 'body'
        ? 'H2'
        : activeFormat === 'H2'
        ? 'H3'
        : activeFormat === 'H3'
        ? 'H1'
        : 'body';
    applyHeading(next);
  };

  const applyHighlightColor = (colorHex: string) => {
    restoreSavedSelection();
    if (colorHex === 'transparent') {
      document.execCommand('hiliteColor', false, 'transparent');
      document.execCommand('backColor', false, 'transparent');
    } else {
      document.execCommand('hiliteColor', false, colorHex);
    }
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
    setDesktopColorPopover('none');
  };

  const applyTextColor = (colorHex: string) => {
    restoreSavedSelection();
    document.execCommand('foreColor', false, colorHex);
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
    setDesktopColorPopover('none');
  };

  const insertHtmlAtCursorOrEnd = (html: string) => {
    if (!bodyRef.current) return;
    const sel = window.getSelection();
    const isInsideBody =
      sel && sel.rangeCount > 0 && bodyRef.current.contains(sel.anchorNode);

    if (isInsideBody) {
      document.execCommand('insertHTML', false, html);
    } else if (savedRangeRef.current && bodyRef.current.contains(savedRangeRef.current.startContainer)) {
      restoreSavedSelection();
      document.execCommand('insertHTML', false, html);
    } else {
      bodyRef.current.insertAdjacentHTML('beforeend', html);
    }
    commitBodyChange(bodyRef.current.innerHTML);
  };

  const insertChecklist = () => {
    const todoHtml = `<div class="todo-item"><input type="checkbox" /><span>Task item</span></div><p><br/></p>`;
    insertHtmlAtCursorOrEnd(todoHtml);
  };

  const insertTable = () => {
    const tableHtml = `<table style="width:100%;border-collapse:collapse;margin:16px 0;border:1px solid var(--line-strong);"><thead><tr style="background:var(--sunk);"><th style="border:1px solid var(--line-strong);padding:8px 12px;text-align:left;font-weight:600;">Column 1</th><th style="border:1px solid var(--line-strong);padding:8px 12px;text-align:left;font-weight:600;">Column 2</th><th style="border:1px solid var(--line-strong);padding:8px 12px;text-align:left;font-weight:600;">Column 3</th></tr></thead><tbody><tr><td style="border:1px solid var(--line-strong);padding:8px 12px;"><br/></td><td style="border:1px solid var(--line-strong);padding:8px 12px;"><br/></td><td style="border:1px solid var(--line-strong);padding:8px 12px;"><br/></td></tr><tr><td style="border:1px solid var(--line-strong);padding:8px 12px;"><br/></td><td style="border:1px solid var(--line-strong);padding:8px 12px;"><br/></td><td style="border:1px solid var(--line-strong);padding:8px 12px;"><br/></td></tr></tbody></table><p><br/></p>`;
    insertHtmlAtCursorOrEnd(tableHtml);
    if (bodyRef.current) {
      const tables = bodyRef.current.querySelectorAll('table');
      if (tables.length > 0) {
        setActiveTable(tables[tables.length - 1]);
      }
    }
  };

  const handleAddRow = (above = false) => {
    const table = activeTable || bodyRef.current?.querySelector('table');
    if (!table) return;
    const firstRow = table.rows[0];
    const colCount = firstRow ? firstRow.cells.length : 3;
    const tbody = table.querySelector('tbody') || table;
    const newRow = document.createElement('tr');
    for (let i = 0; i < colCount; i++) {
      const td = document.createElement('td');
      td.style.border = '1px solid var(--line-strong)';
      td.style.padding = '8px 12px';
      td.innerHTML = '<br/>';
      newRow.appendChild(td);
    }
    const currentTr = activeCell?.closest('tr');
    if (currentTr && currentTr.parentNode) {
      if (above) currentTr.before(newRow);
      else currentTr.after(newRow);
    } else {
      tbody.appendChild(newRow);
    }
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
  };

  const handleAddColumn = (left = false) => {
    const table = activeTable || bodyRef.current?.querySelector('table');
    if (!table) return;
    const targetIndex = activeCell
      ? activeCell.cellIndex
      : (table.rows[0]?.cells.length || 1) - 1;
    const insertIdx = left ? targetIndex : targetIndex + 1;

    for (let r = 0; r < table.rows.length; r++) {
      const row = table.rows[r];
      const isHeader =
        row.parentElement?.tagName.toLowerCase() === 'thead' ||
        (r === 0 && row.cells[0]?.tagName.toLowerCase() === 'th');
      const cell = isHeader ? document.createElement('th') : document.createElement('td');
      cell.style.border = '1px solid var(--line-strong)';
      cell.style.padding = '8px 12px';
      if (isHeader) {
        cell.style.fontWeight = '600';
        cell.style.textAlign = 'left';
        cell.style.background = 'var(--sunk)';
        cell.textContent = `Column ${row.cells.length + 1}`;
      } else {
        cell.innerHTML = '<br/>';
      }
      if (insertIdx < row.cells.length) row.insertBefore(cell, row.cells[insertIdx]);
      else row.appendChild(cell);
    }
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
  };

  const handleDeleteRow = () => {
    const table = activeTable || bodyRef.current?.querySelector('table');
    if (!table) return;
    const currentTr =
      activeCell?.closest('tr') || (table.rows.length > 1 ? table.rows[table.rows.length - 1] : null);
    if (!currentTr) return;
    if (table.rows.length <= 1) {
      handleDeleteTable();
      return;
    }
    currentTr.remove();
    setActiveCell(null);
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
  };

  const handleDeleteColumn = () => {
    const table = activeTable || bodyRef.current?.querySelector('table');
    if (!table) return;
    const firstRow = table.rows[0];
    if (!firstRow) return;
    if (firstRow.cells.length <= 1) {
      handleDeleteTable();
      return;
    }
    const colIdx = activeCell ? activeCell.cellIndex : firstRow.cells.length - 1;
    for (let r = 0; r < table.rows.length; r++) {
      const row = table.rows[r];
      if (row.cells[colIdx]) row.cells[colIdx].remove();
    }
    setActiveCell(null);
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
  };

  const handleDeleteTable = () => {
    const table = activeTable || bodyRef.current?.querySelector('table');
    if (!table) return;
    table.remove();
    setActiveTable(null);
    setActiveCell(null);
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
  };

  const embedImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const safeName = escapeHtmlText(file.name || 'Image');
      const imgHtml = `<div class="note-img-wrap" style="margin:14px 0;text-align:center;"><img src="${dataUrl}" alt="${safeName}" style="max-width:100%;max-height:420px;border-radius:8px;border:1px solid var(--line);display:inline-block;" /><div class="media-caption" style="font-size:11px;color:var(--mute);margin-top:4px;font-style:italic;">${safeName}</div></div><p><br/></p>`;
      insertHtmlAtCursorOrEnd(imgHtml);
      setActiveDrawer('none');
    };
    reader.readAsDataURL(file);
  };

  // Real image file upload (embedded inline cleanly as base64 in SQLite)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    embedImageFile(file);
    e.target.value = '';
  };

  const handleInsertScribble = (imageDataUrl: string) => {
    if (editingMediaElRef.current && document.contains(editingMediaElRef.current)) {
      editingMediaElRef.current.src = imageDataUrl;
      const wrap = editingMediaElRef.current.closest('.scribble-wrap, .note-img-wrap');
      const capEl = wrap?.querySelector('.media-caption');
      if (capEl) {
        capEl.textContent = `Sketch · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      }
      if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
      if (selectedMediaElRef.current === editingMediaElRef.current) {
        setSelectedMediaRect(editingMediaElRef.current.getBoundingClientRect());
      }
      editingMediaElRef.current = null;
      setEditingScribbleSrc(null);
      showStatus(t.save);
      return;
    }
    const scribbleHtml = `<div class="scribble-wrap" data-media-type="scribble" style="margin:14px 0;text-align:center;"><img src="${imageDataUrl}" alt="Handwritten sketch" style="max-width:100%;max-height:380px;border-radius:8px;border:1px solid var(--line);display:inline-block;" /><div class="media-caption" style="font-size:11px;color:var(--mute);margin-top:4px;font-style:italic;">Sketch &middot; ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div></div><p><br/></p>`;
    insertHtmlAtCursorOrEnd(scribbleHtml);
  };

  const getMediaInfo = (img: HTMLImageElement) => {
    const wrap = img.closest('.scribble-wrap, .note-img-wrap') as HTMLElement | null;
    const isScribble =
      !!img.closest('.scribble-wrap') ||
      wrap?.getAttribute('data-media-type') === 'scribble' ||
      (img.alt || '').toLowerCase().includes('sketch');
    const parsedPct = parseInt(img.style.width || '', 10);
    const widthPct = Number.isFinite(parsedPct) && parsedPct > 0 ? parsedPct : 100;
    const capEl = wrap?.querySelector('.media-caption') || wrap?.querySelector('div:last-child');
    const caption =
      capEl && capEl !== (img as unknown) && !capEl.querySelector('img')
        ? (capEl.textContent || '').trim()
        : img.alt || '';
    return { isScribble, widthPct, caption };
  };

  const selectMediaElement = (img: HTMLImageElement) => {
    selectedMediaElRef.current = img;
    setSelectedMediaRect(img.getBoundingClientRect());
    const info = getMediaInfo(img);
    setSelectedMediaMeta({ isScribble: info.isScribble, widthPct: info.widthPct });
    setSelectionRange(null);
  };

  const openMediaEditor = (img: HTMLImageElement, initialMode: 'crop' | 'draw') => {
    const info = getMediaInfo(img);
    editingMediaElRef.current = img;
    setMediaEditorTarget({
      src: img.src,
      caption: info.caption,
      widthPct: info.widthPct,
      isScribble: info.isScribble,
      initialMode
    });
  };

  const openScribbleEditor = (img: HTMLImageElement) => {
    editingMediaElRef.current = img;
    setEditingScribbleSrc(img.src);
    setIsScribbleOpen(true);
  };

  const handleResizeMedia = (img: HTMLImageElement, pct: number) => {
    img.style.width = pct >= 100 ? '100%' : `${pct}%`;
    img.style.height = 'auto';
    img.style.maxHeight = pct >= 100 ? '480px' : 'none';
    if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
    setSelectedMediaRect(img.getBoundingClientRect());
    setSelectedMediaMeta((prev) => (prev ? { ...prev, widthPct: pct } : prev));
  };

  const requestDeleteMediaElement = (img: HTMLImageElement) => {
    const info = getMediaInfo(img);
    setNoteConfirmDialog({
      title: info.isScribble ? 'Delete Sketch' : 'Delete Media',
      message: `Remove this ${info.isScribble ? 'sketch' : 'image'} from your note?`,
      confirmLabel: t.confirmDelete,
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        const container = img.closest('.note-img-wrap, .scribble-wrap, figure');
        if (container && bodyRef.current?.contains(container)) {
          container.remove();
        } else {
          img.remove();
        }
        selectedMediaElRef.current = null;
        editingMediaElRef.current = null;
        setSelectedMediaRect(null);
        setSelectedMediaMeta(null);
        setMediaEditorTarget(null);
        if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
        showStatus(t.delete);
      }
    });
  };

  const handleSaveEditedMedia = (result: { src: string; caption: string; widthPct: number }) => {
    const img = editingMediaElRef.current;
    if (img && document.contains(img)) {
      img.src = result.src;
      img.alt = result.caption || img.alt || 'Media';
      img.style.width = result.widthPct >= 100 ? '100%' : `${result.widthPct}%`;
      img.style.height = 'auto';
      img.style.maxHeight = result.widthPct >= 100 ? '480px' : 'none';

      const wrap = img.closest('.note-img-wrap, .scribble-wrap');
      if (wrap) {
        let capEl = wrap.querySelector('.media-caption') as HTMLElement | null;
        if (!capEl) {
          const lastDiv = wrap.querySelector('div:last-child') as HTMLElement | null;
          if (lastDiv && !lastDiv.querySelector('img')) capEl = lastDiv;
        }
        if (result.caption) {
          if (!capEl) {
            capEl = document.createElement('div');
            capEl.className = 'media-caption';
            capEl.style.fontSize = '11px';
            capEl.style.color = 'var(--mute)';
            capEl.style.marginTop = '4px';
            capEl.style.fontStyle = 'italic';
            wrap.appendChild(capEl);
          }
          capEl.textContent = result.caption;
        } else if (capEl) {
          capEl.remove();
        }
      }

      if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
      if (selectedMediaElRef.current === img) {
        setSelectedMediaRect(img.getBoundingClientRect());
        setSelectedMediaMeta((prev) =>
          prev ? { ...prev, widthPct: result.widthPct } : prev
        );
      }
      showStatus(t.save);
    }
    editingMediaElRef.current = null;
    setMediaEditorTarget(null);
  };

  const openLinkEditor = (explicitAnchor?: HTMLAnchorElement | null) => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && bodyRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
    const existingAnchor = explicitAnchor || findAnchorAtSelection();
    if (existingAnchor && bodyRef.current?.contains(existingAnchor)) {
      editingAnchorRef.current = existingAnchor;
      const hrefVal = existingAnchor.getAttribute('href') || existingAnchor.href || '';
      setLinkUrl(hrefVal);
      setHasExistingLink(true);
    } else {
      editingAnchorRef.current = null;
      setLinkUrl('');
      setHasExistingLink(false);
    }
    setShowLinkInput(true);
  };

  const unwrapAnchor = (anchor: HTMLAnchorElement) => {
    const parent = anchor.parentNode;
    if (!parent) return;
    while (anchor.firstChild) {
      parent.insertBefore(anchor.firstChild, anchor);
    }
    parent.removeChild(anchor);
  };

  const handleUnlink = () => {
    const anchor = editingAnchorRef.current;
    if (anchor && bodyRef.current?.contains(anchor)) {
      unwrapAnchor(anchor);
      if (bodyRef.current) {
        commitBodyChange(bodyRef.current.innerHTML);
        syncEditorFormatState();
      }
    } else {
      restoreSavedSelection();
      document.execCommand('unlink');
      if (bodyRef.current) {
        commitBodyChange(bodyRef.current.innerHTML);
        syncEditorFormatState();
      }
    }
    editingAnchorRef.current = null;
    setLinkUrl('');
    setHasExistingLink(false);
    setShowLinkInput(false);
  };

  const handleApplyLinkConfirm = () => {
    const clean = linkUrl.trim();
    if (!clean) {
      if (editingAnchorRef.current) {
        handleUnlink();
        return;
      }
      setShowLinkInput(false);
      return;
    }

    const finalUrl = /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(clean) ? clean : `https://${clean}`;
    const existing = editingAnchorRef.current;

    if (existing && bodyRef.current?.contains(existing)) {
      existing.setAttribute('href', finalUrl);
      existing.setAttribute('target', '_blank');
      existing.setAttribute('rel', 'noopener noreferrer');
      if (bodyRef.current) {
        commitBodyChange(bodyRef.current.innerHTML);
        syncEditorFormatState();
      }
    } else {
      restoreSavedSelection();
      document.execCommand('createLink', false, finalUrl);
      const newlyLinked = findAnchorAtSelection();
      if (newlyLinked) {
        newlyLinked.setAttribute('target', '_blank');
        newlyLinked.setAttribute('rel', 'noopener noreferrer');
      }
      if (bodyRef.current) {
        commitBodyChange(bodyRef.current.innerHTML);
        syncEditorFormatState();
      }
    }

    editingAnchorRef.current = null;
    setLinkUrl('');
    setHasExistingLink(false);
    setShowLinkInput(false);
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim().replace(/^#/, '');
    if (trimmed && !note.tags.includes(trimmed)) {
      edit({ tags: [...note.tags, trimmed] });
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    edit({ tags: note.tags.filter((tg) => tg !== tagToRemove) });
  };

  const handleRemoveEvidence = (scrapId: number) => {
    if (!note.ev) return;
    setNoteConfirmDialog({
      title: t.delete,
      message: 'Remove this attached reference quote from the note?',
      confirmLabel: t.confirmDelete,
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        edit({ ev: (note.ev || []).filter((item) => item.id !== scrapId) });
      }
    });
  };

  const handleInsertScrapIntoNote = (item: ScrapItem) => {
    const sourceLabel = item.sourceTitle || t.research;
    const quoteHtml = `<blockquote>&ldquo;${escapeHtmlText(item.text)}&rdquo;<br/><small style="color:var(--mute);">&mdash; ${escapeHtmlText(sourceLabel)}</small></blockquote><p><br/></p>`;
    insertHtmlAtCursorOrEnd(quoteHtml);
    onMarkScrapReviewed?.(item.id);
    showStatus(t.insertIntoNote);
  };

  const handleBodyClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;

    if (target && target.tagName === 'IMG' && bodyRef.current?.contains(target)) {
      e.preventDefault();
      selectMediaElement(target as HTMLImageElement);
      return;
    }

    if (selectedMediaElRef.current) {
      selectedMediaElRef.current = null;
      setSelectedMediaRect(null);
      setSelectedMediaMeta(null);
    }

    if (target && target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'checkbox') {
      const isChecked = (target as HTMLInputElement).checked;
      if (isChecked) target.setAttribute('checked', 'checked');
      else target.removeAttribute('checked');
      if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
      return;
    }

    const anchorEl = target.closest('a') as HTMLAnchorElement | null;
    if (anchorEl && bodyRef.current?.contains(anchorEl)) {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        openLinkEditor(anchorEl);
      }
    }

    const tableEl = target.closest('table');
    if (tableEl && bodyRef.current?.contains(tableEl)) {
      setActiveTable(tableEl);
      const cell = target.closest('td, th') as HTMLTableCellElement | null;
      setActiveCell(cell);
    } else {
      setActiveTable(null);
      setActiveCell(null);
    }
    syncEditorFormatState();
  };

  const handleBodyDoubleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target && target.tagName === 'IMG' && bodyRef.current?.contains(target)) {
      e.preventDefault();
      const img = target as HTMLImageElement;
      const info = getMediaInfo(img);
      if (info.isScribble) {
        openScribbleEditor(img);
      } else {
        openMediaEditor(img, 'crop');
      }
    }
  };

  const handleBodyDrop = (e: React.DragEvent<HTMLDivElement>) => {
    const files = Array.from(e.dataTransfer?.files || []);
    const imgFile = files.find((f) => f.type.startsWith('image/'));
    if (imgFile) {
      e.preventDefault();
      embedImageFile(imgFile);
    }
  };

  const handleBodyPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type.startsWith('image/'));
    if (imgItem) {
      const file = imgItem.getAsFile();
      if (file) {
        e.preventDefault();
        embedImageFile(file);
      }
    }
  };

  return (
    <div
      className="page"
      key={note.id}
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100%',
        position: 'relative',
        paddingBottom: isMobile ? (activeDrawer !== 'none' ? 270 : 84) : 32
      }}
    >
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleImageUpload}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={handleImageUpload}
      />

      {/* TOP NOTE HEADER BAR: Single responsive line */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: isMobile ? 6 : 12,
          paddingBottom: 12,
          borderBottom: '1px solid var(--line)',
          marginBottom: 14,
          flexWrap: 'nowrap',
          minWidth: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 4 : 10, flex: 1, minWidth: 0 }}>
          {onBack && (
            <button
              type="button"
              className="btn ghost"
              onClick={onBack}
              title={t.back}
              aria-label={t.back}
              style={{ padding: '5px', flexShrink: 0 }}
            >
              <Icon name="chevron-left" size={18} />
            </button>
          )}

          <div
            ref={titleRef}
            className="title"
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-label={t.noteTitlePlaceholder}
            data-placeholder={t.noteTitlePlaceholder}
            onBlur={(e) => {
              const newTitle = e.currentTarget.innerText.trim();
              edit({ title: newTitle || t.untitledNote });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                bodyRef.current?.focus();
              }
            }}
            style={{
              fontFamily: 'var(--ui)',
              fontSize: isMobile ? 19 : 25,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              outline: 'none',
              margin: 0,
              lineHeight: 1.25,
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: isMobile ? 'nowrap' : 'normal',
              wordBreak: 'break-word'
            }}
          >
            {note.title}
          </div>

          {note.archived && !isMobile && (
            <span className="chip" style={{ flexShrink: 0 }}>
              <Icon name="archive" size={11} /> {t.archive}
            </span>
          )}

          {statusMessage && !isMobile && (
            <span
              className="chip on"
              style={{
                fontSize: 11,
                maxWidth: 180,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              {statusMessage}
            </span>
          )}
        </div>

        {/* Right Controls: Tags Popover, Undo, Redo, Export Menu, Done */}
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 2 : 4, flexShrink: 0 }}>

          {/* Hidden Tags Popover Trigger */}
          <div style={{ position: 'relative' }} ref={tagsMenuRef}>
            <button
              type="button"
              className={`btn ghost ${note.tags.length > 0 ? 'on' : ''}`}
              onClick={() => {
                if (!showTagsPopover && tagsMenuRef.current) {
                  const rect = tagsMenuRef.current.getBoundingClientRect();
                  const vw = window.innerWidth;
                  const width = Math.min(268, vw - 24);
                  const left = Math.max(12, Math.min(rect.right - width, vw - width - 12));
                  const top = Math.min(rect.bottom + 8, Math.max(12, window.innerHeight - 230));
                  setTagsPopoverPos({ top, left, width });
                }
                setShowTagsPopover(!showTagsPopover);
              }}
              title={t.manageTags}
              aria-label={t.manageTags}
              style={{
                padding: isMobile ? '6px' : '6px 8px',
                color: note.tags.length > 0 ? 'var(--accent)' : 'var(--mute)'
              }}
            >
              <Icon name="tags" size={16} />
              {note.tags.length > 0 && (
                <span style={{ fontSize: 11, fontWeight: 600 }}>{note.tags.length}</span>
              )}
            </button>

            {showTagsPopover && (
              <div
                style={{
                  position: 'fixed',
                  top: tagsPopoverPos.top,
                  left: tagsPopoverPos.left,
                  width: tagsPopoverPos.width,
                  maxWidth: 'calc(100vw - 24px)',
                  background: 'var(--surface)',
                  border: '1px solid var(--line-strong)',
                  borderRadius: 10,
                  zIndex: 85,
                  padding: 12,
                  boxSizing: 'border-box',
                  animation: 'fadeIn 0.15s ease'
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--mute)', marginBottom: 8 }}>
                  {t.manageTags}
                </div>

                {note.tags.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--mute)', marginBottom: 10 }}>
                    {t.noTagsYet}
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 10,
                      maxHeight: 140,
                      overflowY: 'auto'
                    }}
                  >
                    {note.tags.map((tg) => (
                      <span
                        className="chip"
                        key={tg}
                        style={{ maxWidth: '100%' }}
                      >
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          #{tg}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tg)}
                          style={{ marginLeft: 2, display: 'inline-flex', color: 'var(--mute)', flexShrink: 0 }}
                          aria-label={`Remove tag ${tg}`}
                        >
                          <Icon name="x" size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                      if (e.key === 'Escape') setShowTagsPopover(false);
                    }}
                    placeholder={`#${t.tag}…`}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 12,
                      padding: '5px 9px',
                      borderRadius: 7,
                      border: '1px solid var(--line-strong)',
                      background: 'var(--bg)',
                      color: 'var(--ink)',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    className="btn pri"
                    onClick={handleAddTag}
                    style={{ fontSize: 12, padding: '5px 10px', flexShrink: 0 }}
                  >
                    {t.addTag}
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn ghost"
            onClick={handleUndo}
            onMouseDown={(e) => e.preventDefault()}
            disabled={historyIndex <= 0}
            title={t.undo}
            aria-label={t.undo}
            style={{ padding: '6px 8px', opacity: historyIndex > 0 ? 1 : 0.35 }}
          >
            <Icon name="undo" size={17} />
          </button>

          <button
            type="button"
            className="btn ghost"
            onClick={handleRedo}
            onMouseDown={(e) => e.preventDefault()}
            disabled={historyIndex >= history.length - 1}
            title={t.redo}
            aria-label={t.redo}
            style={{ padding: '6px 8px', opacity: historyIndex < history.length - 1 ? 1 : 0.35 }}
          >
            <Icon name="redo" size={17} />
          </button>

          <div style={{ position: 'relative' }} ref={moreMenuRef}>
            <button
              type="button"
              className="btn ghost"
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              title={t.exportNotes}
              aria-label={t.exportNotes}
              style={{ padding: '6px 8px' }}
            >
              <Icon name="more-vertical" size={18} />
            </button>

            {showMoreMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: 6,
                  background: 'var(--surface)',
                  border: '1px solid var(--line-strong)',
                  borderRadius: 10,
                  zIndex: 50,
                  minWidth: 224,
                  padding: '6px 0',
                  display: 'flex',
                  flexDirection: 'column',
                  animation: 'fadeIn 0.15s ease'
                }}
              >
                <div
                  style={{
                    padding: '6px 14px',
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--mute)',
                    letterSpacing: '0.04em'
                  }}
                >
                  {t.exportDocument}
                </div>

                {[
                  { label: 'DOCX (.docx)', action: () => exportNoteAsDocx(note), icon: 'download', color: 'var(--accent)' },
                  { label: 'DOC (.doc)', action: () => exportNoteAsDoc(note), icon: 'download', color: 'var(--mute)' },
                  { label: 'PDF (.pdf)', action: () => exportNoteAsPdf(note), icon: 'download', color: 'var(--accent)' },
                  { label: 'Markdown (.md)', action: () => exportNoteAsMarkdown(note), icon: 'file-text', color: 'var(--mute)' },
                  { label: 'HTML (.html)', action: () => exportNoteAsHtml(note), icon: 'globe', color: 'var(--mute)' },
                  { label: 'Text (.txt)', action: () => exportNoteAsTxt(note), icon: 'file-text', color: 'var(--mute)' }
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      opt.action();
                      setShowMoreMenu(false);
                    }}
                    style={{
                      padding: '8px 14px',
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      textAlign: 'left',
                      color: 'var(--ink)'
                    }}
                    className="hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Icon name={opt.icon} size={15} style={{ color: opt.color }} />
                    <span>{opt.label}</span>
                  </button>
                ))}

                <div style={{ height: 1, background: 'var(--line)', margin: '4px 0' }} />

                {onDuplicateNote && (
                  <button
                    type="button"
                    onClick={() => {
                      onDuplicateNote(note);
                      setShowMoreMenu(false);
                    }}
                    style={{
                      padding: '8px 14px',
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      textAlign: 'left',
                      color: 'var(--ink)'
                    }}
                    className="hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Icon name="copy" size={14} />
                    <span>{t.duplicateNote}</span>
                  </button>
                )}

                {onArchiveNote && (
                  <button
                    type="button"
                    onClick={() => {
                      onArchiveNote(note.id);
                      setShowMoreMenu(false);
                    }}
                    style={{
                      padding: '8px 14px',
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      textAlign: 'left',
                      color: 'var(--ink)'
                    }}
                    className="hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Icon name="archive" size={14} />
                    <span>{note.archived ? t.restoreNote : t.archiveNote}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onDeleteNote(note.id);
                  }}
                  style={{
                    padding: '8px 14px',
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textAlign: 'left',
                    color: '#dc2626'
                  }}
                  className="hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Icon name="trash" size={14} />
                  <span>{t.deleteNote}</span>
                </button>
              </div>
            )}
          </div>

          {/* Unified Terracotta Save Button */}
          <button
            type="button"
            onClick={() => {
              if (bodyRef.current) commitBodyChange(bodyRef.current.innerHTML);
              if (titleRef.current) {
                edit({ title: titleRef.current.innerText.trim() || t.untitledNote });
              }
              setActiveDrawer('none');
              showStatus(t.save);
              if (onBack) onBack();
            }}
            onMouseDown={(e) => e.preventDefault()}
            title={t.done}
            aria-label={t.save}
            style={{
              width: 34,
              height: 34,
              borderRadius: 99,
              background: 'var(--btn-pri-bg)',
              color: 'var(--btn-pri-ink)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <Icon name="check" size={18} />
          </button>
        </div>
      </div>

      {/* Title & Tags are now cleanly housed in the top header & tags popover */}

      {/* DESKTOP & TABLET STICKY TOP WYSIWYG TOOLBAR (>= 768px) */}
      {!isMobile && (
        <div
          ref={desktopToolbarRef}
          className="wysiwyg-toolbar"
          onMouseDown={(e) => {
            if ((e.target as HTMLElement).tagName !== 'SELECT' && (e.target as HTMLElement).tagName !== 'INPUT') {
              e.preventDefault();
            }
          }}
        >
          {/* Paragraph & Heading Controls (Kinetic icons) */}
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormat === 'body' ? 'active' : ''}`}
            onClick={() => applyHeading('body')}
            title={t.normalText}
            aria-label={t.normalText}
          >
            <Icon name="paragraph" size={15} />
          </button>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className={`wysiwyg-btn ${activeFormat !== 'body' || desktopColorPopover === 'heading' ? 'active' : ''}`}
              onClick={() =>
                setDesktopColorPopover(desktopColorPopover === 'heading' ? 'none' : 'heading')
              }
              title="Headings"
              aria-label="Headings"
              style={{ gap: 2, padding: '0 6px' }}
            >
              <Icon
                name={activeFormat === 'body' ? 'heading' : (activeFormat.toLowerCase() as 'h1' | 'h2' | 'h3' | 'h4')}
                size={15}
              />
              <Icon name="chevron-down" size={11} />
            </button>

            {desktopColorPopover === 'heading' && (
              <div
                style={{
                  position: 'absolute',
                  top: '110%',
                  left: 0,
                  background: 'var(--surface)',
                  border: '1px solid var(--line-strong)',
                  borderRadius: 10,
                  padding: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  minWidth: 164,
                  zIndex: 55
                }}
              >
                {[
                  { id: 'body' as const, icon: 'paragraph', label: t.normalText, size: 13 },
                  { id: 'H1' as const, icon: 'h1', label: 'Heading 1', size: 16 },
                  { id: 'H2' as const, icon: 'h2', label: 'Heading 2', size: 15 },
                  { id: 'H3' as const, icon: 'h3', label: 'Heading 3', size: 14 },
                  { id: 'H4' as const, icon: 'h4', label: 'Heading 4', size: 13 }
                ].map((opt) => {
                  const isActive = activeFormat === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => applyHeading(opt.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 9px',
                        borderRadius: 7,
                        background: isActive ? 'var(--accent-soft)' : 'transparent',
                        color: isActive ? 'var(--accent)' : 'var(--ink)',
                        fontSize: opt.size,
                        fontWeight: opt.id === 'body' ? 500 : 600,
                        textAlign: 'left'
                      }}
                      className="hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Icon name={opt.icon} size={15} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="wysiwyg-sep" />

          {/* Text Formatting */}
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormats.bold ? 'active' : ''}`}
            onClick={() => applyCommand('bold')}
            title={t.bold}
            aria-label={t.bold}
          >
            <Icon name="bold" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormats.italic ? 'active' : ''}`}
            onClick={() => applyCommand('italic')}
            title={t.italic}
            aria-label={t.italic}
          >
            <Icon name="italic" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormats.underline ? 'active' : ''}`}
            onClick={() => applyCommand('underline')}
            title={t.underline}
            aria-label={t.underline}
          >
            <Icon name="underline" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormats.strikeThrough ? 'active' : ''}`}
            onClick={() => applyCommand('strikeThrough')}
            title={t.strikethrough}
            aria-label={t.strikethrough}
          >
            <Icon name="strikethrough" size={15} />
          </button>

          <div className="wysiwyg-sep" />

          {/* Text Color & Highlight Popovers */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className={`wysiwyg-btn ${desktopColorPopover === 'ink' ? 'active' : ''}`}
              onClick={() =>
                setDesktopColorPopover(desktopColorPopover === 'ink' ? 'none' : 'ink')
              }
              title={t.textColor}
              aria-label={t.textColor}
            >
              <Icon name="palette" size={15} />
            </button>
            {desktopColorPopover === 'ink' && (
              <div
                style={{
                  position: 'absolute',
                  top: '110%',
                  left: 0,
                  background: 'var(--surface)',
                  border: '1px solid var(--line-strong)',
                  borderRadius: 10,
                  padding: '8px',
                  display: 'flex',
                  gap: 6,
                  zIndex: 50
                }}
              >
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => applyTextColor(c.hex)}
                    title={c.name}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 99,
                      background: c.hex,
                      border: '1px solid rgba(0,0,0,0.2)'
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className={`wysiwyg-btn ${desktopColorPopover === 'hl' ? 'active' : ''}`}
              onClick={() =>
                setDesktopColorPopover(desktopColorPopover === 'hl' ? 'none' : 'hl')
              }
              title={t.highlightColor}
              aria-label={t.highlightColor}
            >
              <Icon name="highlighter" size={15} />
            </button>
            {desktopColorPopover === 'hl' && (
              <div
                style={{
                  position: 'absolute',
                  top: '110%',
                  left: 0,
                  background: 'var(--surface)',
                  border: '1px solid var(--line-strong)',
                  borderRadius: 10,
                  padding: '8px',
                  display: 'flex',
                  gap: 6,
                  zIndex: 50
                }}
              >
                {HIGHLIGHT_COLORS.map((h) => (
                  <button
                    key={h.hex}
                    type="button"
                    onClick={() => applyHighlightColor(h.hex)}
                    title={h.name}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      background: h.hex === 'transparent' ? 'var(--sunk)' : h.hex,
                      border: '1px solid rgba(0,0,0,0.2)',
                      fontSize: 10
                    }}
                  >
                    {h.hex === 'transparent' ? '✕' : ''}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="wysiwyg-sep" />

          {/* Text Alignment */}
          <button
            type="button"
            className={`wysiwyg-btn ${activeAlign === 'left' ? 'active' : ''}`}
            onClick={() => applyAlignment('left')}
            title="Align Left"
            aria-label="Align Left"
          >
            <Icon name="align-left" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${activeAlign === 'center' ? 'active' : ''}`}
            onClick={() => applyAlignment('center')}
            title="Align Center"
            aria-label="Align Center"
          >
            <Icon name="align-center" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${activeAlign === 'right' ? 'active' : ''}`}
            onClick={() => applyAlignment('right')}
            title="Align Right"
            aria-label="Align Right"
          >
            <Icon name="align-right" size={15} />
          </button>

          <div className="wysiwyg-sep" />

          {/* Indentation */}
          <button
            type="button"
            className="wysiwyg-btn"
            onClick={() => applyIndent('out')}
            title="Decrease Indent (Shift+Tab)"
            aria-label="Decrease Indent"
          >
            <Icon name="outdent" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormats.indented ? 'active' : ''}`}
            onClick={() => applyIndent('in')}
            title="Increase Indent (Tab)"
            aria-label="Increase Indent"
          >
            <Icon name="indent" size={15} />
          </button>

          <div className="wysiwyg-sep" />

          {/* Lists, Checklist, Quote, Link */}
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormats.ul ? 'active' : ''}`}
            onClick={() => applyCommand('insertUnorderedList')}
            title="Bullet List"
            aria-label="Bullet List"
          >
            <Icon name="list" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormats.ol ? 'active' : ''}`}
            onClick={() => applyCommand('insertOrderedList')}
            title="Numbered List"
            aria-label="Numbered List"
          >
            <Icon name="list-ordered" size={15} />
          </button>
          <button
            type="button"
            className="wysiwyg-btn"
            onClick={insertChecklist}
            title={t.checklist}
            aria-label={t.checklist}
          >
            <Icon name="check-square" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${activeFormats.quote ? 'active' : ''}`}
            onClick={() => applyCommand('formatBlock', activeFormats.quote ? '<p>' : '<blockquote>')}
            title={t.quote}
            aria-label={t.quote}
          >
            <Icon name="quote" size={15} />
          </button>
          <button
            type="button"
            className={`wysiwyg-btn ${showLinkInput || activeFormats.link ? 'active' : ''}`}
            onClick={() => {
              if (showLinkInput) {
                setShowLinkInput(false);
                editingAnchorRef.current = null;
              } else {
                openLinkEditor();
              }
            }}
            title={t.link}
            aria-label={t.link}
          >
            <Icon name="link" size={15} />
          </button>

          <div className="wysiwyg-sep" />

          {/* Rich Media & Structured Blocks: Image Upload, Scribble, Table */}
          <button
            type="button"
            className="wysiwyg-btn"
            onClick={() => fileInputRef.current?.click()}
            title={t.selectPhoto}
            aria-label={t.selectPhoto}
          >
            <Icon name="image" size={15} />
          </button>

          <button
            type="button"
            className="wysiwyg-btn"
            onClick={() => setIsScribbleOpen(true)}
            title={t.scribbleTitle}
            aria-label={t.scribbleTitle}
          >
            <Icon name="scribble" size={16} />
          </button>

          <button
            type="button"
            className={`wysiwyg-btn ${activeTable ? 'active' : ''}`}
            onClick={() => {
              if (activeTable) handleAddRow(false);
              else insertTable();
            }}
            title={t.table}
            aria-label={t.table}
          >
            <Icon name="table" size={15} />
          </button>
        </div>
      )}

      {/* Inline Link Input Popover Bar (shows attached link when editing linked text) */}
      {showLinkInput && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 12px',
            marginBottom: 12,
            borderRadius: 10,
            background: 'var(--surface)',
            border: '1px solid var(--accent)'
          }}
        >
          <Icon name="link" size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleApplyLinkConfirm();
              if (e.key === 'Escape') {
                setShowLinkInput(false);
                editingAnchorRef.current = null;
              }
            }}
            placeholder="https://example.com"
            autoFocus
            style={{
              flex: 1,
              minWidth: 0,
              border: 'none',
              background: 'transparent',
              color: 'var(--ink)',
              fontSize: 13,
              outline: 'none'
            }}
          />
          {hasExistingLink && linkUrl.trim() && (
            <a
              href={/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(linkUrl.trim()) ? linkUrl.trim() : `https://${linkUrl.trim()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn ghost"
              title="Open link"
              aria-label="Open link"
              style={{ padding: '4px 6px', flexShrink: 0 }}
            >
              <Icon name="external-link" size={14} />
            </a>
          )}
          {hasExistingLink && (
            <button
              type="button"
              className="btn ghost danger"
              onClick={handleUnlink}
              title="Remove link"
              aria-label="Remove link"
              style={{ padding: '4px 7px', flexShrink: 0 }}
            >
              <Icon name="unlink" size={14} />
            </button>
          )}
          <button
            type="button"
            className="btn pri"
            onClick={handleApplyLinkConfirm}
            style={{ padding: '5px 11px', fontSize: 12, flexShrink: 0 }}
          >
            {hasExistingLink ? t.save : t.addTag}
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setShowLinkInput(false);
              editingAnchorRef.current = null;
            }}
            style={{ padding: '4px 6px', flexShrink: 0 }}
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      )}

      {/* Compact Single-Row Table Editing Menu (Shown when cursor is inside a table) */}
      {activeTable && (
        <div
          style={{
            background: 'var(--sunk)',
            border: '1px solid var(--line-strong)',
            borderRadius: 10,
            padding: '4px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            flexWrap: 'nowrap',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            whiteSpace: 'nowrap',
            marginBottom: 12,
            animation: 'fadeIn 0.15s ease'
          }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              color: 'var(--accent)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              paddingRight: 4,
              flexShrink: 0
            }}
          >
            <Icon name="table" size={14} />
            <span>{t.table}</span>
          </span>

          <div className="wysiwyg-sep" />

          <button
            type="button"
            className="wysiwyg-btn"
            onClick={() => handleAddRow(true)}
            onMouseDown={(e) => e.preventDefault()}
            title={t.rowAbove}
            style={{ fontSize: 12, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 3, width: 'auto' }}
          >
            <span>+Row</span>
            <Icon name="chevron-up" size={12} />
          </button>
          <button
            type="button"
            className="wysiwyg-btn"
            onClick={() => handleAddRow(false)}
            onMouseDown={(e) => e.preventDefault()}
            title={t.rowBelow}
            style={{ fontSize: 12, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 3, width: 'auto' }}
          >
            <span>+Row</span>
            <Icon name="chevron-down" size={12} />
          </button>
          <button
            type="button"
            className="wysiwyg-btn"
            onClick={handleDeleteRow}
            onMouseDown={(e) => e.preventDefault()}
            title={t.deleteRow}
            style={{ fontSize: 12, padding: '0 8px', color: 'var(--mute)', width: 'auto' }}
          >
            −Row
          </button>

          <div className="wysiwyg-sep" />

          <button
            type="button"
            className="wysiwyg-btn"
            onClick={() => handleAddColumn(true)}
            onMouseDown={(e) => e.preventDefault()}
            title={t.colLeft}
            style={{ fontSize: 12, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 3, width: 'auto' }}
          >
            <span>+Col</span>
            <Icon name="chevron-left" size={12} />
          </button>
          <button
            type="button"
            className="wysiwyg-btn"
            onClick={() => handleAddColumn(false)}
            onMouseDown={(e) => e.preventDefault()}
            title={t.colRight}
            style={{ fontSize: 12, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 3, width: 'auto' }}
          >
            <span>+Col</span>
            <Icon name="chevron-right" size={12} />
          </button>
          <button
            type="button"
            className="wysiwyg-btn"
            onClick={handleDeleteColumn}
            onMouseDown={(e) => e.preventDefault()}
            title={t.deleteCol}
            style={{ fontSize: 12, padding: '0 8px', color: 'var(--mute)', width: 'auto' }}
          >
            −Col
          </button>

          <div className="wysiwyg-sep" style={{ marginLeft: 'auto' }} />

          <button
            type="button"
            className="wysiwyg-btn"
            onClick={handleDeleteTable}
            onMouseDown={(e) => e.preventDefault()}
            title={t.deleteTable}
            aria-label={t.deleteTable}
            style={{ color: '#dc2626', padding: '0 7px' }}
          >
            <Icon name="trash" size={14} />
          </button>
        </div>
      )}

      {/* NOTE BODY: Rich Editable WYSIWYG Canvas */}
      <div
        ref={bodyRef}
        className="body"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label={t.noteBodyPlaceholder}
        data-placeholder={t.noteBodyPlaceholder}
        onContextMenu={(e) => e.preventDefault()}
        onSelect={handleBodySelect}
        onKeyUp={handleBodySelect}
        onMouseUp={handleBodySelect}
        onTouchEnd={handleBodySelect}
        onInput={handleBodyInput}
        onKeyDown={handleBodyKeyDown}
        onClick={handleBodyClick}
        onDoubleClick={handleBodyDoubleClick}
        onDrop={handleBodyDrop}
        onPaste={handleBodyPaste}
        onBlur={(e) => {
          commitBodyChange(e.currentTarget.innerHTML);
        }}
        style={{
          flex: 1,
          minHeight: 280,
          outline: 'none',
          fontSize: 15.5,
          lineHeight: 1.7,
          fontFamily: 'var(--ui)',
          color: 'var(--ink)'
        }}
      />

      {/* Note-Specific Scrapbook Highlights (can be inserted directly into this note) */}
      {noteScrap.length > 0 && (
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
          <button
            type="button"
            onClick={() => setIsNoteScrapOpen((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              marginBottom: isNoteScrapOpen ? 10 : 0,
              padding: '2px 0'
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11.5,
                fontWeight: 600,
                color: 'var(--mute)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              <Icon name="bookmark" size={13} style={{ color: 'var(--accent)' }} />
              <span>{t.scrapbook} ({noteScrap.length})</span>
            </span>
            <Icon
              name={isNoteScrapOpen ? 'chevron-down' : 'chevron-right'}
              size={14}
              style={{ color: 'var(--mute)' }}
            />
          </button>

          {isNoteScrapOpen &&
            noteScrap.map((item) => (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: '12px 14px',
                  marginBottom: 8,
                  background: 'var(--surface)'
                }}
              >
                <q style={{ fontSize: 14, lineHeight: 1.55 }}>{item.text}</q>
                <div className="m" style={{ marginTop: 8 }}>
                  <a
                    href={item.sourceUrl || 'https://en.wikipedia.org/wiki/Note-taking'}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.sourceTitle || t.research}
                  </a>
                  {item.rev && (
                    <span className="chip" style={{ fontSize: 11, padding: '1px 7px' }}>
                      <Icon name="check" size={10} />
                      <span>Added</span>
                    </span>
                  )}
                  <span style={{ flex: 1 }} />
                  {onDeleteScrapItem && (
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => onDeleteScrapItem(item.id)}
                      title={t.delete}
                      aria-label={t.delete}
                      style={{ padding: '4px 6px' }}
                    >
                      <Icon name="trash" size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn pri"
                    onClick={() => handleInsertScrapIntoNote(item)}
                    onMouseDown={(e) => e.preventDefault()}
                    style={{ padding: '5px 10px', fontSize: 12 }}
                  >
                    <Icon name="plus" size={13} />
                    <span>{t.insertIntoNote}</span>
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Attached Wikipedia / Reference Quotes */}
      {note.ev && note.ev.length > 0 && (
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--mute)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              marginBottom: 8
            }}
          >
            {t.attachedEvidence}
          </div>
          {note.ev.map((i: ScrapItem) => (
            <div className="quote group" key={i.id} style={{ position: 'relative' }}>
              &ldquo;{i.text}&rdquo;
              <small>
                {(i.sourceTitle || 'Wikipedia') + (i.sourceUrl ? ` · ${i.sourceUrl}` : '')}
              </small>
              <button
                type="button"
                className="del-btn"
                onClick={() => handleRemoveEvidence(i.id)}
                title={t.delete}
                aria-label={t.delete}
              >
                <Icon name="x" size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* CUSTOM FLOATING ICON-ONLY SELECTION TOOLBAR */}
      {selectionRange && (
        <CustomSelectionToolbar
          coord={selectionRange}
          language={language}
          onClose={() => setSelectionRange(null)}
          isEditable={true}
          onCut={handleCut}
          onCopy={handleCopy}
          onSelectAll={handleSelectAll}
          onTranslate={handleTranslate}
          onApplyBold={() => applyCommand('bold')}
          onApplyItalic={() => applyCommand('italic')}
          onApplyUnderline={() => applyCommand('underline')}
          onApplyQuote={() => applyCommand('formatBlock', '<blockquote>')}
          onApplyLink={() => openLinkEditor()}
          onApplyTextColor={applyTextColor}
          onApplyHighlight={applyHighlightColor}
          onToggleFont={handleToggleFont}
        />
      )}

      {/* MOBILE BOTTOM EDITOR DOCK (< 768px) */}
      {isMobile && (
        <div
          style={{
            position: 'fixed',
            bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
            left: 0,
            right: 0,
            padding: '0 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            zIndex: 25,
            pointerEvents: 'none'
          }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--line-strong)',
              borderRadius: 99,
              padding: '5px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              pointerEvents: 'auto'
            }}
          >
            {/* Aa Formatting Drawer Toggle */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveDrawer(activeDrawer === 'aa' ? 'none' : 'aa')}
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                background: activeDrawer === 'aa' ? 'var(--accent)' : 'transparent',
                color: activeDrawer === 'aa' ? 'var(--accent-ink)' : 'var(--ink)',
                fontFamily: 'var(--ui)',
                fontWeight: 600,
                fontSize: 14
              }}
              title={t.bold}
            >
              Aa
            </button>

            {/* Camera / Image Upload */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveDrawer(activeDrawer === 'camera' ? 'none' : 'camera')}
              style={{
                padding: '6px 8px',
                borderRadius: 8,
                background: activeDrawer === 'camera' ? 'var(--accent)' : 'transparent',
                color: activeDrawer === 'camera' ? 'var(--accent-ink)' : 'var(--ink)',
                display: 'flex',
                alignItems: 'center'
              }}
              title={t.selectPhoto}
            >
              <Icon name="camera" size={17} />
            </button>

            {/* Scribble Pad */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setIsScribbleOpen(true)}
              style={{
                padding: '6px 8px',
                borderRadius: 8,
                color: 'var(--ink)',
                display: 'flex',
                alignItems: 'center'
              }}
              title={t.scribbleTitle}
            >
              <Icon name="scribble" size={18} />
            </button>

            {/* Tasks */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={insertChecklist}
              style={{
                padding: '6px 8px',
                borderRadius: 8,
                color: 'var(--ink)',
                display: 'flex',
                alignItems: 'center'
              }}
              title={t.checklist}
            >
              <Icon name="check-square" size={17} />
            </button>

            {/* Table */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (activeTable) handleAddRow(false);
                else insertTable();
              }}
              style={{
                padding: '6px 8px',
                borderRadius: 8,
                background: activeTable ? 'var(--accent)' : 'transparent',
                color: activeTable ? 'var(--accent-ink)' : 'var(--ink)',
                display: 'flex',
                alignItems: 'center'
              }}
              title={t.table}
            >
              <Icon name="table" size={17} />
            </button>

            {/* Research Drawer Toggle (Bottom Dock on Mobile) */}
            {onOpenResearch && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={onOpenResearch}
                style={{
                  padding: '6px 8px',
                  borderRadius: 8,
                  background: 'var(--accent)',
                  color: 'var(--accent-ink)',
                  display: 'flex',
                  alignItems: 'center'
                }}
                title={t.researchBrowser}
                aria-label={t.researchBrowser}
              >
                <Icon name="browser-search" size={17} />
              </button>
            )}
          </div>

          {/* Mobile Drawer 1: Aa Formatting */}
          {activeDrawer === 'aa' && (
            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--line-strong)',
                borderRadius: 14,
                padding: '12px 14px',
                width: '100%',
                maxWidth: 480,
                pointerEvents: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                animation: 'fadeIn 0.15s ease'
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                {(
                  [
                    { id: 'H1', icon: 'h1', label: 'Heading 1' },
                    { id: 'H2', icon: 'h2', label: 'Heading 2' },
                    { id: 'H3', icon: 'h3', label: 'Heading 3' },
                    { id: 'H4', icon: 'h4', label: 'Heading 4' },
                    { id: 'body', icon: 'paragraph', label: t.normalText }
                  ] as const
                ).map((h) => {
                  const isActive = activeFormat === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => applyHeading(h.id)}
                      title={h.label}
                      aria-label={h.label}
                      style={{
                        padding: '8px 4px',
                        borderRadius: 8,
                        background: isActive ? 'var(--accent)' : 'var(--sunk)',
                        color: isActive ? 'var(--accent-ink)' : 'var(--ink)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Icon name={h.icon} size={16} />
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => applyCommand('bold')}
                  className={`btn ghost ${activeFormats.bold ? 'on' : ''}`}
                  style={{ justifyContent: 'center' }}
                  title={t.bold}
                >
                  <Icon name="bold" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyCommand('italic')}
                  className={`btn ghost ${activeFormats.italic ? 'on' : ''}`}
                  style={{ justifyContent: 'center' }}
                  title={t.italic}
                >
                  <Icon name="italic" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyCommand('underline')}
                  className={`btn ghost ${activeFormats.underline ? 'on' : ''}`}
                  style={{ justifyContent: 'center' }}
                  title={t.underline}
                >
                  <Icon name="underline" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyCommand('strikeThrough')}
                  className={`btn ghost ${activeFormats.strikeThrough ? 'on' : ''}`}
                  style={{ justifyContent: 'center' }}
                  title={t.strikethrough}
                >
                  <Icon name="strikethrough" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyCommand('formatBlock', activeFormats.quote ? '<p>' : '<blockquote>')}
                  className={`btn ghost ${activeFormats.quote ? 'on' : ''}`}
                  style={{ justifyContent: 'center' }}
                  title={t.quote}
                >
                  <Icon name="quote" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => openLinkEditor()}
                  className={`btn ghost ${activeFormats.link ? 'on' : ''}`}
                  style={{ justifyContent: 'center' }}
                  title={t.link}
                >
                  <Icon name="link" size={15} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5 }}>
                <button
                  type="button"
                  onClick={() => applyCommand('insertOrderedList')}
                  className={`btn ghost ${activeFormats.ol ? 'on' : ''}`}
                  style={{ justifyContent: 'center', padding: '6px 4px' }}
                  title="Numbered List"
                >
                  <Icon name="list-ordered" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyCommand('insertUnorderedList')}
                  className={`btn ghost ${activeFormats.ul ? 'on' : ''}`}
                  style={{ justifyContent: 'center', padding: '6px 4px' }}
                  title="Bullet List"
                >
                  <Icon name="list" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyAlignment('left')}
                  className={`btn ghost ${activeAlign === 'left' ? 'on' : ''}`}
                  style={{ justifyContent: 'center', padding: '6px 4px' }}
                  title="Align Left"
                >
                  <Icon name="align-left" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyAlignment('center')}
                  className={`btn ghost ${activeAlign === 'center' ? 'on' : ''}`}
                  style={{ justifyContent: 'center', padding: '6px 4px' }}
                  title="Align Center"
                >
                  <Icon name="align-center" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyAlignment('right')}
                  className={`btn ghost ${activeAlign === 'right' ? 'on' : ''}`}
                  style={{ justifyContent: 'center', padding: '6px 4px' }}
                  title="Align Right"
                >
                  <Icon name="align-right" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyIndent('out')}
                  className="btn ghost"
                  style={{ justifyContent: 'center', padding: '6px 4px' }}
                  title="Decrease Indent"
                >
                  <Icon name="outdent" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => applyIndent('in')}
                  className={`btn ghost ${activeFormats.indented ? 'on' : ''}`}
                  style={{ justifyContent: 'center', padding: '6px 4px' }}
                  title="Increase Indent"
                >
                  <Icon name="indent" size={15} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, paddingTop: 6, borderTop: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Icon name="type" size={13} style={{ color: 'var(--mute)' }} />
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => applyTextColor(c.hex)}
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 99,
                        background: c.hex,
                        border: '1px solid rgba(0,0,0,0.18)'
                      }}
                      title={c.name}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Icon name="highlighter" size={13} style={{ color: 'var(--mute)' }} />
                  {HIGHLIGHT_COLORS.map((h) => (
                    <button
                      key={h.hex}
                      type="button"
                      onClick={() => applyHighlightColor(h.hex)}
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 3,
                        background: h.hex === 'transparent' ? 'var(--sunk)' : h.hex,
                        border: '1px solid rgba(0,0,0,0.2)',
                        fontSize: 9
                      }}
                      title={h.name}
                    >
                      {h.hex === 'transparent' ? '✕' : ''}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Mobile Drawer 2: Camera & Image Upload */}
          {activeDrawer === 'camera' && (
            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--line-strong)',
                borderRadius: 14,
                padding: 14,
                width: '100%',
                maxWidth: 420,
                pointerEvents: 'auto',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 10
              }}
            >
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                  padding: '18px 12px',
                  borderRadius: 12,
                  background: 'var(--sunk)',
                  border: '1px solid var(--line)'
                }}
              >
                <Icon name="camera" size={26} />
                <span style={{ fontSize: 13, fontWeight: 600 }}>{t.takePhoto}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                  padding: '18px 12px',
                  borderRadius: 12,
                  background: 'var(--sunk)',
                  border: '1px solid var(--line)'
                }}
              >
                <Icon name="image" size={26} />
                <span style={{ fontSize: 13, fontWeight: 600 }}>{t.selectPhoto}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selected Media Selection Outline & Floating Edit / Crop / Resize / Delete Toolbar */}
      {selectedMediaRect && selectedMediaElRef.current && selectedMediaMeta && (
        <>
          <div
            style={{
              position: 'fixed',
              left: selectedMediaRect.left - 2,
              top: selectedMediaRect.top - 2,
              width: selectedMediaRect.width + 4,
              height: selectedMediaRect.height + 4,
              border: '2px solid var(--accent)',
              borderRadius: 10,
              pointerEvents: 'none',
              zIndex: 62
            }}
          />
          <div
            ref={mediaBarRef}
            onMouseDown={(e) => e.preventDefault()}
            style={{
              position: 'fixed',
              top:
                selectedMediaRect.top > 70
                  ? Math.max(8, selectedMediaRect.top - 48)
                  : Math.min(window.innerHeight - 60, selectedMediaRect.bottom + 8),
              left:
                window.innerWidth < 520
                  ? '50%'
                  : Math.min(
                      Math.max(180, selectedMediaRect.left + selectedMediaRect.width / 2),
                      Math.max(180, window.innerWidth - 180)
                    ),
              transform: 'translateX(-50%)',
              zIndex: 75,
              background: 'var(--elevated)',
              border: '1px solid var(--line-strong)',
              borderRadius: 10,
              padding: '4px 6px',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              maxWidth: 'calc(100vw - 24px)',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
              animation: 'fadeIn 0.14s ease'
            }}
          >
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                const img = selectedMediaElRef.current;
                if (!img) return;
                if (selectedMediaMeta.isScribble) openScribbleEditor(img);
                else openMediaEditor(img, 'draw');
              }}
              style={{ padding: '5px 8px', fontSize: 12 }}
              title={selectedMediaMeta.isScribble ? 'Edit sketch' : 'Markup / Edit'}
            >
              <Icon name={selectedMediaMeta.isScribble ? 'scribble' : 'pen'} size={13} />
              <span>Edit</span>
            </button>

            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                const img = selectedMediaElRef.current;
                if (img) openMediaEditor(img, 'crop');
              }}
              style={{ padding: '5px 8px', fontSize: 12 }}
              title="Crop & Rotate"
            >
              <Icon name="crop" size={13} />
              <span>Crop</span>
            </button>

            <div style={{ width: 1, height: 16, background: 'var(--line)' }} />

            {[
              { label: 'S', pct: 40 },
              { label: 'M', pct: 65 },
              { label: 'L', pct: 85 },
              { label: '100%', pct: 100 }
            ].map((sz) => (
              <button
                key={sz.pct}
                type="button"
                className={`chip chip-btn ${selectedMediaMeta.widthPct === sz.pct ? 'on' : ''}`}
                onClick={() => {
                  const img = selectedMediaElRef.current;
                  if (img) handleResizeMedia(img, sz.pct);
                }}
                style={{ fontSize: 11, padding: '2px 6px' }}
              >
                {sz.label}
              </button>
            ))}

            <div style={{ width: 1, height: 16, background: 'var(--line)' }} />

            <button
              type="button"
              className="btn ghost danger"
              onClick={() => {
                const img = selectedMediaElRef.current;
                if (img) requestDeleteMediaElement(img);
              }}
              title={t.delete}
              aria-label={t.delete}
              style={{ padding: '5px 7px' }}
            >
              <Icon name="trash" size={14} />
            </button>
          </div>
        </>
      )}

      {/* Scribble Drawing Canvas Modal (New or Editing Dropped Sketch) */}
      <ScribblePad
        isOpen={isScribbleOpen}
        language={language}
        initialImage={editingScribbleSrc}
        onClose={() => {
          setIsScribbleOpen(false);
          setEditingScribbleSrc(null);
          editingMediaElRef.current = null;
        }}
        onInsertScribble={handleInsertScribble}
      />

      {/* Image & Media Crop / Rotate / Markup / Resize / Caption Modal */}
      <MediaEditorModal
        isOpen={!!mediaEditorTarget}
        target={mediaEditorTarget}
        language={language}
        onClose={() => {
          setMediaEditorTarget(null);
          editingMediaElRef.current = null;
        }}
        onSave={handleSaveEditedMedia}
        onDelete={() => {
          const img = editingMediaElRef.current;
          if (img) requestDeleteMediaElement(img);
        }}
      />

      <ConfirmModal
        dialog={noteConfirmDialog}
        defaultCancelLabel={t.cancel}
        onClose={() => setNoteConfirmDialog(null)}
      />
    </div>
  );
}
