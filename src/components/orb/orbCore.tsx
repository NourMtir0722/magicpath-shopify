import * as React from 'react';
import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Extracted from the VoiceOrb shader so the coach can reuse just the orb visual
// (no demo controls). The orb is driven by a synthetic audio fallback when no
// real audio source is attached, which is exactly what we want for the coach.

export type OrbState = 'idle' | 'listening' | 'speaking';

export interface Palette {
  sky: string;
  azure: string;
  accent: string;
  pale: string;
  iridCyan: string;
  iridLilac: string;
  peach: string;
  gold: string;
}

export const DEFAULT_PALETTE: Palette = {
  sky: '#91D0FF',
  azure: '#005BD3',
  accent: '#002E6A',
  pale: '#EAF4FF',
  iridCyan: '#C5D0FF',
  iridLilac: '#9474FF',
  peach: '#FFD6A4',
  gold: '#FFEB78',
};

const toVec3 = (hex: string): THREE.Color => new THREE.Color(hex);

interface AudioLevels {
  amplitude: number;
  low: number;
  mid: number;
  high: number;
}

// Synthetic-only driver (no real audio attached). Produces a gentle, organic
// "speaking" cadence the shader reacts to — peaks ease in and out.
class AudioDriver {
  private smooth: AudioLevels = { amplitude: 0, low: 0, mid: 0, high: 0 };

  read(time: number, intensity: number): AudioLevels {
    const speak = intensity;
    const syl = Math.pow(Math.max(0, Math.sin(time * 2.6)), 2) * 0.45;
    const syl2 = Math.pow(Math.max(0, Math.sin(time * 4.1 + 1.7)), 3) * 0.3;
    const breath = (Math.sin(time * 0.55) * 0.5 + 0.5) * 0.3 + 0.1;
    const noise = (Math.sin(time * 9.0) * Math.sin(time * 2.0) * 0.5 + 0.5) * 0.2;
    const amp = breath * (0.4 + 0.6 * intensity) + (syl + syl2) * speak;
    const target: AudioLevels = {
      amplitude: amp,
      low: breath * (0.6 + 0.4 * intensity) + syl * speak * 0.7,
      mid: (syl2 + noise * 0.3) * (0.4 + 0.6 * speak) + breath * 0.25,
      high: (noise + syl2 * 0.5) * (0.3 + 0.7 * speak) + 0.05,
    };
    const ease = 0.06;
    this.smooth.amplitude += (target.amplitude - this.smooth.amplitude) * ease;
    this.smooth.low += (target.low - this.smooth.low) * ease;
    this.smooth.mid += (target.mid - this.smooth.mid) * ease;
    this.smooth.high += (target.high - this.smooth.high) * ease;
    return this.smooth;
  }
}

const VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uAmplitude;
uniform float uLow;
uniform float uDisplace;
varying vec3 vNormal;
varying vec3 vPos;
varying vec3 vViewDir;
varying float vNoise;
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(
        i.z+vec4(0.0,i1.z,i2.z,1.0))
      + i.y+vec4(0.0,i1.y,i2.y,1.0))
      + i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
void main(){
  vNormal=normalize(normalMatrix*normal);
  float t=uTime*0.12;
  float n=snoise(position*0.9+vec3(t*0.5,t,t*0.3));
  vNoise=n;
  float disp=n*uDisplace*(0.02+uAmplitude*0.08)+uLow*0.012;
  vec3 displaced=position+normal*disp;
  vec4 mv=modelViewMatrix*vec4(displaced,1.0);
  vViewDir=normalize(-mv.xyz);
  vPos=displaced;
  gl_Position=projectionMatrix*mv;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uAmplitude;
uniform float uLow;
uniform float uHigh;
uniform float uMid;
uniform float uBurst;
uniform vec3 uSky;
uniform vec3 uAzure;
uniform vec3 uAccent;
uniform vec3 uPale;
uniform vec3 uIridCyan;
uniform vec3 uIridLilac;
uniform vec3 uPeach;
uniform vec3 uGold;
varying vec3 vNormal;
varying vec3 vPos;
varying vec3 vViewDir;
varying float vNoise;
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(
        i.z+vec4(0.0,i1.z,i2.z,1.0))
      + i.y+vec4(0.0,i1.y,i2.y,1.0))
      + i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
