import { lazy, Suspense } from 'react';
import type { OrbState, Palette } from './orbCore';

// Lazy wrapper so three.js + the shader only load when the coach is actually
// engaged (panel open or takeover running), keeping the initial admin bundle
// light. Renders a soft gradient placeholder while the chunk loads.
const CoachOrbVisual = lazy(() => import('./CoachOrbVisual'));

export const LazyOrb = ({
  size = 96,
  state = 'speaking',
  palette,
  shadow,
}: {
  size?: number;
  state?: OrbState;
  palette?: Palette;
  shadow?: boolean;
}) => (
  <Suspense
    fallback={
      <div
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background:
            'radial-gradient(circle at 38% 30%, #FFFFFF 0%, #EAF0FF 24%, #B7C2F5 60%, #6E73C8 100%)',
        }}
      />
    }
  >
    <CoachOrbVisual size={size} state={state} palette={palette} shadow={shadow} />
  </Suspense>
);

export default LazyOrb;
