import { useState } from 'react';
import { AppLanguage, Note, ScrapItem } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

interface ScrapbookProps {
  scrap: ScrapItem[];
  notes: Note[];
  language: AppLanguage;
  toNote: (item: ScrapItem) => void;
  onAddToNote?: (noteId: number, item: ScrapItem) => void;
  onOpenNote?: (noteId: number) => void;
  onDeleteScrap?: (id: number) => void;
  onToggleReview?: (id: number) => void;
}

const GENERAL_HIGHLIGHTS_LABEL: Record<AppLanguage, string> = {
  en: 'General Highlights',
  es: 'Resaltados generales',
  fr: 'Extraits généraux',
  de: 'Allgemeine Ausschnitte',
  it: 'Ritagli generali',
  pt: 'Destaques gerais',
  hi: 'सामान्य हाइलाइट्स',
  ja: '一般ハイライト',
  ko: '일반 하이라이트',
  zh: '常规摘录',
  ar: 'مقتطفات عامة',
  ru: 'Общие выдержки'
};

const fmt = (t: number) =>
  new Date(t).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

export function Scrapbook({
  scrap,
  notes,
  language,
  toNote,
  onAddToNote,
  onOpenNote,
  onDeleteScrap,
  onToggleReview
}: ScrapbookProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [f, setF] = useState<'all' | 'highlight' | 'new'>('all');
  const [isGeneralOpen, setIsGeneralOpen] = useState(true);
  const [collapsedNoteIds, setCollapsedNoteIds] = useState<Record<number, boolean>>({});

  const toggleNoteGroup = (noteId: number) => {
    setCollapsedNoteIds((prev) => ({
      ...prev,
      [noteId]: !prev[noteId]
    }));
  };

  const list = scrap.filter((i) => {
    if (f === 'all') return true;
    if (f === 'new') return !i.rev;
    return i.type === 'highlight' || i.type === 'evidence';
  });

  const noteMap = new Map<number, Note>();
  notes.forEach((n) => noteMap.set(n.id, n));

  // Group scrapbook highlights belonging to each note
  const noteGroups: { note: Note; items: ScrapItem[] }[] = [];
  notes.forEach((n) => {
    const items = list.filter((i) => i.noteId === n.id);
    if (items.length > 0) {
      noteGroups.push({ note: n, items });
    }
  });

  // General highlights taken outside any particular note
  const generalItems = list.filter((i) => !i.noteId || !noteMap.has(i.noteId));

  const renderScrapCard = (i: ScrapItem, targetNote?: Note) => (
    <div className="card group" key={i.id}>
      <q>{i.text}</q>
      <div className="m">
        <span>{fmt(i.at)}</span>
        <a
          href={i.sourceUrl || 'https://en.wikipedia.org/wiki/Note-taking'}
          target="_blank"
          rel="noopener noreferrer"
        >
          {i.sourceTitle || t.research}
        </a>
        {!i.rev && (
          <span
            className="chip accent cursor-pointer"
            onClick={() => onToggleReview && onToggleReview(i.id)}
          >
            {t.markReviewed}
          </span>
        )}
        <span style={{ flex: 1 }} />
        {onDeleteScrap && (
          <button
            type="button"
            className="btn ghost text-xs"
            title={t.delete}
            onClick={() => onDeleteScrap(i.id)}
            aria-label={t.delete}
            style={{ padding: '5px 8px' }}
          >
            <Icon name="trash" size={13} />
          </button>
        )}
        {targetNote && onAddToNote ? (
          <button
            type="button"
            className="btn pri"
            onClick={() => onAddToNote(targetNote.id, i)}
          >
            <Icon name="plus" size={14} />
            <span>{t.insertIntoNote}</span>
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => toNote(i)}>
            <span>{t.turnIntoNote}</span>
            <Icon name="chevron-right" size={14} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div>
      <div className="filters">
        {(
          [
            ['all', t.filterAll],
            ['highlight', t.filterHighlights],
            ['new', t.filterUnreviewed]
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            className={'chip' + (f === k ? ' on' : '')}
            onClick={() => setF(k)}
          >
            {l}
          </button>
        ))}
      </div>

      {noteGroups.length === 0 && generalItems.length === 0 && (
        <div className="empty">
          <Icon name="bookmark" size={32} />
          <div style={{ marginTop: 12, fontWeight: 500 }}>{t.emptyScrapbook}</div>
          <div style={{ marginTop: 4 }}>{t.emptyScrapbookHint}</div>
        </div>
      )}

      {/* Per-Note Collapsible Scrapbook Accordions */}
      {noteGroups.map(({ note, items }) => {
        const isOpen = !collapsedNoteIds[note.id];
        return (
          <div
            key={note.id}
            style={{
              marginBottom: 14,
              border: '1px solid var(--line)',
              borderRadius: 11,
              background: 'var(--surface)',
              overflow: 'hidden'
            }}
          >
            <div
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              onClick={() => toggleNoteGroup(note.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleNoteGroup(note.id);
                }
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '12px 14px',
                cursor: 'pointer',
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                <Icon name="file-text" size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <span
                  style={{
                    fontSize: 14.5,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {note.title || t.untitledNote}
                </span>
                <span
                  className="tabular-nums"
                  style={{ fontSize: 12, color: 'var(--mute)', flexShrink: 0 }}
                >
                  · {items.length}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {onOpenNote && (
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenNote(note.id);
                    }}
                    title={note.title || t.untitledNote}
                    style={{ padding: '4px 8px', fontSize: 12 }}
                  >
                    <Icon name="external-link" size={13} />
                  </button>
                )}
                <span className={`scrap-accordion-chevron ${isOpen ? 'open' : ''}`} aria-hidden="true">
                  <Icon name="chevron-down" size={14} />
                </span>
              </div>
            </div>

            {isOpen && (
              <div
                style={{
                  padding: '12px 12px 4px',
                  borderTop: '1px solid var(--line)',
                  background: 'var(--bg)'
                }}
              >
                {items.map((i) => renderScrapCard(i, note))}
              </div>
            )}
          </div>
        );
      })}

      {/* General Highlights Collapsible Accordion */}
      {generalItems.length > 0 && (
        <div
          style={{
            marginTop: noteGroups.length > 0 ? 16 : 4,
            border: '1px solid var(--line)',
            borderRadius: 11,
            background: 'var(--surface)',
            overflow: 'hidden'
          }}
        >
          <button
            type="button"
            aria-expanded={isGeneralOpen}
            onClick={() => setIsGeneralOpen((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '12px 14px',
              textAlign: 'left',
              background: 'var(--surface)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <Icon name="bookmark" size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              <span style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--ink)' }}>
                {GENERAL_HIGHLIGHTS_LABEL[language] || GENERAL_HIGHLIGHTS_LABEL.en}
              </span>
              <span
                className="tabular-nums"
                style={{ fontSize: 12, color: 'var(--mute)', flexShrink: 0 }}
              >
                · {generalItems.length}
              </span>
            </div>

            <span className={`scrap-accordion-chevron ${isGeneralOpen ? 'open' : ''}`} aria-hidden="true">
              <Icon name="chevron-down" size={14} />
            </span>
          </button>

          {isGeneralOpen && (
            <div
              style={{
                padding: '12px 12px 4px',
                borderTop: '1px solid var(--line)',
                background: 'var(--bg)'
              }}
            >
              {generalItems.map((i) => renderScrapCard(i))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