vec3 rotateY(vec3 p, float a){ float s=sin(a), c=cos(a); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }
void main(){
  vec3 N=normalize(vNormal);
  vec3 V=normalize(vViewDir);
  float fres=pow(1.0-clamp(dot(N,V),0.0,1.0),2.6);
  float facing=clamp(dot(N,V),0.0,1.0);
  float spin = uTime * 0.07;
  vec3 sp = rotateY(vPos, spin);
  float warp = snoise(sp * 0.8 + vec3(uTime * 0.04, uTime * 0.03, 0.0)) * 0.45;
  float bandCoord = sp.y * 1.6 + sp.x * 0.7 + warp + uTime * 0.05;
  float bands = 0.5 + 0.5 * sin(bandCoord * 1.7);
  bands = smoothstep(0.18, 0.82, bands);
  float band2 = 0.5 + 0.5 * sin(bandCoord * 0.9 - uTime * 0.03);
  band2 = smoothstep(0.25, 0.85, band2);
  float coreDist=length(vPos)*0.9;
  float core=smoothstep(1.0,0.0,coreDist);
  core=pow(core,1.6)*(0.45+uLow*1.0+uAmplitude*0.6);
  float ang=atan(vPos.y,vPos.x)+spin;
  float rays=0.5+0.5*sin(ang*12.0);
  rays=pow(rays,4.0)*core*(0.3+uHigh*1.6+uBurst*1.8);
  vec3 ground = mix(uSky, uPale, smoothstep(0.0, 1.1, coreDist));
  vec3 bandCol = mix(uAccent, uAzure, band2);
  vec3 base = mix(ground, bandCol, bands * (0.62 + uMid * 0.2));
  base = mix(base, uPale, fres * 0.6);
  base += mix(uPale, uAzure, 0.25) * core * 0.85;
  base += mix(uAzure, uPale, 0.55) * rays;
  float iridT = fres * 3.2 + bands * 1.5 + uTime * 0.18 + uHigh * 1.5;
  vec3 irid = mix(uIridCyan, uIridLilac, 0.5 + 0.5 * sin(iridT));
  base += irid * fres * (0.5 + uHigh * 0.9 + uBurst * 0.5);
  vec3 warmDir = normalize(vec3(0.7, -0.65, 0.4));
  float warm = pow(clamp(dot(N, warmDir), 0.0, 1.0), 2.0) * fres;
  base += mix(uPeach, uGold, 0.5) * warm * (0.55 + uBurst * 0.4);
  vec3 L = normalize(vec3(-0.4, 0.8, 0.7));
  vec3 H = normalize(L + V);
  float spec = pow(clamp(dot(N, H), 0.0, 1.0), 40.0) * 0.4;
  base += vec3(spec);
  base *= 0.82 + 0.18 * facing;
  float alpha = clamp(0.58 + facing * 0.55 + fres * 0.45 + core * 0.35, 0.0, 1.0);
  gl_FragColor = vec4(base, alpha);
}
`;

interface OrbMeshProps {
  state: OrbState;
  palette?: Palette;
  speed?: number;
}

export const OrbMesh: React.FC<OrbMeshProps> = ({ state, palette = DEFAULT_PALETTE, speed = 1 }) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const driverRef = useRef<AudioDriver>(new AudioDriver());
  const { invalidate } = useThree();

  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const animTimeRef = useRef(0);
  const targets = useRef({ displace: 0.4, scale: 1, intensity: 0.2, burst: 0 });
  const current = useRef({ displace: 0.4, scale: 1, intensity: 0.2, burst: 0 });

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmplitude: { value: 0 },
      uLow: { value: 0 },
      uMid: { value: 0 },
      uHigh: { value: 0 },
      uBurst: { value: 0 },
      uDisplace: { value: 0.4 },
      uSky: { value: toVec3(palette.sky) },
      uAzure: { value: toVec3(palette.azure) },
      uAccent: { value: toVec3(palette.accent) },
      uPale: { value: toVec3(palette.pale) },
      uIridCyan: { value: toVec3(palette.iridCyan) },
      uIridLilac: { value: toVec3(palette.iridLilac) },
      uPeach: { value: toVec3(palette.peach) },
      uGold: { value: toVec3(palette.gold) },
    }),
    [palette],
  );

  useEffect(() => {
    if (state === 'idle') targets.current = { displace: 0.4, scale: 1.0, intensity: 0.18, burst: 0.03 };
    else if (state === 'listening') targets.current = { displace: 0.5, scale: 1.02, intensity: 0.35, burst: 0.12 };
    else targets.current = { displace: 0.7, scale: 1.04, intensity: 0.9, burst: 1.0 };
  }, [state]);

  useFrame((_s, delta) => {
    const mat = matRef.current;
    const mesh = meshRef.current;
    if (!mat || !mesh) return;
    const spd = speedRef.current;
    animTimeRef.current += delta * spd;
    const time = animTimeRef.current;
    const scaledDelta = delta * spd;
    const k = 1 - Math.pow(0.02, delta);
    const c = current.current;
    const tgt = targets.current;
    c.displace += (tgt.displace - c.displace) * k;
    c.scale += (tgt.scale - c.scale) * k;
    c.intensity += (tgt.intensity - c.intensity) * k;
    c.burst += (tgt.burst - c.burst) * k;
    const levels = driverRef.current.read(time, c.intensity);
    const u = mat.uniforms;
    u.uTime.value = time;
    u.uDisplace.value = c.displace;
    u.uAmplitude.value = levels.amplitude;
    u.uLow.value = levels.low;
    u.uMid.value = levels.mid;
    u.uHigh.value = levels.high;
    u.uBurst.value = c.burst * (0.5 + levels.high * 1.2 + levels.amplitude * 0.8);
    const breath = Math.sin(time * 0.62) * 0.5 + 0.5;
    const pulse = c.scale + breath * 0.012 + levels.low * 0.02 + levels.amplitude * 0.02;
    mesh.scale.setScalar(pulse);
    mesh.rotation.y += scaledDelta * 0.02;
    mesh.rotation.x = Math.sin(time * 0.06) * 0.08;
    invalidate();
  });

  return (
    <mesh ref={meshRef}>
      <icosahedronGeometry args={[1, 128]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
};
