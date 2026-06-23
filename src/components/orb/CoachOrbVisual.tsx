import { Canvas } from '@react-three/fiber';
import { OrbMesh, DEFAULT_PALETTE, type OrbState, type Palette } from './orbCore';

// Just the orb visual (shader sphere + CSS bloom + contact shadow), sized to
// fit anywhere. Used in the coach panel header and the takeover overlay.
export const CoachOrbVisual = ({
  size = 96,
  state = 'speaking',
  palette = DEFAULT_PALETTE,
  shadow = false,
}: {
  size?: number;
  state?: OrbState;
  palette?: Palette;
  shadow?: boolean;
}) => {
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <Canvas
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
        camera={{ position: [0, 0, 3.1], fov: 42 }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.6} />
        <OrbMesh state={state} palette={palette} speed={1} />
      </Canvas>

      {/* additive bloom */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: size * 0.82,
            height: size * 0.82,
            borderRadius: '50%',
            filter: 'blur(22px)',
            opacity: state === 'speaking' ? 0.9 : state === 'listening' ? 0.65 : 0.45,
            background:
              'radial-gradient(circle, rgba(0,91,211,0.5) 0%, rgba(197,208,255,0.26) 42%, rgba(0,91,211,0) 70%)',
          }}
        />
      </div>

      {shadow ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            bottom: -size * 0.07,
            width: size * 0.62,
            height: size * 0.1,
            transform: 'translateX(-50%)',
            borderRadius: '50%',
            filter: 'blur(12px)',
            background: 'radial-gradient(ellipse at center, rgba(26,26,26,0.07) 0%, rgba(26,26,26,0) 72%)',
            pointerEvents: 'none',
          }}
        />
      ) : null}
    </div>
  );
};

export default CoachOrbVisual;
