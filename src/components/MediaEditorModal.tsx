import React, { useState, useEffect, useRef } from 'react';
import { AppLanguage } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

export interface MediaEditorTarget {
  src: string;
  caption: string;
  widthPct: number;
  isScribble: boolean;
  initialMode: 'crop' | 'draw';
}

interface MediaEditorModalProps {
  isOpen: boolean;
  target: MediaEditorTarget | null;
  language: AppLanguage;
  onClose: () => void;
  onSave: (result: { src: string; caption: string; widthPct: number }) => void;
  onDelete: () => void;
}

interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type AspectPreset = 'free' | '1:1' | '4:3' | '16:9';
type DrawTool = 'pen' | 'highlighter' | 'eraser';

const DRAW_PALETTE = ['#dc2626', '#3e54d3', '#0a0a0a', '#059669', '#d97706', '#ffffff'];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function MediaEditorModal({
  isOpen,
  target,
  language,
  onClose,
  onSave,
  onDelete
}: MediaEditorModalProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [mode, setMode] = useState<'crop' | 'draw'>('crop');
  const [workingSrc, setWorkingSrc] = useState('');
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [widthPct, setWidthPct] = useState(100);
  const [aspect, setAspect] = useState<AspectPreset>('free');
  const [cropBox, setCropBox] = useState<CropBox>({ x: 0.06, y: 0.06, w: 0.88, h: 0.88 });
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [isNarrow, setIsNarrow] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 560 : false
  );

  // Draw mode state
  const [drawTool, setDrawTool] = useState<DrawTool>('pen');
  const [drawColor, setDrawColor] = useState('#dc2626');
  const [isDrawing, setIsDrawing] = useState(false);

  const stageImgRef = useRef<HTMLImageElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const dragStateRef = useRef<{
    kind: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';
    startX: number;
    startY: number;
    rectW: number;
    rectH: number;
    startBox: CropBox;
  } | null>(null);

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 560);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isOpen || !target) return;
    setMode(target.initialMode);
    setWorkingSrc(target.src);
    setUndoStack([target.src]);
    setCaption(target.caption);
    setWidthPct(target.widthPct || 100);
    setAspect('free');
    setCropBox(
      target.initialMode === 'crop'
        ? { x: 0.06, y: 0.06, w: 0.88, h: 0.88 }
        : { x: 0, y: 0, w: 1, h: 1 }
    );
    setDrawColor(target.isScribble ? '#0a0a0a' : '#dc2626');
  }, [isOpen, target]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Populate Draw Canvas whenever entering Draw mode or updating workingSrc
  useEffect(() => {
    if (!isOpen || mode !== 'draw' || !workingSrc) return;
    let cancelled = false;
    loadImage(workingSrc)
      .then((img) => {
        if (cancelled || !drawCanvasRef.current) return;
        const canvas = drawCanvasRef.current;
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const cw = Math.max(1, Math.round((img.naturalWidth || 600) * scale));
        const ch = Math.max(1, Math.round((img.naturalHeight || 400) * scale));
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, mode, workingSrc]);

  if (!isOpen || !target) return null;

  const pushSnapshot = (nextSrc: string) => {
    setWorkingSrc(nextSrc);
    setUndoStack((prev) => [...prev.slice(-15), nextSrc]);
  };

  const handleUndo = () => {
    if (undoStack.length <= 1) return;
    const nextStack = undoStack.slice(0, -1);
    setUndoStack(nextStack);
    setWorkingSrc(nextStack[nextStack.length - 1]);
  };

  const exportCanvasUrl = (canvas: HTMLCanvasElement): string => {
    try {
      const mime = target.isScribble || workingSrc.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
      return mime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.92);
    } catch {
      return workingSrc;
    }
  };

  const computeCroppedDataUrl = async (src: string, box: CropBox): Promise<string> => {
    const img = await loadImage(src);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const sx = Math.max(0, Math.round(box.x * natW));
    const sy = Math.max(0, Math.round(box.y * natH));
    const sw = Math.max(12, Math.round(box.w * natW));
    const sh = Math.max(12, Math.round(box.h * natH));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return src;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    return exportCanvasUrl(canvas);
  };

  const handleApplyCrop = async () => {
    try {
      const next = await computeCroppedDataUrl(workingSrc, cropBox);
      pushSnapshot(next);
      setCropBox({ x: 0, y: 0, w: 1, h: 1 });
    } catch {
      // keep existing src if CORS prevented canvas export
    }
  };

  const handleTransform = async (kind: 'rot-left' | 'rot-right' | 'flip-h') => {
    try {
      const img = await loadImage(workingSrc);
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      const canvas = document.createElement('canvas');
      const isRot = kind === 'rot-left' || kind === 'rot-right';
      canvas.width = isRot ? natH : natW;
      canvas.height = isRot ? natW : natH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      if (kind === 'rot-left') ctx.rotate(-Math.PI / 2);
      else if (kind === 'rot-right') ctx.rotate(Math.PI / 2);
      else if (kind === 'flip-h') ctx.scale(-1, 1);
      ctx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
      ctx.restore();

      const next = exportCanvasUrl(canvas);
      pushSnapshot(next);
      if (mode === 'crop') {
        setCropBox({ x: 0.04, y: 0.04, w: 0.92, h: 0.92 });
      }
    } catch {
      // ignore CORS error
    }
  };

  const applyAspectRatio = (preset: AspectPreset) => {
    setAspect(preset);
    if (preset === 'free') {
      setCropBox({ x: 0.06, y: 0.06, w: 0.88, h: 0.88 });
      return;
    }
    const targetRatio = preset === '1:1' ? 1 : preset === '4:3' ? 4 / 3 : 16 / 9;
    const imgRatio = (imgDims.w || 1) / (imgDims.h || 1);
    const normRatio = targetRatio / imgRatio;
    let w = 0.86;
    let h = w / normRatio;
    if (h > 0.86) {
      h = 0.86;
      w = h * normRatio;
    }
    setCropBox({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h
    });
  };

  // Crop pointer interaction
  const startCropDrag = (
    kind: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e',
    e: React.PointerEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const imgEl = stageImgRef.current;
    if (!imgEl) return;
    const rect = imgEl.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    dragStateRef.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      rectW: rect.width,
      rectH: rect.height,
      startBox: { ...cropBox }
    };

    const onMove = (ev: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;
      const dx = (ev.clientX - st.startX) / st.rectW;
      const dy = (ev.clientY - st.startY) / st.rectH;
      const b = st.startBox;
      const minSize = 0.08;

      if (st.kind === 'move') {
        const nx = Math.min(1 - b.w, Math.max(0, b.x + dx));
        const ny = Math.min(1 - b.h, Math.max(0, b.y + dy));
        setCropBox({ ...b, x: nx, y: ny });
        return;
      }

      let left = b.x;
      let top = b.y;
      let right = b.x + b.w;
      let bottom = b.y + b.h;

      if (st.kind.includes('w')) left = Math.min(right - minSize, Math.max(0, b.x + dx));
      if (st.kind.includes('e')) right = Math.max(left + minSize, Math.min(1, b.x + b.w + dx));
      if (st.kind.includes('n')) top = Math.min(bottom - minSize, Math.max(0, b.y + dy));
      if (st.kind.includes('s')) bottom = Math.max(top + minSize, Math.min(1, b.y + b.h + dy));

      let nw = right - left;
      let nh = bottom - top;

      if (aspect !== 'free') {
        const targetRatio = aspect === '1:1' ? 1 : aspect === '4:3' ? 4 / 3 : 16 / 9;
        const imgRatio = (imgDims.w || 1) / (imgDims.h || 1);
        const normRatio = targetRatio / imgRatio;
        if (st.kind === 'n' || st.kind === 's') {
          nw = Math.min(1 - left, Math.max(minSize, nh * normRatio));
          nh = nw / normRatio;
        } else {
          nh = Math.min(1 - top, Math.max(minSize, nw / normRatio));
          nw = nh * normRatio;
        }
        if (left + nw > 1) left = Math.max(0, 1 - nw);
        if (top + nh > 1) top = Math.max(0, 1 - nh);
      }

      setCropBox({ x: left, y: top, w: nw, h: nh });
    };

    const onUp = () => {
      dragStateRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Draw canvas pointer handlers
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const configureDrawStroke = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const scaleFactor = Math.max(1, canvas.width / 600);
    if (drawTool === 'pen') {
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = 3.5 * scaleFactor;
      ctx.globalAlpha = 1.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    } else if (drawTool === 'highlighter') {
      ctx.strokeStyle = drawColor === '#0a0a0a' ? '#fde68a' : drawColor;
      ctx.lineWidth = 18 * scaleFactor;
      ctx.globalAlpha = 0.35;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
    } else {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 20 * scaleFactor;
      ctx.globalAlpha = 1.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const handleDrawStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    lastPtRef.current = pt;
    setIsDrawing(true);

    configureDrawStroke(ctx, canvas);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.01, pt.y + 0.01);
    ctx.stroke();
  };

  const handleDrawMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    const prev = lastPtRef.current || pt;
    const midX = (prev.x + pt.x) / 2;
    const midY = (prev.y + pt.y) / 2;
    configureDrawStroke(ctx, canvas);
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handleDrawEnd = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    if (e && drawCanvasRef.current?.hasPointerCapture(e.pointerId)) {
      drawCanvasRef.current.releasePointerCapture(e.pointerId);
    }
    setIsDrawing(false);
    lastPtRef.current = null;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.globalAlpha = 1.0;
    const nextUrl = exportCanvasUrl(canvas);
    pushSnapshot(nextUrl);
  };

  const isCropChanged =
    cropBox.x > 0.005 ||
    cropBox.y > 0.005 ||
    cropBox.w < 0.995 ||
    cropBox.h < 0.995;

  const handleFinalSave = async () => {
    let finalSrc = workingSrc;
    if (mode === 'crop' && isCropChanged) {
      try {
        finalSrc = await computeCroppedDataUrl(workingSrc, cropBox);
      } catch {
        finalSrc = workingSrc;
      }
    }
    onSave({
      src: finalSrc,
      caption: caption.trim(),
      widthPct
    });
  };

  const handleCornerStyle = (pos: React.CSSProperties): React.CSSProperties => ({
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 99,
    background: '#ffffff',
    border: '2.5px solid var(--accent)',
    zIndex: 4,
    touchAction: 'none',
    ...pos
  });

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        background: 'rgba(10, 10, 10, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        animation: 'fadeIn 0.18s ease'
      }}
    >
      {/* Top Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <button
            type="button"
            className="btn ghost"
            onClick={onClose}
            aria-label={t.cancel}
            style={{ padding: 6, flexShrink: 0 }}
          >
            <Icon name="x" size={18} />
          </button>

          <div className="seg" style={{ padding: 2 }}>
            <button
              type="button"
              className={mode === 'crop' ? 'on' : ''}
              onClick={() => setMode('crop')}
              style={{ padding: isNarrow ? '4px 10px' : '5px 12px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Icon name="crop" size={13} />
              <span>Crop</span>
            </button>
            <button
              type="button"
              className={mode === 'draw' ? 'on' : ''}
              onClick={() => setMode('draw')}
              style={{ padding: isNarrow ? '4px 10px' : '5px 12px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Icon name="pen" size={13} />
              <span>Markup</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="btn ghost"
            onClick={handleUndo}
            disabled={undoStack.length <= 1}
            title={t.undo}
            aria-label={t.undo}
            style={{ padding: '6px 8px', opacity: undoStack.length > 1 ? 1 : 0.35 }}
          >
            <Icon name="undo" size={16} />
          </button>

          <button
            type="button"
            className="btn ghost danger"
            onClick={onDelete}
            title={t.delete}
            aria-label={t.delete}
            style={{ padding: '6px 8px' }}
          >
            <Icon name="trash" size={16} />
          </button>

          <button
            type="button"
            className="btn pri"
            onClick={handleFinalSave}
            style={{ padding: isNarrow ? '6px 12px' : '7px 14px', fontSize: 13, fontWeight: 600 }}
          >
            <Icon name="check" size={15} />
            <span>{t.save}</span>
          </button>
        </div>
      </div>

      {/* Main Preview / Crop / Markup Stage */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: isNarrow ? 12 : 24,
          overflow: 'hidden',
          minHeight: 0
        }}
      >
        {mode === 'crop' ? (
          <div
            style={{
              position: 'relative',
              display: 'inline-flex',
              maxWidth: '100%',
              maxHeight: '100%',
              userSelect: 'none',
              touchAction: 'none'
            }}
          >
            <img
              ref={stageImgRef}
              src={workingSrc}
              alt={caption || 'Media preview'}
              draggable={false}
              onLoad={(e) =>
                setImgDims({
                  w: e.currentTarget.naturalWidth || 1,
                  h: e.currentTarget.naturalHeight || 1
                })
              }
              style={{
                display: 'block',
                maxWidth: isNarrow ? 'calc(100vw - 24px)' : 'min(820px, calc(100vw - 48px))',
                maxHeight: 'calc(100vh - 230px)',
                objectFit: 'contain',
                borderRadius: 6
              }}
            />

            {/* Dimmed outside overlays */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                height: `${cropBox.y * 100}%`,
                background: 'rgba(0,0,0,0.52)',
                pointerEvents: 'none'
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: `${(1 - cropBox.y - cropBox.h) * 100}%`,
                background: 'rgba(0,0,0,0.52)',
                pointerEvents: 'none'
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: `${cropBox.y * 100}%`,
                height: `${cropBox.h * 100}%`,
                width: `${cropBox.x * 100}%`,
                background: 'rgba(0,0,0,0.52)',
                pointerEvents: 'none'
              }}
            />
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: `${cropBox.y * 100}%`,
                height: `${cropBox.h * 100}%`,
                width: `${(1 - cropBox.x - cropBox.w) * 100}%`,
                background: 'rgba(0,0,0,0.52)',
                pointerEvents: 'none'
              }}
            />

            {/* Active Crop Rectangle */}
            <div
              onPointerDown={(e) => startCropDrag('move', e)}
              style={{
                position: 'absolute',
                left: `${cropBox.x * 100}%`,
                top: `${cropBox.y * 100}%`,
                width: `${cropBox.w * 100}%`,
                height: `${cropBox.h * 100}%`,
                border: '2px solid #ffffff',
                cursor: 'move',
                touchAction: 'none',
                boxSizing: 'border-box'
              }}
            >
              {/* Rule of thirds */}
              <div style={{ position: 'absolute', left: '33.33%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.38)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', left: '66.66%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.38)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', top: '33.33%', left: 0, right: 0, height: 1, background: 'rgba(255,255,255,0.38)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', top: '66.66%', left: 0, right: 0, height: 1, background: 'rgba(255,255,255,0.38)', pointerEvents: 'none' }} />

              {/* 4 Corner Handles */}
              <div
                onPointerDown={(e) => startCropDrag('nw', e)}
                style={handleCornerStyle({ top: -9, left: -9, cursor: 'nwse-resize' })}
              />
              <div
                onPointerDown={(e) => startCropDrag('ne', e)}
                style={handleCornerStyle({ top: -9, right: -9, cursor: 'nesw-resize' })}
              />
              <div
                onPointerDown={(e) => startCropDrag('sw', e)}
                style={handleCornerStyle({ bottom: -9, left: -9, cursor: 'nesw-resize' })}
              />
              <div
                onPointerDown={(e) => startCropDrag('se', e)}
                style={handleCornerStyle({ bottom: -9, right: -9, cursor: 'nwse-resize' })}
              />

              {/* 4 Edge Handles */}
              <div
                onPointerDown={(e) => startCropDrag('n', e)}
                style={{ position: 'absolute', top: -7, left: '50%', transform: 'translateX(-50%)', width: 28, height: 12, cursor: 'ns-resize', touchAction: 'none' }}
              />
              <div
                onPointerDown={(e) => startCropDrag('s', e)}
                style={{ position: 'absolute', bottom: -7, left: '50%', transform: 'translateX(-50%)', width: 28, height: 12, cursor: 'ns-resize', touchAction: 'none' }}
              />
              <div
                onPointerDown={(e) => startCropDrag('w', e)}
                style={{ position: 'absolute', left: -7, top: '50%', transform: 'translateY(-50%)', width: 12, height: 28, cursor: 'ew-resize', touchAction: 'none' }}
              />
              <div
                onPointerDown={(e) => startCropDrag('e', e)}
                style={{ position: 'absolute', right: -7, top: '50%', transform: 'translateY(-50%)', width: 12, height: 28, cursor: 'ew-resize', touchAction: 'none' }}
              />
            </div>
          </div>
        ) : (
          <div
            style={{
              background: '#ffffff',
              borderRadius: 10,
              border: '1px solid var(--line-strong)',
              overflow: 'hidden',
              maxWidth: '100%',
              maxHeight: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <canvas
              ref={drawCanvasRef}
              onPointerDown={handleDrawStart}
              onPointerMove={handleDrawMove}
              onPointerUp={handleDrawEnd}
              onPointerCancel={handleDrawEnd}
              style={{
                maxWidth: isNarrow ? 'calc(100vw - 24px)' : 'min(820px, calc(100vw - 48px))',
                maxHeight: 'calc(100vh - 230px)',
                display: 'block',
                touchAction: 'none',
                cursor: 'crosshair'
              }}
            />
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div
        style={{
          background: 'var(--surface)',
          borderTop: '1px solid var(--line-strong)',
          padding: '10px 14px calc(10px + env(safe-area-inset-bottom, 0px))',
          display: 'flex',
          flexDirection: 'column',
          gap: 10
        }}
      >
        {mode === 'crop' ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              flexWrap: 'wrap'
            }}
          >
            {/* Aspect Presets */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {(['free', '1:1', '4:3', '16:9'] as AspectPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`chip chip-btn ${aspect === p ? 'on' : ''}`}
                  onClick={() => applyAspectRatio(p)}
                >
                  {p === 'free' ? 'Free' : p}
                </button>
              ))}
            </div>

            <div style={{ width: 1, height: 18, background: 'var(--line-strong)' }} />

            {/* Rotate / Flip */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className="btn ghost"
                onClick={() => handleTransform('rot-left')}
                title="Rotate left"
                style={{ padding: '5px 8px' }}
              >
                <Icon name="rotate-ccw" size={15} />
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => handleTransform('rot-right')}
                title="Rotate right"
                style={{ padding: '5px 8px' }}
              >
                <Icon name="rotate-cw" size={15} />
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => handleTransform('flip-h')}
                title="Flip horizontal"
                style={{ padding: '5px 8px' }}
              >
                <Icon name="flip-horizontal" size={15} />
              </button>
            </div>

            {isCropChanged && (
              <button
                type="button"
                className="btn pri"
                onClick={handleApplyCrop}
                style={{ padding: '5px 12px', fontSize: 12 }}
              >
                <Icon name="crop" size={13} />
                <span>Apply Crop</span>
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {DRAW_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setDrawColor(c)}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 99,
                    background: c,
                    border: drawColor === c ? '2.5px solid var(--accent)' : '1px solid var(--line-strong)'
                  }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>

            <div style={{ width: 1, height: 18, background: 'var(--line-strong)' }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {(
                [
                  { id: 'pen', icon: 'pen', label: 'Pen' },
                  { id: 'highlighter', icon: 'highlighter', label: 'Highlight' },
                  { id: 'eraser', icon: 'eraser', label: 'Whiteout' }
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip chip-btn ${drawTool === item.id ? 'on' : ''}`}
                  onClick={() => setDrawTool(item.id)}
                  style={{ padding: '4px 10px' }}
                >
                  <Icon name={item.icon} size={13} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Display Width & Caption Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            flexWrap: 'wrap',
            maxWidth: 720,
            width: '100%',
            margin: '0 auto'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 11.5, color: 'var(--mute)', fontWeight: 500, marginRight: 2 }}>
              Size:
            </span>
            {[
              { label: 'S', pct: 40 },
              { label: 'M', pct: 65 },
              { label: 'L', pct: 85 },
              { label: 'Full', pct: 100 }
            ].map((sz) => (
              <button
                key={sz.pct}
                type="button"
                className={`chip chip-btn ${widthPct === sz.pct ? 'on' : ''}`}
                onClick={() => setWidthPct(sz.pct)}
              >
                {sz.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Media caption…"
            aria-label="Media caption"
            style={{
              flex: 1,
              minWidth: 160,
              padding: '5px 10px',
              fontSize: 12.5,
              borderRadius: 7,
              border: '1px solid var(--line-strong)',
              background: 'var(--bg)',
              color: 'var(--ink)',
              outline: 'none'
            }}
          />
        </div>
      </div>
    </div>
  );
}
