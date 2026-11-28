import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { AppLanguage } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

export interface SelectionCoord {
  x: number;
  y: number;
  bottom?: number;
  text: string;
}

interface CustomSelectionToolbarProps {
  coord: SelectionCoord | null;
  language: AppLanguage;
  onClose: () => void;
  isEditable?: boolean;
  onCut?: () => void;
  onCopy?: () => void;
  onSelectAll?: () => void;
  onTranslate?: () => void;
  onApplyBold?: () => void;
  onApplyItalic?: () => void;
  onApplyUnderline?: () => void;
  onApplyQuote?: () => void;
  onApplyLink?: () => void;
  onApplyTextColor?: (hex: string) => void;
  onApplyHighlight?: (hex: string) => void;
  onToggleFont?: () => void;
  onSaveEvidence?: () => void;
}

const TEXT_COLORS = [
  { name: 'Ink', hex: '#141414' },
  { name: 'Muted', hex: '#52525B' },
  { name: 'Indigo', hex: '#4338CA' },
  { name: 'Crimson', hex: '#DC2626' },
  { name: 'Forest', hex: '#059669' },
  { name: 'Amber', hex: '#D97706' },
  { name: 'Purple', hex: '#7C3AED' }
];

const HIGHLIGHT_COLORS = [
  { name: 'Butter', hex: '#FEF08A' },
  { name: 'Sky', hex: '#DBEAFE' },
  { name: 'Mint', hex: '#D1FAE5' },
  { name: 'Lavender', hex: '#EDE9FE' },
  { name: 'Rose', hex: '#FFE4E6' },
  { name: 'Peach', hex: '#FFEDD5' },
  { name: 'Clear', hex: 'transparent' }
];

const OBSTACLE_SELECTORS = [
  '.wysiwyg-toolbar',
  '.bar',
  '.mhead',
  '.mnav',
  '.rhead',
  '.editor-header-bar',
  '.mobile-editor-dock',
  '.table-floating-bar',
  '.media-floating-bar',
  '.link-input-bar'
].join(',');

function getObstacleRects(selfEl: HTMLElement | null): DOMRect[] {
  const nodes = document.querySelectorAll(OBSTACLE_SELECTORS);
  const rects: DOMRect[] = [];
  nodes.forEach((node) => {
    if (selfEl && (node === selfEl || selfEl.contains(node))) return;
    const el = node as HTMLElement;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      rects.push(r);
    }
  });
  return rects;
}

function rectsOverlap(
  left: number,
  top: number,
  width: number,
  height: number,
  obstacle: DOMRect,
  pad = 4
): boolean {
  const right = left + width;
  const bottom = top + height;
  return !(
    right <= obstacle.left - pad ||
    left >= obstacle.right + pad ||
    bottom <= obstacle.top - pad ||
    top >= obstacle.bottom + pad
  );
}

