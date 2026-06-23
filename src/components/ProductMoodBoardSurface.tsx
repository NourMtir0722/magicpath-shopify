import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Badge, Button } from '@shopify/polaris';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ImageIcon,
  Minus,
  Plus,
  Sparkles,
  StickyNote,
  Type as TypeIcon,
  X,
} from 'lucide-react';
import {
  useShotsForProduct,
  useProducts,
  useProductAnalysis,
  useAppActions,
  productCoverImage,
  shotImageFor,
} from '@/store/store';

type ShotSource = 'ai' | 'upload';
interface Variant {
  url: string;
  source: ShotSource;
  placeholder?: boolean; // a stand-in image (no AI key) rather than a real generation
}

// --- Freeform board blocks ------------------------------------------------
// The board is a freeform creative canvas (Milanote/Notion-style): every block
// is absolutely positioned and draggable. "Shot" blocks are the actionable AI
// plan (generate / upload / add to gallery); note / text / colors / reference
// blocks are creative context the merchant can add and rearrange.
type BlockKind = 'note' | 'text' | 'colors' | 'reference' | 'shot';

interface BlockBase {
  id: string;
  kind: BlockKind;
  x: number;
  y: number;
  z: number;
  w: number;
  h?: number; // explicit height after a resize (notes/text)
  collapsed?: boolean;
}
interface NoteBlock extends BlockBase {
  kind: 'note';
  title: string;
  body: string;
  aiSeeded?: boolean;
}
interface TextBlock extends BlockBase {
  kind: 'text';
  body: string;
}
interface ColorsBlock extends BlockBase {
  kind: 'colors';
  title: string;
  colors: { name: string; hex: string }[];
}
interface ReferenceBlock extends BlockBase {
  kind: 'reference';
  title: string;
  url: string;
}
interface ShotBlock extends BlockBase {
  kind: 'shot';
  shotId?: string; // store-backed recommended shot (undefined = ad-hoc Generate)
  title: string;
  reason: string;
  prompt: string;
  custom?: boolean;
}
type Block = NoteBlock | TextBlock | ColorsBlock | ReferenceBlock | ShotBlock;

const PALETTE = [
  { name: 'Lavender', hex: '#B8A2F6' },
  { name: 'Blueberry', hex: '#35306F' },
  { name: 'Cream', hex: '#FFF3C7' },
  { name: 'Sunny', hex: '#F8D653' },
];

function buildShotPrompt(productName: string | undefined, shotTitle: string, reason?: string | null): string {
  return [
    `Professional e-commerce product photograph${productName ? ` of "${productName}"` : ''}: ${shotTitle}.`,
    reason ?? '',
    'Soft studio lighting, clean minimal composition, photorealistic, sharp focus, high detail.',
  ]
    .filter(Boolean)
    .join(' ');
}

let blockSeq = 0;
const newId = (kind: string) => `${kind}-${Date.now().toString(36)}-${blockSeq++}`;

