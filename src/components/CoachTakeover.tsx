import { useEffect, useState } from 'react';
import { MousePointer2 } from 'lucide-react';
import { LazyOrb } from './orb/LazyOrb';
import { useAppActions, productCoverImage } from '@/store/store';
import { playChime, playClick, playPop, playStart, primeAudio } from '@/lib/sound';

// "Agentic takeover": the advisor leaves its corner and drives the catalog
// itself. A soft glowing border frames the screen, the orb docks top-right and
// narrates, and an animated cursor flies to each flagged product's Analyze
// button, "clicks", queues its shots, and generates a fresh hero image.
//
// The cursor targets the REAL on-screen position of each Analyze button
// (`[data-analyze-id]`), but the work is driven through the store so it stays
// reliable regardless of layout.

export interface TakeoverTarget {
  id: string;
  name: string;
}

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

export const CoachTakeover = ({
  targets,
  onDone,
}: {
  targets: TakeoverTarget[];
  onDone: (summary: { products: number; shots: number }) => void;
}) => {
  const { analyzeProduct, addAllShots, applyCoachHero } = useAppActions();
  const [cursor, setCursor] = useState({ x: window.innerWidth - 120, y: 96 });
  const [clicking, setClicking] = useState(false);
  const [caption, setCaption] = useState('Taking over…');
  const [progress, setProgress] = useState(0);

  // Run the takeover sequence on mount. Each effect invocation owns its own
  // `cancelled` flag, so React StrictMode's mount→unmount→mount in dev simply
  // cancels the first run and lets the second complete (no ref guard, which
  // would strand the cancelled first run and freeze the takeover).
  useEffect(() => {
    let cancelled = false;

    const moveTo = (x: number, y: number) => !cancelled && setCursor({ x, y });

    // Generate a fresh hero for the listing (real fal.ai when deployed; a clean
    // on-brand cosmetic image as the local/dev fallback).
    const generateHero = async (t: TakeoverTarget): Promise<string> => {
      const prompt = `Front-facing studio hero shot of ${t.name} on a seamless soft-white background, soft diffused lighting, subtle reflection, centered composition, photorealistic, high resolution, e-commerce product photography.`;
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt }),
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data?.url === 'string') return data.url;
        }
      } catch {
        /* fall through to placeholder */
      }
      return productCoverImage(t.id);
    };

    const run = async () => {
      playStart();
      await sleep(700);
      let shotsQueued = 0;

      for (let i = 0; i < targets.length; i++) {
        if (cancelled) return;
        const t = targets[i];
        setCaption(`Reviewing ${t.name}…`);

        const el = document.querySelector(`[data-analyze-id="${t.id}"]`) as HTMLElement | null;
        if (el) {
          // Scroll the button into view first, THEN measure — reading the rect
          // before the smooth scroll settles is what made the cursor miss.
          el.scrollIntoView({ block: 'center', behavior: 'smooth' });
          await sleep(550);
          if (cancelled) return;
          const r = el.getBoundingClientRect();
          moveTo(r.left + r.width / 2, r.top + r.height / 2);
          await sleep(800); // cursor glides to the now-correct spot
          setClicking(true);
          playClick();
          el.style.outline = '2px solid #8051FF';
          el.style.outlineOffset = '2px';
          el.style.borderRadius = '8px';
          await sleep(260);
          setClicking(false);
          el.style.outline = '';
        } else {
          await sleep(400);
        }

        setCaption(`Analyzing photos for ${t.name}…`);
        await analyzeProduct(t.id);
        await sleep(900);

        setCaption(`Queuing the missing shots…`);
        addAllShots(t.id);
        shotsQueued += 4; // recommended plans are ~4 shots
        await sleep(550);

        setCaption(`Generating a new hero image for ${t.name}…`);
        const heroUrl = await generateHero(t);
        if (cancelled) return;
        applyCoachHero(t.id, heroUrl); // fills gallery to target → product flips green
        playPop();
        setProgress(Math.round(((i + 1) / targets.length) * 100));
        await sleep(700);
      }

      if (cancelled) return;
      setCaption(`Done — ${targets.length} listings fixed with fresh photos, ${shotsQueued} shots queued.`);
      moveTo(window.innerWidth - 120, 96);
      playChime();
      await sleep(1700);
      if (!cancelled) onDone({ products: targets.length, shots: shotsQueued });
    };

    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape hatch — never leave the merchant trapped behind the click-shield.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone({ products: 0, shots: 0 });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  return (
    <div className="cto" aria-live="polite">
      <style>{styles}</style>

      {/* Soft orb-colored outer glow filling the screen edges (click-through). */}
      <div className="cto__frame" aria-hidden="true" />
      {/* Click shield so the user just watches. */}
      <div className="cto__shield" />

      {/* Orb docked top-right, narrating. */}
      <div className="cto__dock">
        <LazyOrb size={84} state="speaking" />
        <div className="cto__bubble">
          <span className="cto__eyebrow">AI PRODUCT ADVISOR · WORKING</span>
          <span className="cto__caption">{caption}</span>
          <span className="cto__bar">
            <span className="cto__bar-fill" style={{ width: `${progress}%` }} />
          </span>
        </div>
      </div>

      {/* The agent cursor. */}
      <div className={`cto__cursor${clicking ? ' is-click' : ''}`} style={{ left: cursor.x, top: cursor.y }}>
        <MousePointer2 size={22} color="#2A2150" fill="#FFFFFF" strokeWidth={1.5} />
        {clicking ? <span className="cto__ring" aria-hidden="true" /> : null}
        <span className="cto__label">Advisor</span>
      </div>
    </div>
  );
};

