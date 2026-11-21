import React, { useRef, useState, useEffect } from 'react';
import { AppLanguage } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

interface ScribblePadProps {
  isOpen: boolean;
  language: AppLanguage;
  initialImage?: string | null;
  onClose: () => void;
  onInsertScribble: (imageDataUrl: string) => void;
}

type ToolType = 'pencil' | 'pen' | 'highlighter' | 'eraser';

const PALETTE = [
  '#0a0a0a',
  '#3e54d3',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed'
];

export function ScribblePad({
  isOpen,
  language,
  initialImage = null,
  onClose,
  onInsertScribble
}: ScribblePadProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<ToolType>('pen');
  const [color, setColor] = useState<string>('#0a0a0a');
  const [strokeScale, setStrokeScale] = useState<1 | 1.6 | 2.4>(1);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isNarrow, setIsNarrow] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 520 : false
  );

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 520);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const rafId = requestAnimationFrame(() => {
      if (cancelled || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, rect.width, rect.height);

      if (initialImage) {
        const img = new Image();
        if (!initialImage.startsWith('data:')) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => {
          if (cancelled || !canvasRef.current) return;
          const pad = 12;
          const availW = Math.max(20, rect.width - pad * 2);
          const availH = Math.max(20, rect.height - pad * 2);
          const scale = Math.min(availW / img.width, availH / img.height, 1);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          const dx = (rect.width - drawW) / 2;
          const dy = (rect.height - drawH) / 2;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, rect.width, rect.height);
          ctx.drawImage(img, dx, dy, drawW, drawH);
          setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)]);
        };
        img.onerror = () => {
          if (!cancelled) {
            setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)]);
          }
        };
        img.src = initialImage;
      } else {
        setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)]);
      }
    });

    setShowColorPicker(false);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [isOpen, initialImage]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const configureBrush = (ctx: CanvasRenderingContext2D) => {
    if (tool === 'pencil') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6 * strokeScale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.85;
    } else if (tool === 'pen') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2 * strokeScale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 1.0;
    } else if (tool === 'highlighter') {
      ctx.strokeStyle = color === '#0a0a0a' ? '#fde68a' : color;
      ctx.lineWidth = 16 * strokeScale;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      ctx.globalAlpha = 0.35;
    } else {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 20 * strokeScale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 1.0;
    }
  };

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const pt = getLocalPoint(e);
    lastPointRef.current = pt;
    setIsDrawing(true);
    setShowColorPicker(false);

    configureBrush(ctx);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.01, pt.y + 0.01);
    ctx.stroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getLocalPoint(e);
    const prev = lastPointRef.current || pt;
    const midX = (prev.x + pt.x) / 2;
    const midY = (prev.y + pt.y) / 2;

    configureBrush(ctx);
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const stopDrawing = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    if (e && canvasRef.current?.hasPointerCapture(e.pointerId)) {
      canvasRef.current.releasePointerCapture(e.pointerId);
    }
    setIsDrawing(false);
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalAlpha = 1.0;

    setHistory((prev) => [...prev.slice(-19), ctx.getImageData(0, 0, canvas.width, canvas.height)]);
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const newHistory = history.slice(0, -1);
    const prevImage = newHistory[newHistory.length - 1];
    ctx.putImageData(prevImage, 0, 0);
    setHistory(newHistory);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
    setHistory((prev) => [...prev.slice(-19), ctx.getImageData(0, 0, canvas.width, canvas.height)]);
  };

  const handleInsert = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onInsertScribble(dataUrl);
    onClose();
  };

  const tools = [
    { id: 'pencil', icon: 'pencil', label: t.pencilTool },
    { id: 'pen', icon: 'pen', label: isNarrow ? 'Pen' : t.penTool },
    { id: 'highlighter', icon: 'highlighter', label: isNarrow ? 'Mark' : t.highlighterTool },
    { id: 'eraser', icon: 'eraser', label: t.eraserTool }
  ] as const;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        background: 'rgba(10, 10, 10, 0.72)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        animation: 'fadeIn 0.18s ease'
      }}
    >
      {/* Responsive Single-Line Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: isNarrow ? '10px 12px' : '12px 20px',
          background: 'var(--surface)',
          borderBottom: '1px solid var(--line-strong)'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            minWidth: 0,
            flex: 1
          }}
        >
          <button
            type="button"
            className="btn ghost"
            onClick={onClose}
            aria-label={t.cancel}
            style={{ padding: 6, flexShrink: 0 }}
          >
            <Icon name="x" size={18} />
          </button>
          <div
            style={{
              fontFamily: 'var(--ui)',
              fontSize: isNarrow ? 14.5 : 16,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: 'var(--ink)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {t.scribbleTitle}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="btn ghost"
            onClick={handleUndo}
            disabled={history.length <= 1}
            title={t.undo}
            aria-label={t.undo}
            style={{ padding: '6px 8px', opacity: history.length > 1 ? 1 : 0.35 }}
          >
            <Icon name="undo" size={16} />
          </button>

          <button
            type="button"
            className="btn ghost"
            onClick={handleClear}
            title={t.clear}
            aria-label={t.clear}
            style={{ padding: '6px 8px', color: '#dc2626' }}
          >
            <Icon name="trash" size={15} />
            {!isNarrow && <span style={{ fontSize: 12 }}>{t.clear}</span>}
          </button>

          <button
            type="button"
            className="btn pri"
            onClick={handleInsert}
            style={{ padding: isNarrow ? '6px 11px' : '7px 14px', fontSize: 13, fontWeight: 600 }}
          >
            <Icon name="check" size={15} />
            <span>{initialImage ? t.save : isNarrow ? 'Insert' : t.insertIntoNote}</span>
          </button>
        </div>
      </div>

      {/* Drawing Canvas */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: isNarrow ? 10 : 18,
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 780,
            height: '100%',
            maxHeight: 560,
            background: '#ffffff',
            borderRadius: 12,
            border: '1px solid var(--line-strong)',
            overflow: 'hidden',
            position: 'relative',
            touchAction: 'none'
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDrawing}
            onPointerCancel={stopDrawing}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              touchAction: 'none',
              cursor: tool === 'eraser' ? 'cell' : 'crosshair'
            }}
          />
        </div>
      </div>

      {/* Bottom Drawing Tool Bar — Single Non-Wrapping Row */}
      <div
        style={{
          background: 'var(--surface)',
          padding: '10px 12px calc(10px + env(safe-area-inset-bottom, 0px))',
          borderTop: '1px solid var(--line-strong)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: isNarrow ? 6 : 12,
            width: '100%',
            maxWidth: 520
          }}
        >
          {/* Ink Color Swatch */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setShowColorPicker(!showColorPicker)}
              title={t.textColor}
              aria-label={t.textColor}
              style={{
                width: 30,
                height: 30,
                borderRadius: 99,
                background: color,
                border: '2px solid var(--elevated)',
                outline: '1.5px solid var(--line-strong)',
                cursor: 'pointer'
              }}
            />

            {showColorPicker && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 12px)',
                  left: 0,
                  background: 'var(--elevated)',
                  border: '1px solid var(--line-strong)',
                  borderRadius: 12,
                  padding: '8px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  zIndex: 40
                }}
              >
                <div style={{ display: 'flex', gap: 8 }}>
                  {PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setColor(c);
                        setShowColorPicker(false);
                      }}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 99,
                        background: c,
                        border: color === c ? '2px solid var(--accent)' : '1px solid var(--line-strong)',
                        cursor: 'pointer'
                      }}
                      aria-label={`Color ${c}`}
                    />
                  ))}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    paddingTop: 6,
                    borderTop: '1px solid var(--line)'
                  }}
                >
                  {([1, 1.6, 2.4] as const).map((sc, idx) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => {
                        setStrokeScale(sc);
                        setShowColorPicker(false);
                      }}
                      style={{
                        flex: 1,
                        height: 24,
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: strokeScale === sc ? 'var(--accent-soft)' : 'var(--surface)',
                        border: strokeScale === sc ? '1px solid var(--accent)' : '1px solid var(--line)'
                      }}
                      title={`Stroke ${idx === 0 ? 'Fine' : idx === 1 ? 'Medium' : 'Bold'}`}
                    >
                      <span
                        style={{
                          width: 4 + idx * 3,
                          height: 4 + idx * 3,
                          borderRadius: 99,
                          background: 'var(--ink)'
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 4 Tools in One Row */}
          {tools.map((item) => {
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  padding: isNarrow ? '6px 4px' : '7px 10px',
                  borderRadius: 9,
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  border: active ? '1.5px solid var(--accent)' : '1.5px solid transparent',
                  color: active ? 'var(--accent)' : 'var(--mute)',
                  cursor: 'pointer',
                  transition: 'background 0.12s, color 0.12s, border-color 0.12s'
                }}
              >
                <Icon name={item.icon} size={18} />
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: active ? 600 : 500,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%'
                  }}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
