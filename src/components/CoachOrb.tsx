// The AI Product Coach entry point: a floating, breathing orb (the "bulb")
// anchored bottom-right of the admin. It is the PRIMARY way merchants reach the
// coach. When the coach has insights it pulses and shows a count badge.
//
// NOTE: this is a CSS placeholder for the real WebGL/shader bulb. To drop in
// the shader, replace the `.orb__core` element with the shader canvas and keep
// the wrapper/badge/animation around it.

interface CoachOrbProps {
  insightCount: number;
  active: boolean; // panel currently open
  onClick: () => void;
}

export const CoachOrb = ({ insightCount, active, onClick }: CoachOrbProps) => {
  const hasInsights = insightCount > 0;
  return (
    <>
      <style>{orbStyles}</style>
      <button
        type="button"
        className={`orb${hasInsights ? ' orb--alert' : ''}${active ? ' orb--active' : ''}`}
        onClick={onClick}
        aria-label={
          hasInsights
            ? `AI Product Advisor — ${insightCount} product${insightCount === 1 ? '' : 's'} need attention`
            : 'AI Product Advisor'
        }
        aria-expanded={active}
      >
        {hasInsights ? <span className="orb__ring" aria-hidden="true" /> : null}
        {/* --- shader seam: swap this element for the WebGL canvas --- */}
        <span className="orb__core" aria-hidden="true">
          <span className="orb__glint" />
        </span>
        {hasInsights ? <span className="orb__badge">{insightCount}</span> : null}
      </button>
    </>
  );
};

const orbStyles = `
.orb {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 70;
  width: 64px;
  height: 64px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  display: grid;
  place-items: center;
  filter: drop-shadow(0 8px 24px rgba(86, 80, 209, 0.35));
  transition: transform 180ms cubic-bezier(0.25, 0.1, 0.25, 1);
}
.orb:hover { transform: scale(1.06); }
.orb:active { transform: scale(0.97); }
.orb:focus-visible { outline: 3px solid #005BD3; outline-offset: 3px; }

.orb__core {
  position: relative;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background:
    radial-gradient(circle at 38% 30%, #FFFFFF 0%, #EAF0FF 22%, #B7C2F5 55%, #6E73C8 78%, #4B4F9E 100%);
  box-shadow: inset 0 -6px 14px rgba(46, 43, 110, 0.45), inset 0 4px 10px rgba(255, 255, 255, 0.6);
  animation: orb-breathe 4.2s ease-in-out infinite;
}
.orb__glint {
  position: absolute;
  top: 22%;
  left: 30%;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 70%);
  filter: blur(1px);
}
.orb--active .orb__core { animation-duration: 2.4s; }

.orb__ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(128, 81, 255, 0.55);
  animation: orb-pulse 2.2s ease-out infinite;
}

.orb__badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 999px;
  background: #8051FF;
  color: #FFFFFF;
  font-size: 11px;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
  border: 2px solid #FFFFFF;
  box-shadow: 0 1px 3px rgba(0,0,0,0.25);
}

@keyframes orb-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}
@keyframes orb-pulse {
  0% { transform: scale(1); opacity: 0.7; }
  100% { transform: scale(1.7); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .orb__core { animation: none; }
  .orb__ring { animation: none; opacity: 0.5; }
}
`;

export default CoachOrb;