// Advisor accent (matches the orb shader: azure → lilac → pale).
const LILAC = '#8051FF';

const styles = `
.cto { position: fixed; inset: 0; z-index: 90; pointer-events: none; }

/* Soft orb-colored light bleeding inward from the screen edges — no hard line. */
.cto__frame {
  position: absolute; inset: 0;
  border-radius: 16px;
  box-shadow:
    inset 0 0 0 1.5px rgba(197,208,255,0.40),
    inset 0 0 60px 6px rgba(148,116,255,0.30),
    inset 0 0 150px 26px rgba(0,91,211,0.16);
  animation: cto-glow 3s ease-in-out infinite;
}
.cto__shield { position: absolute; inset: 0; pointer-events: auto; cursor: not-allowed; background: transparent; }

.cto__dock {
  position: absolute; top: 18px; right: 22px;
  display: flex; align-items: center; gap: 12px;
  pointer-events: none;
}
.cto__bubble {
  display: flex; flex-direction: column; gap: 5px;
  max-width: 280px; padding: 10px 14px;
  background: rgba(255,255,255,0.92); backdrop-filter: blur(8px);
  border: 1px solid #E4DEFF; border-radius: 14px;
  box-shadow: 0 12px 30px -12px rgba(60,40,140,0.35);
}
.cto__eyebrow { font-size: 10px; font-weight: 700; letter-spacing: 0.4px; color: #5700D1; }
.cto__caption { font-size: 13px; font-weight: 600; color: #1A1A1A; line-height: 1.3; }
.cto__bar { height: 4px; border-radius: 999px; background: #ECE7FA; overflow: hidden; }
.cto__bar-fill { display: block; height: 100%; background: linear-gradient(90deg, #005BD3, ${LILAC}); border-radius: 999px; transition: width 500ms ease; }

.cto__cursor {
  position: absolute; z-index: 92;
  transform: translate(-3px, -3px);
  transition: left 800ms cubic-bezier(0.4, 0.1, 0.2, 1), top 800ms cubic-bezier(0.4, 0.1, 0.2, 1);
  filter: drop-shadow(0 2px 5px rgba(42,33,80,0.35));
}
.cto__cursor.is-click { transition-duration: 120ms; transform: translate(-3px, -3px) scale(0.86); }
.cto__label {
  position: absolute; left: 18px; top: 16px;
  padding: 2px 7px; border-radius: 6px;
  background: ${LILAC}; color: #FFFFFF;
  font-size: 10px; font-weight: 700; white-space: nowrap;
}
.cto__ring {
  position: absolute; left: 0; top: 0; width: 28px; height: 28px;
  border-radius: 50%; border: 2px solid ${LILAC};
  transform: translate(-3px, -3px);
  animation: cto-click 360ms ease-out;
}

@keyframes cto-glow {
  0%, 100% { box-shadow: inset 0 0 0 1.5px rgba(197,208,255,0.32), inset 0 0 50px 5px rgba(148,116,255,0.22), inset 0 0 130px 22px rgba(0,91,211,0.12); }
  50% { box-shadow: inset 0 0 0 1.5px rgba(197,208,255,0.50), inset 0 0 72px 8px rgba(148,116,255,0.38), inset 0 0 170px 30px rgba(0,91,211,0.22); }
}
@keyframes cto-click {
  from { opacity: 0.9; transform: translate(-3px, -3px) scale(0.6); }
  to { opacity: 0; transform: translate(-3px, -3px) scale(1.7); }
}
@media (prefers-reduced-motion: reduce) {
  .cto__frame { animation: none; }
  .cto__cursor { transition-duration: 300ms; }
}
`;

export default CoachTakeover;
