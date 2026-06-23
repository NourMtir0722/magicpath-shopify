import React, { useId } from 'react';
type AnalyzerState = 'idle' | 'analyzing' | 'done';
export interface AIGlowAnalyzerProps {
  imageSrc?: string;
  state?: AnalyzerState;
  label?: string;
}
export const AIGlowAnalyzer = ({
  imageSrc,
  state = 'analyzing',
  label = 'Analyzing photos…'
}: AIGlowAnalyzerProps) => {
  const rawId = useId();
  const noiseId = `aig-noise-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const statusText = state === 'done' ? 'Analysis complete' : label;
  return <div className="aiglow-root">
      <div className="aiglow-stage" data-state={state}>
        <div className="aiglow-bloom" aria-hidden="true" />
        <div className="aiglow-frame">
          {imageSrc ? <img src={imageSrc} alt="" className="aiglow-image" draggable={false} /> : <div className="aiglow-placeholder" aria-hidden="true" />}
          <div className="aiglow-surface-wash" aria-hidden="true" />
          <div className="aiglow-vignette" aria-hidden="true" />

          <svg className="aiglow-noise" aria-hidden="true">
            <filter id={noiseId}>
              <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.15 0" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${noiseId})`} />
          </svg>

          <div className="aiglow-label" data-state={state} role="status" aria-live="polite">
            <span style={{
            textShadow: "none",
            background: "linear-gradient(100deg, #303030 0%, #005bd3 50%, #303030 100%)",
            backgroundClip: "text",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            color: "transparent"
          }}>{statusText}</span>
          </div>
        </div>
      </div>

      <style>{`
        .aiglow-root {
          position: relative;
          width: 100%;
          height: 100%;
          min-height: 420px;
          background: #F1F1F1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 32px;
          font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', system-ui, sans-serif;
          color: #303030;
          padding: 32px;
          box-sizing: border-box;
          overflow: hidden;
        }

        .aiglow-stage {
          position: relative;
          width: clamp(220px, 48vmin, 380px);
          aspect-ratio: 1 / 1;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .aiglow-bloom {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 140%;
          height: 140%;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          pointer-events: none;
          z-index: 0;
          opacity: 0;
          background:
            radial-gradient(circle at 50% 50%, rgba(0, 91, 211, 0.28) 0%, rgba(100, 150, 255, 0.18) 40%, transparent 72%);
          filter: blur(52px);
          will-change: opacity, transform;
        }

        .aiglow-frame {
          position: relative;
          width: 78%;
          aspect-ratio: 1 / 1;
          border-radius: 28%;
          overflow: hidden;
          background: #FFFFFF;
          isolation: isolate;
          border: 1.5px solid rgba(200, 200, 210, 0.9);
          box-shadow:
            inset 0 0 24px 8px rgba(0, 91, 211, 0.38),
            inset 0 0 8px 2px rgba(120, 160, 255, 0.55),
            inset 0 1px 0 rgba(255, 255, 255, 0.7),
            inset 0 -1px 0 rgba(0, 0, 0, 0.08),
            0 0 0 2px rgba(180, 200, 255, 0.35),
            0 0 40px 12px rgba(0, 91, 211, 0.22),
            0 0 80px 20px rgba(0, 91, 211, 0.12),
            0 4px 6px -2px rgba(26, 26, 26, 0.12);
          z-index: 1;
          transform: translateZ(0);
        }
        .aiglow-image {
          position: relative;
          z-index: 1;
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          filter: brightness(0.92) saturate(0.95);
          user-select: none;
        }
        .aiglow-placeholder {
          position: relative;
          z-index: 1;
          width: 100%;
          height: 100%;
          background:
            radial-gradient(ellipse at 50% 44%, rgba(0, 91, 211, 0.06), transparent 62%),
            #F7F7F7;
        }
        .aiglow-surface-wash {
          position: absolute;
          inset: -18%;
          z-index: 2;
          border-radius: inherit;
          pointer-events: none;
          opacity: 0;
          background:
            radial-gradient(ellipse at 12% 68%, rgba(0, 148, 213, 0.46) 0%, rgba(0, 148, 213, 0.20) 18%, transparent 42%),
            radial-gradient(ellipse at 78% 24%, rgba(128, 81, 255, 0.44) 0%, rgba(0, 91, 211, 0.24) 22%, transparent 46%),
            radial-gradient(ellipse at 82% 78%, rgba(0, 91, 211, 0.38) 0%, rgba(100, 150, 255, 0.18) 24%, transparent 48%),
            linear-gradient(112deg, transparent 8%, rgba(128, 81, 255, 0.30) 32%, rgba(0, 148, 213, 0.28) 54%, rgba(0, 91, 211, 0.22) 76%, transparent 94%);
          filter: blur(20px) saturate(1.05) brightness(1.08);
          mix-blend-mode: multiply;
          transform: translate3d(-24%, 12%, 0) scale(1.18) rotate(-8deg);
          transition: opacity 520ms ease, filter 520ms ease;
          will-change: transform, opacity, filter;
        }
        .aiglow-vignette {
          position: absolute;
          inset: 0;
          z-index: 4;
          border-radius: inherit;
          pointer-events: none;
          box-shadow:
            inset 0 0 30px rgba(0, 0, 0, 0.04),
            inset 0 0 0 1px rgba(0, 0, 0, 0.06);
        }

        .aiglow-noise {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0;
          mix-blend-mode: multiply;
          z-index: 3;
        }

        .aiglow-stage[data-state='analyzing'] .aiglow-bloom {
          animation: aiglow-bloom-pulse 2s ease-in-out infinite alternate;
        }
        .aiglow-stage[data-state='analyzing'] .aiglow-surface-wash {
          opacity: 0.88;
          animation: aiglow-surface-sweep 2.2s ease-in-out infinite;
        }
        .aiglow-stage[data-state='analyzing'] .aiglow-noise {
          opacity: 0.1;
          animation: aiglow-noise-shift 1.4s steps(2, end) infinite;
        }

        .aiglow-stage[data-state='done'] .aiglow-surface-wash {
          animation: aiglow-resolve-pass 0.95s ease-out forwards;
        }

        .aiglow-label {
          position: absolute;
          left: 50%;
          top: 50%;
          z-index: 5;
          transform: translate(-50%, -50%);
          font-size: 13px;
          letter-spacing: 0.01em;
          font-weight: 550;
          color: #1A1A1A;
          padding: 0 10px;
          line-height: 1.2;
          white-space: nowrap;
          opacity: 0;
          transition: opacity 220ms ease;
          text-shadow: 0 1px 6px rgba(0, 91, 211, 0.5), 0 1px 4px rgba(255, 255, 255, 0.85);
        }
        .aiglow-label[data-state='analyzing'],
        .aiglow-label[data-state='done'] {
          opacity: 1;
        }
        .aiglow-label[data-state='analyzing'] span {
          background: linear-gradient(
            100deg,
            #303030 0%,
            #303030 38%,
            #005BD3 50%,
            #303030 62%,
            #303030 100%
          );
          background-size: 220% 100%;
          background-repeat: no-repeat;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: aiglow-shimmer 2.6s linear infinite;
        }
        .aiglow-label[data-state='done'] {
          color: #1A1A1A;
        }

        @keyframes aiglow-bloom-pulse {
          0%   { opacity: 0.65; transform: translate(-50%, -50%) scale(0.96); }
          100% { opacity: 1.0; transform: translate(-50%, -50%) scale(1.06); }
        }
        @keyframes aiglow-surface-sweep {
          0% {
            transform: translate3d(-24%, 12%, 0) scale(1.18) rotate(-8deg);
            filter: blur(20px) saturate(0.78) brightness(0.98);
          }
          44% {
            transform: translate3d(8%, -11%, 0) scale(1.24) rotate(8deg);
            filter: blur(23px) saturate(0.9) brightness(1.14);
          }
          100% {
            transform: translate3d(24%, 12%, 0) scale(1.18) rotate(18deg);
            filter: blur(20px) saturate(0.78) brightness(0.98);
          }
        }
        @keyframes aiglow-resolve-pass {
          0% {
            opacity: 0.66;
            transform: translate3d(-28%, 8%, 0) scale(1.2) rotate(-10deg);
            filter: blur(18px) saturate(0.78) brightness(1.02);
          }
          38% {
            opacity: 0.76;
            transform: translate3d(10%, -4%, 0) scale(1.18) rotate(4deg);
            filter: blur(16px) saturate(0.72) brightness(1.18);
          }
          100% {
            opacity: 0;
            transform: translate3d(34%, -12%, 0) scale(1.12) rotate(12deg);
            filter: blur(22px) saturate(0.64) brightness(1);
          }
        }
        @keyframes aiglow-noise-shift {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-3px, 2px, 0); }
        }
        @keyframes aiglow-shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -100% 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .aiglow-surface-wash,
          .aiglow-noise,
          .aiglow-bloom { animation: none !important; }
          .aiglow-stage[data-state='analyzing'] .aiglow-bloom { opacity: 0.85; }
          .aiglow-stage[data-state='analyzing'] .aiglow-surface-wash {
            opacity: 0.7;
            transform: translate3d(0, 0, 0) scale(1.08);
            filter: blur(20px) saturate(1.0);
          }
          .aiglow-stage[data-state='analyzing'] .aiglow-noise { opacity: 0.08; }
          .aiglow-label[data-state='analyzing'] span {
            animation: none !important;
            background: none;
            -webkit-background-clip: initial;
            background-clip: initial;
            color: #1A1A1A;
          }
        }
      `}</style>
    </div>;
};
export default AIGlowAnalyzer;