export const ProductMoodBoardSurface = ({
  productName,
  productId,
  onClose,
}: {
  productName?: string;
  productId?: string;
  onClose?: () => void;
} = {}) => {
  const productShots = useShotsForProduct(productId ?? '').filter((shot) => shot.onBoard || shot.recommended);
  const products = useProducts();
  const product = products.find((p) => p.id === productId);
  const analysis = useProductAnalysis(productId ?? '');
  const { addImageToGallery, fillShotImage, markShotDone } = useAppActions();

  const [blocks, setBlocks] = useState<Block[]>([]);
  const [variants, setVariants] = useState<Record<string, Variant[]>>({});
  const [selectedIdx, setSelectedIdx] = useState<Record<string, number>>({});
  const [generating, setGenerating] = useState<Record<string, boolean>>({});
  const [doneLocal, setDoneLocal] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState('Board ready');
  const [aiStatus, setAiStatus] = useState<'unknown' | 'on' | 'off'>('unknown');

  // Pan/zoom of the freeform canvas. The world is transformed by translate+scale;
  // panX/panY/zoom live in viewport-local coordinates.
  const [view, setView] = useState({ zoom: 1, panX: 0, panY: 0 });
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<string | null>(null); // block id, or 'reference' for a new reference block
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const zRef = useRef(10);
  const seededRef = useRef(false);

  // --- Seed the board once: art direction, palette, references, shot cards ---
  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    const seeded: Block[] = [];
    let z = zRef.current;

    seeded.push({
      id: newId('note'),
      kind: 'note',
      x: 40,
      y: 40,
      z: ++z,
      w: 300,
      title: 'Art direction',
      aiSeeded: true,
      body:
        analysis?.verdict ??
        'Keep it soft and premium: one clean hero plus a lifestyle shot for scale. Real texture cues, a legible label, and a consistent palette.',
    } as NoteBlock);

    seeded.push({
      id: newId('colors'),
      kind: 'colors',
      x: 372,
      y: 40,
      z: ++z,
      w: 260,
      title: 'Colors',
      colors: PALETTE,
    } as ColorsBlock);

    const refs = Array.from(new Set((product?.gallery ?? []).filter((u) => /^https?:\/\//.test(u)))).slice(0, 2);
    const refLabels = ['Hero image', 'Campaign set'];
    refs.forEach((url, i) => {
      seeded.push({
        id: newId('reference'),
        kind: 'reference',
        x: 664 + i * 320,
        y: 40,
        z: ++z,
        w: 280,
        title: refLabels[i] ?? 'Reference',
        url,
      } as ReferenceBlock);
    });

    productShots.forEach((shot, i) => {
      seeded.push({
        id: `shot:${shot.id}`,
        kind: 'shot',
        shotId: shot.id,
        x: 40 + (i % 4) * 332,
        y: 360 + Math.floor(i / 4) * 470,
        z: ++z,
        w: 300,
        title: shot.title,
        reason: shot.reason,
        prompt: shot.prompt ?? buildShotPrompt(productName, shot.title, shot.reason),
      } as ShotBlock);
    });

    zRef.current = z;
    setBlocks(seeded);

    // Seed variants from any committed shot images.
    const seedVariants: Record<string, Variant[]> = {};
    productShots.forEach((shot) => {
      if (shot.image && shot.source) seedVariants[`shot:${shot.id}`] = [{ url: shot.image, source: shot.source as ShotSource }];
    });
    if (Object.keys(seedVariants).length) setVariants(seedVariants);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pick up recommended shots added after the initial seed.
  useEffect(() => {
    setBlocks((prev) => {
      const have = new Set(prev.filter((b) => b.kind === 'shot').map((b) => (b as ShotBlock).shotId));
      const missing = productShots.filter((s) => !have.has(s.id));
      if (missing.length === 0) return prev;
      let z = zRef.current;
      const added = missing.map((shot, i) => ({
        id: `shot:${shot.id}`,
        kind: 'shot' as const,
        shotId: shot.id,
        x: 40 + ((prev.length + i) % 4) * 332,
        y: 360 + Math.floor((prev.length + i) / 4) * 470,
        z: ++z,
        w: 300,
        title: shot.title,
        reason: shot.reason,
        prompt: shot.prompt ?? buildShotPrompt(productName, shot.title, shot.reason),
      }));
      zRef.current = z;
      return [...prev, ...added];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productShots.length]);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => active && setAiStatus(data?.aiEnabled ? 'on' : 'off'))
      .catch(() => active && setAiStatus('off'));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setLightbox(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  // --- Block helpers ---
  const updateBlock = (id: string, patch: Partial<Block>) =>
    setBlocks((prev) => prev.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)));

  const raise = (id: string) => {
    const z = ++zRef.current;
    updateBlock(id, { z });
  };

  // Pointer drag from a block's header handle. Deltas are divided by the zoom
  // so a card tracks the cursor 1:1 on screen regardless of zoom level.
  const dragRef = useRef<{ id: string; lastX: number; lastY: number } | null>(null);
  const onHandleDown = (e: ReactPointerEvent, block: Block) => {
    if (e.button !== 0) return;
    raise(block.id);
    dragRef.current = { id: block.id, lastX: e.clientX, lastY: e.clientY };
    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const z = viewRef.current.zoom;
      const dx = (ev.clientX - d.lastX) / z;
      const dy = (ev.clientY - d.lastY) / z;
      d.lastX = ev.clientX;
      d.lastY = ev.clientY;
      setBlocks((prev) =>
        prev.map((b) => (b.id === d.id ? { ...b, x: b.x + dx, y: b.y + dy } : b)),
      );
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Resize from a card's corner handle. Width for every card; height too for
  // notes/text (whose body can grow).
  const onResizeDown = (e: ReactPointerEvent, block: Block) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    raise(block.id);
    let last = { x: e.clientX, y: e.clientY };
    const resizableH = block.kind === 'note' || block.kind === 'text';
    const onMove = (ev: PointerEvent) => {
      const z = viewRef.current.zoom;
      const dx = (ev.clientX - last.x) / z;
      const dy = (ev.clientY - last.y) / z;
      last = { x: ev.clientX, y: ev.clientY };
      setBlocks((prev) =>
        prev.map((b) => {
          if (b.id !== block.id) return b;
          const w = Math.max(220, b.w + dx);
          const h = resizableH ? Math.max(90, (b.h ?? 150) + dy) : b.h;
          return { ...b, w, h };
        }),
      );
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Pan the canvas by dragging empty space.
  const onViewportPointerDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (t !== viewportRef.current && !t.classList.contains('fb-world')) return;
    let last = { x: e.clientX, y: e.clientY };
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - last.x;
      const dy = ev.clientY - last.y;
      last = { x: ev.clientX, y: ev.clientY };
      setView((v) => ({ ...v, panX: v.panX + dx, panY: v.panY + dy }));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Zoom keeping the focal point (cx,cy in viewport-local px) fixed on screen.
  const clampZoom = (z: number) => Math.min(2, Math.max(0.3, z));
  const zoomAround = (cx: number, cy: number, next: number) =>
    setView((v) => {
      const z = clampZoom(next);
      const k = z / v.zoom;
      return { zoom: z, panX: cx - (cx - v.panX) * k, panY: cy - (cy - v.panY) * k };
    });
  const zoomBy = (factor: number) => {
    const r = viewportRef.current?.getBoundingClientRect();
    zoomAround(r ? r.width / 2 : 0, r ? r.height / 2 : 0, viewRef.current.zoom * factor);
  };
  const resetView = () => setView({ zoom: 1, panX: 0, panY: 0 });

  // Trackpad/wheel: ctrl/⌘ + wheel zooms at the cursor; plain wheel pans.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-e.deltaY * 0.0015);
        zoomAround(e.clientX - r.left, e.clientY - r.top, viewRef.current.zoom * factor);
      } else {
        setView((v) => ({ ...v, panX: v.panX - e.deltaX, panY: v.panY - e.deltaY }));
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removeBlock = (id: string) => setBlocks((prev) => prev.filter((b) => b.id !== id));

  // Place a new block near the centre of the current viewport, in world coords.
  const spawnXY = () => {
    const r = viewportRef.current?.getBoundingClientRect();
    const v = viewRef.current;
    const cx = r ? r.width / 2 : 240;
    const cy = r ? r.height / 2 : 240;
    return { x: (cx - v.panX) / v.zoom - 140, y: (cy - v.panY) / v.zoom - 90 };
  };

  const addNote = () => {
    const { x, y } = spawnXY();
    setBlocks((prev) => [
      ...prev,
      { id: newId('note'), kind: 'note', x, y, z: ++zRef.current, w: 280, title: 'Note', body: 'Type a note…' },
    ]);
    setLastAction('Added a note');
  };
  const addText = () => {
    const { x, y } = spawnXY();
    setBlocks((prev) => [...prev, { id: newId('text'), kind: 'text', x, y, z: ++zRef.current, w: 260, body: 'Heading' }]);
    setLastAction('Added text');
  };
  const addCustomShot = () => {
    const { x, y } = spawnXY();
    setBlocks((prev) => [
      ...prev,
      {
        id: newId('shot'),
        kind: 'shot',
        custom: true,
        x,
        y,
        z: ++zRef.current,
        w: 300,
        title: 'New shot',
        reason: 'Describe the image you want, then generate it.',
        prompt: buildShotPrompt(productName, 'editorial product shot', null),
      },
    ]);
    setLastAction('Added a generate card');
  };

  // --- Image generation / upload (per block) ---
  const currentIndex = (id: string) => {
    const list = variants[id] ?? [];
    if (list.length === 0) return -1;
    const idx = selectedIdx[id];
    return idx === undefined ? list.length - 1 : Math.min(idx, list.length - 1);
  };
  const currentVariant = (id: string): Variant | null => {
    const list = variants[id] ?? [];
    const idx = currentIndex(id);
    return idx >= 0 ? list[idx] : null;
  };
  const appendVariant = (id: string, v: Variant) =>
    setVariants((prev) => {
      const list = [...(prev[id] ?? []), v];
      setSelectedIdx((s) => ({ ...s, [id]: list.length - 1 }));
      return { ...prev, [id]: list };
    });

  async function generateShot(block: ShotBlock) {
    const id = block.id;
    if (generating[id]) return;
    setGenerating((g) => ({ ...g, [id]: true }));
    setLastAction('Generating image…');
    const reference = product?.gallery.find((url) => /^https?:\/\//.test(url));
    const fallback = shotImageFor(productId ?? '', block.title, 'ai');
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: block.prompt, imageUrl: reference }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const ok = typeof data?.url === 'string';
      const url = ok ? data.url : fallback;
      appendVariant(id, { url, source: 'ai', placeholder: !ok });
      if (block.shotId) fillShotImage(block.shotId, 'ai', url);
      setLastAction(ok ? 'Generated a new variant' : 'Showed a sample (no AI key)');
    } catch {
      appendVariant(id, { url: fallback, source: 'ai', placeholder: true });
      if (block.shotId) fillShotImage(block.shotId, 'ai', fallback);
      setLastAction('Showed a sample (AI not reachable)');
    } finally {
      setGenerating((g) => ({ ...g, [id]: false }));
    }
  }

  function pickUpload(blockId: string) {
    uploadTargetRef.current = blockId;
    fileInputRef.current?.click();
  }
  function pickReferenceUpload() {
    uploadTargetRef.current = 'reference';
    fileInputRef.current?.click();
  }

  function onUploadFile(event: ChangeEvent<HTMLInputElement>) {
    const target = uploadTargetRef.current;
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!target || !file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      let url = dataUrl;
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl, filename: file.name }),
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data?.url === 'string') url = data.url;
        }
      } catch {
        /* keep data URL */
      }
      if (target === 'reference') {
        const { x, y } = spawnXY();
        setBlocks((prev) => [
          ...prev,
          { id: newId('reference'), kind: 'reference', x, y, z: ++zRef.current, w: 280, title: 'Reference', url },
        ]);
        setLastAction('Added a reference image');
        return;
      }
      const block = blocks.find((b) => b.id === target) as ShotBlock | undefined;
      appendVariant(target, { url, source: 'upload' });
      if (block?.shotId) fillShotImage(block.shotId, 'upload', url);
      setLastAction('Uploaded image');
    };
    reader.readAsDataURL(file);
  }

  function addToGallery(block: ShotBlock) {
    const v = currentVariant(block.id);
    if (productId && v) addImageToGallery(productId, v.url);
    if (block.shotId) markShotDone(block.shotId);
    setDoneLocal((d) => ({ ...d, [block.id]: true }));
    setLastAction('Added to product gallery');
  }

  const isShotDone = (block: ShotBlock) => {
    if (doneLocal[block.id]) return true;
    if (block.shotId) return productShots.find((s) => s.id === block.shotId)?.state === 'Done';
    return false;
  };

  const galleryCount = blocks.filter((b) => b.kind === 'shot' && isShotDone(b as ShotBlock)).length;
  const shotTotal = blocks.filter((b) => b.kind === 'shot').length;

  return (
    <main className="fb-board" aria-label="Product mood board">
      <style>{styles}</style>
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onUploadFile} />

      {/* Top bar */}
      <header className="fb-topbar">
        <button type="button" className="fb-topbar__back" onClick={onClose}>
          <ArrowLeft size={16} />
          Products
        </button>
        <div className="fb-topbar__title">
          <strong>{productName ?? 'Mood board'}</strong>
          <span>
            {galleryCount} of {shotTotal} shots added to gallery
          </span>
        </div>
        <div className="fb-topbar__right">
          <span
            className={`fb-aistatus fb-aistatus--${aiStatus}`}
            title={aiStatus === 'on' ? 'Generate uses real AI images (fal.ai)' : 'No AI key detected — Generate uses placeholder images'}
          >
            <span className="fb-aistatus__dot" aria-hidden="true" />
            {aiStatus === 'on' ? 'AI: On' : aiStatus === 'off' ? 'AI: Placeholder' : 'AI: …'}
          </span>
          <button type="button" className="fb-topbar__done" onClick={onClose}>
            <Check size={16} />
            Done
          </button>
        </div>
      </header>

      {/* Freeform canvas — pan by dragging empty space, zoom with ⌘/ctrl + wheel */}
      <div
        className="fb-viewport"
        ref={viewportRef}
        onPointerDown={onViewportPointerDown}
        style={{
          backgroundSize: `${22 * view.zoom}px ${22 * view.zoom}px`,
          backgroundPosition: `${view.panX}px ${view.panY}px`,
        }}
      >
        <div
          className="fb-world"
          style={{ transform: `translate(${view.panX}px, ${view.panY}px) scale(${view.zoom})` }}
        >
          {blocks.map((block) => {
            const collapsed = !!block.collapsed;
            const toggle = () => updateBlock(block.id, { collapsed: !collapsed });
            const style: CSSProperties = { left: block.x, top: block.y, width: block.w, zIndex: block.z };
            if (!collapsed && (block.kind === 'note' || block.kind === 'text') && block.h) style.height = block.h;

            let title: ReactNode = null;
            let bodyNode: ReactNode = null;
            let removable = true;
            let subtle = false;

            if (block.kind === 'note') {
              title = (
                <>
                  <span className="fb-note__title">{block.title}</span>
                  {block.aiSeeded ? <Badge tone="magic" size="small">AI-seeded</Badge> : null}
                </>
              );
              bodyNode = (
                <textarea
                  className="fb-note__body"
                  value={block.body}
                  onChange={(e) => updateBlock(block.id, { body: e.target.value })}
                />
              );
            } else if (block.kind === 'text') {
              subtle = true;
              title = <span className="fb-bar__hint">Text</span>;
              bodyNode = (
                <textarea
                  className="fb-text__body"
                  value={block.body}
                  onChange={(e) => updateBlock(block.id, { body: e.target.value })}
                />
              );
            } else if (block.kind === 'colors') {
              title = <span className="fb-note__title">{block.title}</span>;
              bodyNode = (
                <div className="fb-colors__list">
                  {block.colors.map((c) => (
                    <div key={c.hex} className="fb-colors__row">
                      <span className="fb-colors__sw" style={{ background: c.hex }} />
                      <span className="fb-colors__name">{c.name}</span>
                      <span className="fb-colors__hex">{c.hex}</span>
                    </div>
                  ))}
                </div>
              );
            } else if (block.kind === 'reference') {
              title = <span className="fb-note__title">Reference</span>;
              bodyNode = (
                <>
                  <button type="button" className="fb-ref__img" onClick={() => setLightbox(block.url)} aria-label="View reference">
                    <img src={block.url} alt={block.title} />
                  </button>
                  <span className="fb-ref__cap">{block.title}</span>
                </>
              );
            } else {
              const sb = block;
              removable = !!sb.custom;
              const list = variants[sb.id] ?? [];
              const idx = currentIndex(sb.id);
              const selected = idx >= 0 ? list[idx] : null;
              const isGenerating = !!generating[sb.id];
              const isDone = isShotDone(sb);
              const isOpen = !!expanded[sb.id];
              title = (
                <>
                  {sb.custom ? (
                    <input
                      className="fb-shot__titleinput"
                      value={sb.title}
                      onChange={(e) => updateBlock(sb.id, { title: e.target.value })}
                      onPointerDown={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span className="fb-shot__title">{sb.title}</span>
                  )}
                  {selected?.placeholder ? (
                    <Badge tone="attention" size="small">Sample</Badge>
                  ) : selected?.source === 'ai' ? (
                    <Badge tone="magic" size="small">AI</Badge>
                  ) : null}
                </>
              );
              bodyNode = (
                <>
                  <p className="fb-shot__reason">{sb.reason}</p>
                  <div className="fb-prompt">
                    <button type="button" className="fb-prompt__toggle" onClick={() => setExpanded((e) => ({ ...e, [sb.id]: !isOpen }))}>
                      <Sparkles size={13} />
                      AI prompt
                      <ChevronDown size={13} className={`fb-prompt__chev ${isOpen ? 'is-open' : ''}`} />
                    </button>
                    {isOpen ? (
                      sb.custom ? (
                        <textarea
                          className="fb-prompt__edit"
                          value={sb.prompt}
                          onChange={(e) => updateBlock(sb.id, { prompt: e.target.value })}
                        />
                      ) : (
                        <p className="fb-prompt__text">{sb.prompt}</p>
                      )
                    ) : null}
                  </div>
                  <div className="fb-image">
                    {isGenerating ? (
                      <div className="fb-image__loading">
                        <span className="fb-spinner" aria-hidden="true" />
                        <span>Generating…</span>
                      </div>
                    ) : selected ? (
                      <button type="button" className="fb-image__btn" onClick={() => setLightbox(selected.url)} aria-label="View full image">
                        <img src={selected.url} alt={sb.title} />
                      </button>
                    ) : (
                      <div className="fb-image__placeholder">
                        <ImageIcon size={18} />
                        <span>No image yet</span>
                      </div>
                    )}
                  </div>
                  {list.length > 0 ? (
                    <div className="fb-variants">
                      {list.map((v, i) => (
                        <button
                          key={`${sb.id}-${i}`}
                          type="button"
                          className={`fb-thumb ${i === idx ? 'is-selected' : ''}`}
                          onClick={() => setSelectedIdx((s) => ({ ...s, [sb.id]: i }))}
                          title={v.source === 'ai' ? 'AI generated' : 'Uploaded'}
                        >
                          <img src={v.url} alt="" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <div className="fb-actions">
                    <Button onClick={() => generateShot(sb)} disabled={isGenerating} variant="primary" tone="success">
                      {list.length > 0 ? 'Regenerate' : 'Generate'}
                    </Button>
                    <Button onClick={() => pickUpload(sb.id)} disabled={isGenerating}>
                      Upload
                    </Button>
                  </div>
                  {selected?.placeholder ? (
                    <p className="fb-sample-note">Sample image — add an AI key (FAL_KEY) to generate a real photo.</p>
                  ) : null}
                  <div className="fb-gallery-wrap">
                    <Button fullWidth disabled={!selected || isDone} onClick={() => addToGallery(sb)}>
                      {isDone ? '✓ In gallery' : selected?.placeholder ? 'Add sample to gallery' : 'Add to gallery'}
                    </Button>
                  </div>
                </>
              );
            }

            return (
              <div key={block.id} className={`fb-card fb-${block.kind}${collapsed ? ' is-collapsed' : ''}`} style={style}>
                <BlockBar
                  collapsed={collapsed}
                  onToggle={toggle}
                  onPointerDown={(e) => onHandleDown(e, block)}
                  onRemove={removable ? () => removeBlock(block.id) : undefined}
                  subtle={subtle}
                >
                  {title}
                </BlockBar>
                {!collapsed ? bodyNode : null}
                {!collapsed ? (
                  <span className="fb-resize" onPointerDown={(e) => onResizeDown(e, block)} aria-hidden="true" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating toolbar */}
      <div className="fb-toolbar">
        <button type="button" className="fb-tool" onClick={addNote}>
          <StickyNote size={16} /> Add note
        </button>
        <button type="button" className="fb-tool" onClick={pickReferenceUpload}>
          <ImageIcon size={16} /> Add image
        </button>
        <button type="button" className="fb-tool fb-tool--magic" onClick={addCustomShot}>
          <Sparkles size={16} /> Generate
        </button>
        <button type="button" className="fb-tool" onClick={addText}>
          <TypeIcon size={16} /> Add text
        </button>
      </div>

      {/* Zoom control */}
      <div className="fb-zoom">
        <button type="button" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out" title="Zoom out">
          <Minus size={16} />
        </button>
        <button type="button" className="fb-zoom__val" onClick={resetView} title="Reset view">
          {Math.round(view.zoom * 100)}%
        </button>
        <button type="button" onClick={() => zoomBy(1.2)} aria-label="Zoom in" title="Zoom in">
          <Plus size={16} />
        </button>
      </div>

      <p className="fb-status" aria-live="polite">
        {lastAction}
      </p>

      {lightbox ? (
        <div className="fb-lightbox" role="dialog" aria-modal="true" onClick={() => setLightbox(null)}>
          <button type="button" className="fb-lightbox__close" aria-label="Close" onClick={() => setLightbox(null)}>
            <X size={18} color="#FFFFFF" />
          </button>
          <img src={lightbox} alt="Full size" onClick={(e) => e.stopPropagation()} />
        </div>
      ) : null}
    </main>
  );
};

// Drag handle + collapse toggle + optional remove button shared by all blocks.
const BlockBar = ({
  children,
  onPointerDown,
  onRemove,
  onToggle,
  collapsed,
  subtle,
}: {
  children?: ReactNode;
  onPointerDown: (e: ReactPointerEvent) => void;
  onRemove?: () => void;
  onToggle?: () => void;
  collapsed?: boolean;
  subtle?: boolean;
}) => (
  <div className={`fb-bar ${subtle ? 'fb-bar--subtle' : ''}`} onPointerDown={onPointerDown}>
    {onToggle ? (
      <button
        type="button"
        className="fb-bar__collapse"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onToggle}
        aria-label={collapsed ? 'Expand card' : 'Collapse card'}
      >
        <ChevronDown size={14} className={collapsed ? 'fb-collapse-chev is-collapsed' : 'fb-collapse-chev'} />
      </button>
    ) : null}
    <div className="fb-bar__content">{children}</div>
    {onRemove ? (
      <button
        type="button"
        className="fb-bar__remove"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onRemove}
        aria-label="Remove block"
      >
        <X size={13} />
      </button>
    ) : null}
  </div>
);

const styles = `
.fb-board { display: flex; flex-direction: column; width: 100%; height: 100%; background: #FAFAFB; color: #303030; position: relative; }

.fb-topbar {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 12px 20px; background: #FFFFFF; border-bottom: 1px solid #E3E3E3; z-index: 5;
}
.fb-topbar__title { text-align: center; line-height: 1.2; }
.fb-topbar__title strong { display: block; font-size: 14px; font-weight: 650; }
.fb-topbar__title span { font-size: 12px; color: #616161; }
.fb-topbar__right { display: flex; align-items: center; gap: 10px; }
.fb-topbar__back, .fb-topbar__done {
  display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px;
  border-radius: 8px; border: 1px solid #E3E3E3; background: #FFFFFF; color: #303030;
  font-size: 13px; font-weight: 600; cursor: pointer;
}
.fb-topbar__done { background: #303030; color: #FFFFFF; border-color: #303030; }
.fb-topbar__back:hover { background: #F7F7F7; }

.fb-aistatus {
  display: inline-flex; align-items: center; gap: 7px; height: 28px; padding: 0 11px;
  border-radius: 999px; border: 1px solid #E3E3E3; background: #FFFFFF;
  font-size: 12px; font-weight: 600; color: #616161; white-space: nowrap;
}
.fb-aistatus__dot { width: 8px; height: 8px; border-radius: 50%; background: #B5B5B5; }
.fb-aistatus--on { color: #0C5132; border-color: #B7E0C6; background: #F0FAF4; }
.fb-aistatus--on .fb-aistatus__dot { background: #29845A; }
.fb-aistatus--off { color: #8A6116; border-color: #F2D399; background: #FFF8EC; }
.fb-aistatus--off .fb-aistatus__dot { background: #C28A1B; }

/* Pannable, zoomable viewport. Polka dots live here so they read as infinite
   (background-size/position track the zoom/pan via inline style). */
.fb-viewport {
  flex: 1; min-height: 0; position: relative; overflow: hidden;
  background-color: #FAFAFB;
  background-image: radial-gradient(#D7D7E0 1.4px, transparent 1.4px);
  cursor: grab; touch-action: none;
}
.fb-viewport:active { cursor: grabbing; }
.fb-world { position: absolute; top: 0; left: 0; width: 0; height: 0; transform-origin: 0 0; }

.fb-card {
  position: absolute;
  background: #FFFFFF; border: 1px solid #E3E3E3; border-radius: 14px;
  box-shadow: 0 1px 0 0 rgba(26,26,26,0.04), 0 8px 20px -10px rgba(26,26,26,0.18);
  display: flex; flex-direction: column;
  overflow: hidden;
}
.fb-card.is-collapsed { box-shadow: 0 4px 12px -6px rgba(26,26,26,0.18); }

/* Resize handle (corner). */
.fb-resize {
  position: absolute; right: 2px; bottom: 2px; width: 16px; height: 16px;
  cursor: nwse-resize; opacity: 0; transition: opacity 120ms ease; touch-action: none;
}
.fb-resize::after {
  content: ''; position: absolute; right: 3px; bottom: 3px; width: 8px; height: 8px;
  border-right: 2px solid #B5B5B5; border-bottom: 2px solid #B5B5B5; border-bottom-right-radius: 3px;
}
.fb-card:hover .fb-resize { opacity: 1; }

.fb-bar__collapse {
  border: none; background: transparent; color: #8A8A8A; cursor: pointer;
  display: inline-flex; padding: 2px; border-radius: 6px;
}
.fb-bar__collapse:hover { background: #F1F1F1; color: #303030; }
.fb-collapse-chev { transition: transform 160ms ease; }
.fb-collapse-chev.is-collapsed { transform: rotate(-90deg); }
.fb-bar__hint { font-size: 11px; font-weight: 600; color: #B5B5B5; text-transform: uppercase; letter-spacing: 0.3px; }
.fb-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 10px 12px 6px; cursor: grab; touch-action: none;
}
.fb-bar:active { cursor: grabbing; }
.fb-bar--subtle { padding: 6px 8px 0; }
.fb-bar__content { display: flex; align-items: center; gap: 8px; min-width: 0; }
.fb-bar__remove {
  border: none; background: transparent; color: #8A8A8A; cursor: pointer;
  display: inline-flex; padding: 3px; border-radius: 6px; opacity: 0; transition: opacity 120ms ease;
}
.fb-card:hover .fb-bar__remove { opacity: 1; }
.fb-bar__remove:hover { background: #F1F1F1; color: #303030; }

.fb-note__title, .fb-shot__title { font-size: 14px; font-weight: 650; }
.fb-note__body {
  border: none; resize: none; outline: none; background: transparent;
  padding: 0 14px 14px; font-size: 13px; line-height: 1.5; color: #4A4A55;
  min-height: 92px; font-family: inherit; flex: 1 1 auto;
}
.fb-text__body {
  border: none; resize: none; outline: none; background: transparent;
  padding: 4px 12px 12px; font-size: 20px; font-weight: 700; color: #303030;
  min-height: 36px; font-family: inherit; flex: 1 1 auto;
}

.fb-colors__list { padding: 2px 12px 14px; display: flex; flex-direction: column; gap: 8px; }
.fb-colors__row { display: flex; align-items: center; gap: 10px; }
.fb-colors__sw { width: 20px; height: 20px; border-radius: 6px; border: 1px solid rgba(0,0,0,0.08); }
.fb-colors__name { font-size: 13px; font-weight: 550; }
.fb-colors__hex { margin-left: auto; font-size: 12px; color: #8A8A8A; font-variant-numeric: tabular-nums; }

.fb-ref__img { display: block; margin: 0 12px; padding: 0; border: none; background: none; cursor: zoom-in; border-radius: 10px; overflow: hidden; }
.fb-ref__img img { width: calc(100% ); display: block; aspect-ratio: 4/3; object-fit: cover; }
.fb-ref__cap { padding: 8px 14px 14px; font-size: 12px; color: #616161; }

.fb-shot { padding-bottom: 12px; }
.fb-shot__titleinput {
  border: 1px solid transparent; border-radius: 6px; font-size: 14px; font-weight: 650;
  padding: 1px 4px; outline: none; background: transparent; width: 100%; font-family: inherit;
}
.fb-shot__titleinput:focus { border-color: #C9B8FF; background: #FAF8FF; }
.fb-shot__reason { margin: 0; padding: 0 14px; font-size: 12px; line-height: 1.45; color: #616161; }

.fb-prompt { margin: 10px 12px 0; border: 1px solid #E4DEFF; border-radius: 9px; background: #FAF9FF; overflow: hidden; }
.fb-prompt__toggle {
  width: 100%; display: flex; align-items: center; gap: 7px; padding: 8px 10px;
  border: none; background: transparent; cursor: pointer; color: #5700D1;
  font-size: 11px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase;
}
.fb-prompt__chev { margin-left: auto; transition: transform 160ms ease; }
.fb-prompt__chev.is-open { transform: rotate(180deg); }
.fb-prompt__text { margin: 0; padding: 0 10px 10px; font-size: 12px; line-height: 1.5; color: #4A4A55; }
.fb-prompt__edit {
  width: 100%; border: none; border-top: 1px solid #E4DEFF; resize: vertical; outline: none;
  padding: 8px 10px; font-size: 12px; line-height: 1.5; color: #4A4A55; background: transparent;
  min-height: 64px; font-family: inherit;
}

.fb-image {
  position: relative; margin: 10px 12px 0; aspect-ratio: 4/5; border-radius: 10px;
  overflow: hidden; background: #F1F1F1; border: 1px solid #E3E3E3;
}
.fb-image__btn { display: block; width: 100%; height: 100%; padding: 0; border: none; background: none; cursor: zoom-in; }
.fb-image__btn img { width: 100%; height: 100%; object-fit: cover; display: block; }
.fb-image__placeholder, .fb-image__loading {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 8px; color: #9A9A9A; font-size: 12px;
}
.fb-spinner { width: 22px; height: 22px; border-radius: 50%; border: 2.5px solid #E4DEFF; border-top-color: #8051FF; animation: fb-spin 0.8s linear infinite; }
@keyframes fb-spin { to { transform: rotate(360deg); } }

.fb-variants { display: flex; gap: 6px; flex-wrap: wrap; margin: 10px 12px 0; }
.fb-thumb { width: 40px; height: 40px; padding: 0; border-radius: 7px; overflow: hidden; border: 2px solid transparent; cursor: pointer; background: #F1F1F1; }
.fb-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.fb-thumb.is-selected { border-color: #8051FF; }

.fb-actions { display: flex; gap: 8px; margin: 10px 12px 0; }
.fb-actions > * { flex: 1; }
.fb-gallery-wrap { margin: 8px 12px 0; }
.fb-sample-note { margin: 8px 12px 0; font-size: 11px; line-height: 1.4; color: #8A6116; }

/* Bottom toolbar is always pinned above every card (high z-index). */
.fb-toolbar {
  position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 40;
  display: flex; align-items: center; gap: 4px; padding: 6px;
  background: #FFFFFF; border: 1px solid #E3E3E3; border-radius: 14px;
  box-shadow: 0 12px 28px -10px rgba(26,26,26,0.30);
}
.fb-tool {
  display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 14px;
  border: none; background: transparent; border-radius: 10px; cursor: pointer;
  font-size: 13px; font-weight: 600; color: #303030;
}
.fb-tool:hover { background: #F4F4F5; }
.fb-tool--magic { color: #5700D1; background: #F4EEFF; }
.fb-tool--magic:hover { background: #ECE2FF; }

/* Zoom control, bottom-left. */
.fb-zoom {
  position: absolute; left: 20px; bottom: 20px; z-index: 40;
  display: flex; align-items: center; gap: 2px; padding: 4px;
  background: #FFFFFF; border: 1px solid #E3E3E3; border-radius: 10px;
  box-shadow: 0 8px 20px -12px rgba(26,26,26,0.30);
}
.fb-zoom button {
  height: 28px; min-width: 28px; padding: 0 6px; border: none; background: transparent;
  border-radius: 7px; cursor: pointer; color: #303030;
  display: inline-flex; align-items: center; justify-content: center;
}
.fb-zoom button:hover { background: #F4F4F5; }
.fb-zoom__val { font-size: 12px; font-weight: 600; color: #616161; min-width: 46px; }

.fb-status { position: absolute; left: 20px; bottom: 62px; margin: 0; font-size: 12px; color: #8A8A8A; z-index: 40; }

.fb-lightbox {
  position: fixed; inset: 0; z-index: 80; display: flex; align-items: center; justify-content: center;
  background: rgba(8,9,12,0.82); padding: 32px; cursor: zoom-out; animation: fb-fade 160ms ease;
}
.fb-lightbox img { max-width: 90vw; max-height: 88vh; border-radius: 10px; cursor: default; box-shadow: 0 20px 60px rgba(0,0,0,0.5); }
.fb-lightbox__close {
  position: absolute; top: 20px; right: 20px; width: 40px; height: 40px; border-radius: 50%;
  border: none; background: rgba(255,255,255,0.12); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
}
.fb-lightbox__close:hover { background: rgba(255,255,255,0.22); }
@keyframes fb-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .fb-spinner { animation: none; }
  .fb-lightbox { animation: none; }
}
`;

export default ProductMoodBoardSurface;
