import React, { useState, useEffect, useRef } from 'react';
import { AppLanguage } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

export interface SelectionCoord {
  x: number;
  y: number;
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

export function CustomSelectionToolbar({
  coord,
  language,
  onClose,
  onCut,
  onCopy,
  onSelectAll,
  onTranslate,
  onApplyBold,
  onApplyItalic,
  onApplyUnderline,
  onApplyQuote,
  onApplyLink,
  onApplyTextColor,
  onApplyHighlight,
  onToggleFont,
  onSaveEvidence
}: CustomSelectionToolbarProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [mode, setMode] = useState<'actions' | 'format'>('actions');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMode('actions');
    setShowColorPicker(false);
  }, [coord?.text]);

  if (!coord) return null;

  const toolbarWidth = mode === 'actions' ? 210 : 280;
  const clampedX = Math.min(
    Math.max(coord.x, toolbarWidth / 2 + 12),
    window.innerWidth - toolbarWidth / 2 - 12
  );
  const clampedY = Math.max(coord.y, 64);

  return (
    <div
      ref={toolbarRef}
      className="custom-selection-toolbar"
      style={{
        position: 'fixed',
        left: clampedX,
        top: clampedY,
        transform: 'translate(-50%, -100%) translateY(-8px)',
        zIndex: 99999,
        borderRadius: 11,
        padding: '4px 5px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        animation: 'pop 0.14s cubic-bezier(0.16, 1, 0.3, 1)'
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
      {/* Icon-Only Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        {mode === 'actions' ? (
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
              style={{ width: 32, height: 32 }}
            >
              <Icon name="scissors" size={15} />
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
              style={{ width: 32, height: 32 }}
            >
              <Icon name="copy" size={15} />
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
              style={{ width: 32, height: 32 }}
            >
              <Icon name="select-all" size={16} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onTranslate?.();
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.translate}
              aria-label={t.translate}
              className="sel-btn"
              style={{ width: 32, height: 32 }}
            >
              <Icon name="languages" size={15} />
            </button>

            {onSaveEvidence && (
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
                  width: 32,
                  height: 32,
                  background: 'var(--sel-bar-save-bg)',
                  border: '1px solid var(--sel-bar-edit-border)',
                  color: 'var(--sel-bar-save-ink)'
                }}
              >
                <Icon name="bookmark" size={15} />
              </button>
            )}

            <div style={{ width: 1, height: 18, background: 'var(--sel-bar-div)', margin: '0 2px' }} />

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setMode('format');
                setShowColorPicker(false);
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.bold}
              aria-label="Format"
              className="sel-btn sel-btn-edit"
              style={{ width: 32, height: 32 }}
            >
              <Icon name="pencil" size={15} />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                setMode('actions');
                setShowColorPicker(false);
              }}
              onMouseDown={(e) => e.preventDefault()}
              title={t.back}
              aria-label={t.back}
              className="sel-btn"
              style={{ width: 30, height: 30, color: 'var(--sel-bar-mute)' }}
            >
              <Icon name="chevron-left" size={14} />
            </button>

            <button
              type="button"
              onClick={() => setShowColorPicker(!showColorPicker)}
              onMouseDown={(e) => e.preventDefault()}
              title={t.textColor}
              aria-label={t.textColor}
              className="sel-btn"
              style={{
                width: 30,
                height: 30,
                background: showColorPicker ? 'var(--sel-bar-edit-bg)' : 'transparent',
                border: showColorPicker
                  ? '1px solid var(--sel-bar-edit-border)'
                  : '1px solid transparent'
              }}
            >
              <Icon name="palette" size={14} />
            </button>

            <button
              type="button"
              onClick={onToggleFont}
              onMouseDown={(e) => e.preventDefault()}
              title="Heading"
              aria-label="Heading"
              className="sel-btn"
              style={{ width: 30, height: 30 }}
            >
              <Icon name="heading" size={14} />
            </button>

            <button
              type="button"
              onClick={onApplyBold}
              onMouseDown={(e) => e.preventDefault()}
              title={t.bold}
              aria-label={t.bold}
              className="sel-btn"
              style={{ width: 30, height: 30 }}
            >
              <Icon name="bold" size={14} />
            </button>

            <button
              type="button"
              onClick={onApplyItalic}
              onMouseDown={(e) => e.preventDefault()}
              title={t.italic}
              aria-label={t.italic}
              className="sel-btn"
              style={{ width: 30, height: 30 }}
            >
              <Icon name="italic" size={14} />
            </button>

            {onApplyUnderline && (
              <button
                type="button"
                onClick={onApplyUnderline}
                onMouseDown={(e) => e.preventDefault()}
                title={t.underline}
                aria-label={t.underline}
                className="sel-btn"
                style={{ width: 30, height: 30 }}
              >
                <Icon name="underline" size={14} />
              </button>
            )}

            <button
              type="button"
              onClick={onApplyQuote}
              onMouseDown={(e) => e.preventDefault()}
              title={t.quote}
              aria-label={t.quote}
              className="sel-btn"
              style={{ width: 30, height: 30 }}
            >
              <Icon name="quote" size={14} />
            </button>

            <button
              type="button"
              onClick={onApplyLink}
              onMouseDown={(e) => e.preventDefault()}
              title={t.link}
              aria-label={t.link}
              className="sel-btn"
              style={{ width: 30, height: 30 }}
            >
              <Icon name="link" size={14} />
            </button>

            <button
              type="button"
              onClick={onClose}
              onMouseDown={(e) => e.preventDefault()}
              title={t.cancel}
              aria-label={t.cancel}
              className="sel-btn"
              style={{ width: 28, height: 28, color: 'var(--sel-bar-mute)', marginLeft: 2 }}
            >
              <Icon name="x" size={13} />
            </button>
          </>
        )}
      </div>

      {/* Color Swatch Subpanel */}
      {showColorPicker && (
        <div
          style={{
            marginTop: 4,
            padding: '8px 10px',
            borderTop: '1px solid var(--sel-bar-div)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            width: '100%',
            animation: 'fadeIn 0.12s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="type" size={12} style={{ color: 'var(--sel-bar-mute)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              {TEXT_COLORS.map((col) => (
                <button
                  key={col.hex}
                  type="button"
                  onClick={() => onApplyTextColor?.(col.hex)}
                  title={col.name}
                  style={{
                    width: 17,
                    height: 17,
                    borderRadius: 99,
                    background: col.hex,
                    border: '1.5px solid var(--sel-bar-border)',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="highlighter" size={12} style={{ color: 'var(--sel-bar-mute)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              {HIGHLIGHT_COLORS.map((hl) => (
                <button
                  key={hl.hex}
                  type="button"
                  onClick={() => onApplyHighlight?.(hl.hex)}
                  title={hl.name}
                  style={{
                    width: 17,
                    height: 17,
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
                    <span style={{ fontSize: 9, fontWeight: 700, color: '#ef4444', lineHeight: 1 }}>✕</span>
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
