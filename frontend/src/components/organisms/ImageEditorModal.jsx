import { useEffect, useRef, useState } from 'react';
import { Modal } from './Modal.jsx';
import { Button } from '../atoms/Button.jsx';

const TOOLS = [
  { id: 'rect', label: 'Rectangle' },
  { id: 'highlight', label: 'Highlight' },
  { id: 'text', label: 'Text' },
];

const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#111827', '#ffffff'];

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

function drawAnnotation(ctx, a) {
  if (a.type === 'rect') {
    ctx.save();
    ctx.strokeStyle = a.color;
    ctx.lineWidth = a.stroke;
    ctx.strokeRect(a.x, a.y, a.w, a.h);
    ctx.restore();
  } else if (a.type === 'highlight') {
    ctx.save();
    ctx.fillStyle = a.color;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(a.x, a.y, a.w, a.h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = a.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(a.x, a.y, a.w, a.h);
    ctx.restore();
  } else if (a.type === 'text') {
    ctx.save();
    ctx.fillStyle = a.color;
    ctx.font = `bold ${a.size}px sans-serif`;
    ctx.textBaseline = 'top';
    // simple outline for readability
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeText(a.text, a.x, a.y);
    ctx.fillText(a.text, a.x, a.y);
    ctx.restore();
  }
}

function renderCanvas(canvas, img, annotations, draft) {
  if (!canvas || !img) return;
  const ctx = canvas.getContext('2d');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  for (const a of annotations) drawAnnotation(ctx, a);
  if (draft) drawAnnotation(ctx, draft);
}

async function exportEditedFile(file, img, annotations) {
  const canvas = document.createElement('canvas');
  renderCanvas(canvas, img, annotations, null);
  const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const quality = type === 'image/jpeg' ? 0.92 : undefined;
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new Error('Failed to export image');
  const name = file.name?.replace(/(\.[^.]+)?$/, (m) => (type === 'image/png' ? '.png' : (m || '.jpg')));
  return new File([blob], name || (type === 'image/png' ? 'edited.png' : 'edited.jpg'), { type, lastModified: Date.now() });
}

export function ImageEditorModal({ open, files = [], onClose, onConfirm, title = 'Edit image before upload' }) {
  const [index, setIndex] = useState(0);
  const [tool, setTool] = useState('rect');
  const [color, setColor] = useState('#ef4444');
  const [stroke, setStroke] = useState(4);
  const [pendingText, setPendingText] = useState(null); // {x,y,value,id} in canvas coords
  const pendingTextRef = useRef(null);
  const pendingTextIdRef = useRef(0);
  const [items, setItems] = useState([]); // [{ file, url, img, annotations }]
  const [draft, setDraft] = useState(null);
  const [drawing, setDrawing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const startRef = useRef(null);
  const canvasRef = useRef(null);
  const textInputRef = useRef(null);
  const placingTextRef = useRef(false);

  const active = items[index];

  const urlsRef = useRef([]);
  useEffect(() => {
    let cancelled = false;
    async function run() {
      // cleanup previous
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
      if (!open || !files?.length) { setItems([]); return; }
      const next = [];
      for (const file of files) {
        const url = URL.createObjectURL(file);
        urlsRef.current.push(url);
        const img = await loadImage(url);
        if (cancelled) return;
        next.push({ file, url, img, annotations: [] });
      }
      if (!cancelled) {
        setItems(next);
        setIndex(0);
        setDraft(null);
        setDrawing(false);
      }
    }
    run().catch(() => { if (!cancelled) setItems([]); });
    return () => { cancelled = true; };
  }, [open, files]);

  useEffect(() => () => { urlsRef.current.forEach((u) => URL.revokeObjectURL(u)); urlsRef.current = []; }, []);

  useEffect(() => { if (!open) setPendingText(null); }, [open]);
  useEffect(() => { setPendingText(null); }, [index, tool]);

  useEffect(() => { pendingTextRef.current = pendingText; }, [pendingText]);

  // focus the inline text input when it appears
  useEffect(() => {
    if (!pendingText) return;
    placingTextRef.current = true;
    const focus = () => {
      const el = textInputRef.current;
      if (!el) return;
      if (document.activeElement !== el) {
        el.focus({ preventScroll: true });
        const len = el.value?.length ?? 0;
        try { el.setSelectionRange(len, len); } catch {}
      }
    };
    focus();
    const raf = requestAnimationFrame(focus);
    const t1 = setTimeout(focus, 60);
    const t2 = setTimeout(focus, 180);
    const t3 = setTimeout(() => { placingTextRef.current = false; }, 450);
    return () => { cancelAnimationFrame(raf); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [pendingText?.id]);

  useEffect(() => {
    if (pendingText) {
      const size = Math.max(14, Math.round((active?.img?.naturalWidth || 1000) / 28));
      setDraft(pendingText.value ? { type: 'text', x: pendingText.x, y: pendingText.y, text: pendingText.value, color, size } : null);
    } else {
      setDraft((d) => (d?.type === 'text' ? null : d));
    }
  }, [pendingText, color, active?.img]);

  useEffect(() => {
    if (!open) return;
    renderCanvas(canvasRef.current, active?.img, active?.annotations || [], draft);
  }, [open, active?.img, active?.annotations, draft, index]);

  const pointFromEvent = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: clamp((e.clientX - rect.left) * scaleX, 0, canvas.width),
      y: clamp((e.clientY - rect.top) * scaleY, 0, canvas.height),
    };
  };

  const setActiveAnnotations = (updater) => {
    setItems((prev) => prev.map((it, i) => i === index ? { ...it, annotations: typeof updater === 'function' ? updater(it.annotations) : updater } : it));
  };

  const commitPendingText = () => {
    const pt = pendingTextRef.current;
    if (!pt) return;
    pendingTextRef.current = null; // prevent double-commit (e.g. blur + click)
    setPendingText(null);
    if (pt.value.trim() && active) {
      const size = Math.max(14, Math.round((active.img.naturalWidth || 1000) / 28));
      setActiveAnnotations((anns) => [...anns, { type: 'text', x: pt.x, y: pt.y, text: pt.value, color, size }]);
    }
  };

  const cancelPendingText = () => {
    pendingTextRef.current = null;
    setPendingText(null);
  };

  const placeTextAtEvent = (e) => {
    if (!active || tool !== 'text') return;
    if (e.target?.closest?.('[data-editor-text-overlay="true"]')) return;
    e.preventDefault();
    e.stopPropagation();
    const p = pointFromEvent(e);
    // commit previous text if any (only if it has content)
    const prev = pendingTextRef.current;
    if (prev) {
      pendingTextRef.current = null;
      if (prev.value.trim()) {
        const size = Math.max(14, Math.round((active.img.naturalWidth || 1000) / 28));
        setActiveAnnotations((anns) => [...anns, { type: 'text', x: prev.x, y: prev.y, text: prev.value, color, size }]);
      }
    }
    pendingTextIdRef.current += 1;
    const next = { x: p.x, y: p.y, value: '', id: pendingTextIdRef.current };
    pendingTextRef.current = next;
    placingTextRef.current = true;
    setPendingText(next);
  };

  const onPointerDown = (e) => {
    if (!active) return;
    if (e.target?.closest?.('[data-editor-text-overlay="true"]')) return;
    if (tool === 'text') {
      placeTextAtEvent(e);
      return;
    }
    // if switching away from a pending text via drawing, commit it
    if (pendingTextRef.current) commitPendingText();
    const p = pointFromEvent(e);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startRef.current = p;
    setDrawing(true);
    setDraft({ type: tool === 'highlight' ? 'highlight' : 'rect', x: p.x, y: p.y, w: 0, h: 0, color, stroke });
  };

  const onPointerMove = (e) => {
    if (!drawing || !startRef.current) return;
    const p = pointFromEvent(e);
    const s = startRef.current;
    const x = Math.min(s.x, p.x);
    const y = Math.min(s.y, p.y);
    const w = Math.abs(p.x - s.x);
    const h = Math.abs(p.y - s.y);
    setDraft((d) => d ? { ...d, x, y, w, h } : d);
  };

  const finishDraw = () => {
    if (!drawing) return;
    setDrawing(false);
    startRef.current = null;
    setDraft((d) => {
      if (d && d.w > 3 && d.h > 3) setActiveAnnotations((anns) => [...anns, d]);
      return null;
    });
  };

  const undo = () => setActiveAnnotations((anns) => anns.slice(0, -1));
  const clear = () => setActiveAnnotations([]);

  const removeCurrent = () => {
    setItems((prev) => {
      const next = prev.filter((_, i) => i !== index);
      const nextIndex = Math.max(0, Math.min(index, next.length - 1));
      setIndex(nextIndex);
      return next;
    });
    setDraft(null);
  };

  const handleConfirm = async () => {
    try {
      setExporting(true);
      // commit any pending text first
      let workingItems = items;
      const pt = pendingTextRef.current;
      if (pt && pt.value.trim() && active) {
        const size = Math.max(14, Math.round((active.img.naturalWidth || 1000) / 28));
        workingItems = items.map((it, i) => i === index ? { ...it, annotations: [...it.annotations, { type: 'text', x: pt.x, y: pt.y, text: pt.value.trim(), color, size }] } : it);
        pendingTextRef.current = null;
        setPendingText(null);
      } else if (pt) {
        pendingTextRef.current = null;
        setPendingText(null);
      }
      const out = [];
      for (const it of workingItems) {
        if (!it.annotations.length) {
          out.push(it.file);
        } else {
          out.push(await exportEditedFile(it.file, it.img, it.annotations));
        }
      }
      await onConfirm?.(out);
    } finally {
      setExporting(false);
    }
  };

  const canConfirm = items.length > 0;

  return (
    <Modal title={title} open={open} onClose={onClose} wide>
      {!active ? (
        <div className="text-sm text-slate-500">No image selected.</div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTool(t.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${tool === t.id ? 'bg-blue-100 border-blue-200 text-blue-700' : 'bg-white/60 border-white/70 text-slate-700 hover:bg-white'}`}
              >
                {t.label}
              </button>
            ))}
            <div className="mx-1 h-6 w-px bg-slate-200/80" />
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-6 w-6 rounded-full border ${color === c ? 'ring-2 ring-blue-300 border-white' : 'border-white/80'}`}
                style={{ backgroundColor: c }}
                title={c}
              />
            ))}
            {tool !== 'text' && (
              <label className="ml-2 flex items-center gap-2 text-xs text-slate-600">
                <span>Stroke</span>
                <input type="range" min="2" max="10" value={stroke} onChange={(e) => setStroke(Number(e.target.value))} />
              </label>
            )}
            {tool === 'text' && (
              <div className="ml-2 text-xs text-slate-500">Click on the image to type</div>
            )}
            <div className="ml-auto flex items-center gap-2">
              <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={undo} disabled={!active?.annotations?.length}>Undo</Button>
              <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={clear} disabled={!active?.annotations?.length}>Clear</Button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/70 bg-slate-100/60 p-2 overflow-auto max-h-[60vh]">
            <div className="relative mx-auto w-fit max-w-full">
              <canvas
                ref={canvasRef}
                className="block max-w-full rounded-lg bg-white touch-none cursor-crosshair"
                style={{ height: 'auto' }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={finishDraw}
                onPointerLeave={finishDraw}
              />
              {tool === 'text' && (
                <div
                  className="absolute inset-0 z-10 cursor-text"
                  style={{ pointerEvents: pendingText ? 'none' : 'auto' }}
                  onPointerDown={placeTextAtEvent}
                  onClick={placeTextAtEvent}
                />
              )}
              {pendingText && canvasRef.current && (() => {
                const canvas = canvasRef.current;
                const rect = canvas.getBoundingClientRect();
                const scale = rect.width / (canvas.width || 1);
                const fontSize = Math.max(14, Math.round((active.img.naturalWidth || 1000) / 28)) * scale;
                const left = Math.min(pendingText.x * scale, Math.max(0, rect.width - 200));
                const top = Math.min(pendingText.y * scale, Math.max(0, rect.height - 60));
                return (
                  <div
                    data-editor-text-overlay="true"
                    className="absolute z-20"
                    style={{ left, top, transform: 'translateY(-2px)', pointerEvents: 'auto' }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      key={pendingText.id}
                      ref={textInputRef}
                      data-editor-text-input="true"
                      value={pendingText.value}
                      onChange={(e) => {
                        const v = e.target.value;
                        pendingTextRef.current = pendingTextRef.current ? { ...pendingTextRef.current, value: v } : { ...pendingText, value: v };
                        setPendingText((pt) => pt ? { ...pt, value: v } : pt);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onBlur={() => {
                        // Keep the inline text editor alive. Losing focus made the text tool feel broken.
                        // Commit is explicit: Enter / Place, or clicking a new point on the image / Use image(s).
                        // (Esc / Cancel removes it.)
                        setTimeout(() => {
                          const pt = pendingTextRef.current;
                          if (!pt || pt.id !== pendingText.id) return;
                          const el = textInputRef.current;
                          if (el && document.activeElement !== el) {
                            el.focus({ preventScroll: true });
                          }
                        }, 0);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); commitPendingText(); }
                        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelPendingText(); }
                      }}
                      className="min-w-[180px] max-w-[280px] rounded-md border-2 border-blue-500 bg-white px-2 py-1.5 text-slate-900 outline-none shadow-lg ring-2 ring-blue-200"
                      style={{
                        fontSize: Math.max(14, fontSize),
                        lineHeight: 1.2,
                        color,
                        fontWeight: 700,
                        caretColor: color || '#111827',
                      }}
                      placeholder="Type text..."
                      autoFocus
                    />
                    <div className="mt-1 flex items-center gap-1">
                      <button type="button" className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-blue-700" onMouseDown={(e)=>{e.preventDefault(); e.stopPropagation();}} onClick={(e)=>{e.preventDefault(); e.stopPropagation(); commitPendingText();}}>Place</button>
                      <button type="button" className="rounded bg-white/90 px-2 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200 hover:bg-slate-50" onMouseDown={(e)=>{e.preventDefault(); e.stopPropagation();}} onClick={(e)=>{e.preventDefault(); e.stopPropagation(); cancelPendingText();}}>Cancel</button>
                      <span className="ml-1 rounded bg-slate-800/75 px-1.5 py-0.5 text-[10px] text-white">Enter · Esc</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {items.length > 1 ? `Image ${index + 1} of ${items.length}` : '1 image'} · {active.file?.name}
              {tool === 'text' ? ' · Click on image and type (Enter to place, Esc to cancel)' : ' · Drag on the image to draw'}
            </div>
            <div className="flex items-center gap-2">
              {items.length > 1 && (
                <>
                  <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>Prev</Button>
                  <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))} disabled={index === items.length - 1}>Next</Button>
                </>
              )}
              <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={removeCurrent}>Remove image</Button>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button onClick={handleConfirm} disabled={!canConfirm || exporting}>{exporting ? 'Preparing...' : 'Use image(s)'}</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