export function CustomSelectionToolbar({
  coord,
  language,
  isEditable = true,
  onCut,
  onCopy,
  onSelectAll,
  onApplyBold,
  onApplyItalic,
  onApplyQuote,
  onApplyLink,
  onApplyTextColor,
  onApplyHighlight,
  onSaveEvidence
}: CustomSelectionToolbarProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [showColorPicker, setShowColorPicker] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    setShowColorPicker(false);
  }, [coord?.text]);

  useLayoutEffect(() => {
    if (!coord) {
      setPos(null);
      return;
    }

    const computePosition = () => {
      const el = toolbarRef.current;
      const barW = el?.offsetWidth || (isEditable ? 236 : 110);
      const barH = el?.offsetHeight || (showColorPicker ? 92 : 34);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const margin = 10;
      const gap = 8;

      const left = Math.min(Math.max(coord.x - barW / 2, margin), Math.max(margin, vw - barW - margin));
      const selTop = coord.y;
      const selBottom = coord.bottom ?? coord.y + 20;

      const obstacles = getObstacleRects(el);
      const isClear = (candidateTop: number) => {
        if (candidateTop < margin || candidateTop + barH > vh - margin) return false;
        return !obstacles.some((obs) => rectsOverlap(left, candidateTop, barW, barH, obs));
      };

      const aboveTop = selTop - barH - gap;
      const belowTop = selBottom + gap;

      // 1. Prefer right above selected text
      if (isClear(aboveTop)) {
        setPos({ left, top: aboveTop });
        return;
      }

      // 2. Fall back to right below selected text
      if (isClear(belowTop)) {
        setPos({ left, top: belowTop });
        return;
      }

      // 3. Find closest clear vertical slot avoiding all blocking controls (above or below)
      const candidates: number[] = [];
      obstacles.forEach((obs) => {
        if (left + barW > obs.left - 4 && left < obs.right + 4) {
          candidates.push(obs.bottom + 6);
          candidates.push(obs.top - barH - 6);
        }
      });
      candidates.push(margin, vh - barH - margin);

      const validCandidates = candidates.filter((y) => isClear(y));
      if (validCandidates.length > 0) {
        const anchorMid = (selTop + selBottom) / 2;
        validCandidates.sort(
          (a, b) => Math.abs(a + barH / 2 - anchorMid) - Math.abs(b + barH / 2 - anchorMid)
        );
        setPos({ left, top: validCandidates[0] });
        return;
      }

      // 4. Final safe viewport clamp
      const fallbackTop =
        aboveTop >= margin ? aboveTop : Math.min(Math.max(belowTop, margin), Math.max(margin, vh - barH - margin));
      setPos({ left, top: fallbackTop });
    };

    computePosition();
    window.addEventListener('resize', computePosition);
    window.addEventListener('scroll', computePosition, true);
    return () => {
      window.removeEventListener('resize', computePosition);
      window.removeEventListener('scroll', computePosition, true);
    };
  }, [coord, showColorPicker, isEditable]);

  if (!coord) return null;

  const fallbackLeft = Math.min(
    Math.max(coord.x - (isEditable ? 118 : 55), 10),
    Math.max(10, window.innerWidth - (isEditable ? 246 : 120))
  );
  const fallbackTop = Math.max(10, coord.y - 42);

  const btnStyle: React.CSSProperties = {
    width: 26,
    height: 26,
    borderRadius: 6
  };

  return (
    <div
      ref={toolbarRef}
      className="custom-selection-toolbar"
      style={{
        position: 'fixed',
        left: pos ? pos.left : fallbackLeft,
        top: pos ? pos.top : fallbackTop,
        zIndex: 99999,
        borderRadius: 9,
        padding: '3px 4px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        animation: 'fadeIn 0.12s ease'
      }}
      onMouseDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onTouchStart={(e) => {
        e.stopPropagation();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* Compact Primary Core Icon Row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {isEditable ? (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onCut?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.cut}
              aria-label={t.cut}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="scissors" size={13.5} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onCopy?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.copy}
              aria-label={t.copy}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="copy" size={13.5} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onSelectAll?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.selectAll}
              aria-label={t.selectAll}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="select-all" size={14} />
            </button>

            <div style={{ width: 1, height: 14, background: 'var(--sel-bar-div)', margin: '0 2px' }} />

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onApplyBold?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.bold}
              aria-label={t.bold}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="bold" size={13.5} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onApplyItalic?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.italic}
              aria-label={t.italic}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="italic" size={13.5} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setShowColorPicker((v) => !v);
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.textColor}
              aria-label={t.textColor}
              className="sel-btn"
              style={{
                ...btnStyle,
                background: showColorPicker ? 'var(--sel-bar-edit-bg)' : 'transparent',
                border: showColorPicker
                  ? '1px solid var(--sel-bar-edit-border)'
                  : '1px solid transparent'
              }}
            >
              <Icon name="palette" size={13.5} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onApplyLink?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.link}
              aria-label={t.link}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="link" size={13.5} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onApplyQuote?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.quote}
              aria-label={t.quote}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="quote" size={13.5} />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onCopy?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.copy}
              aria-label={t.copy}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="copy" size={13.5} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onSelectAll?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.selectAll}
              aria-label={t.selectAll}
              className="sel-btn"
              style={btnStyle}
            >
              <Icon name="select-all" size={14} />
            </button>

            {onSaveEvidence && (
              <>
                <div style={{ width: 1, height: 14, background: 'var(--sel-bar-div)', margin: '0 2px' }} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    onSaveEvidence();
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  title={t.highlight}
                  aria-label={t.highlight}
                  className="sel-btn"
                  style={{
                    ...btnStyle,
                    background: 'var(--sel-bar-save-bg)',
                    border: '1px solid var(--sel-bar-edit-border)',
                    color: 'var(--sel-bar-save-ink)'
                  }}
                >
                  <Icon name="bookmark" size={13.5} />
                </button>
              </>
            )}
          </>
        )}
      </div>

      {/* Compact Color Swatch Subpanel */}
      {isEditable && showColorPicker && (
        <div
          style={{
            marginTop: 4,
            padding: '6px 6px 4px',
            borderTop: '1px solid var(--sel-bar-div)',
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            width: '100%',
            animation: 'fadeIn 0.12s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Icon name="type" size={11} style={{ color: 'var(--sel-bar-mute)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {TEXT_COLORS.map((col) => (
                <button
                  key={col.hex}
                  type="button"
                  onClick={() => {
                    onApplyTextColor?.(col.hex);
                    setShowColorPicker(false);
                  }}
                  title={col.name}
                  style={{
                    width: 15,
                    height: 15,
                    borderRadius: 99,
                    background: col.hex,
                    border: '1.5px solid var(--sel-bar-border)',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Icon name="highlighter" size={11} style={{ color: 'var(--sel-bar-mute)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {HIGHLIGHT_COLORS.map((hl) => (
                <button
                  key={hl.hex}
                  type="button"
                  onClick={() => {
                    onApplyHighlight?.(hl.hex);
                    setShowColorPicker(false);
                  }}
                  title={hl.name}
                  style={{
                    width: 15,
                    height: 15,
                    borderRadius: 4,
                    background: hl.hex === 'transparent' ? 'var(--sel-bar-bg)' : hl.hex,
                    border: '1.5px solid var(--sel-bar-border)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {hl.hex === 'transparent' && (
                    <span style={{ fontSize: 8.5, fontWeight: 700, color: '#ef4444', lineHeight: 1 }}>✕</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
