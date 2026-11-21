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
  const [isGeneralOpen, setIsGeneralOpen] = useState(false);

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

      {/* Per-Note Scrapbooks */}
      {noteGroups.map(({ note, items }) => (
        <div key={note.id} style={{ marginBottom: 22 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 10,
              paddingBottom: 6,
              borderBottom: '1px solid var(--line)'
            }}
          >
            <button
              type="button"
              onClick={() => onOpenNote?.(note.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 15,
                fontWeight: 600,
                color: 'var(--ink)',
                textAlign: 'left',
                minWidth: 0
              }}
            >
              <Icon name="file-text" size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {note.title || t.untitledNote}
              </span>
            </button>
            <span className="chip" style={{ flexShrink: 0 }}>
              {items.length}
            </span>
          </div>

          {items.map((i) => renderScrapCard(i, note))}
        </div>
      ))}

      {/* General Highlights Dropdown (below all notes' scrapbooks) */}
      {generalItems.length > 0 && (
        <div
          style={{
            marginTop: noteGroups.length > 0 ? 24 : 4,
            border: '1px solid var(--line)',
            borderRadius: 10,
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
              padding: '12px 16px',
              textAlign: 'left',
              background: 'var(--surface)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="bookmark" size={15} style={{ color: 'var(--accent)' }} />
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>
                General Highlights
              </span>
              <span className="chip">{generalItems.length}</span>
            </div>
            <Icon
              name={isGeneralOpen ? 'chevron-down' : 'chevron-right'}
              size={16}
              style={{ color: 'var(--mute)' }}
            />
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
