import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { ChevronLeft, ChevronRight, ArrowDownRight, Check, Copy, X } from 'lucide-react';
import { READING_VORTEX_ITEMS, ReadingVortexItem } from '../data/readingVortexData';
import { drawVortexCardCanvas } from './readingVortexArt';

interface ReadingVortexHeroProps {
  onJumpToSection: (sectionId: string) => void;
}

const THEME_STORAGE_KEY = 'dvt-habits-theme';
const N_CARDS = READING_VORTEX_ITEMS.length; // 14

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

// Format count-up numbers preserving prefix, decimals, and suffix (e.g., "-68%", "+29", "78.4%", "7.300")
function formatAnimatedStat(template: string, progress: number): string {
  const match = template.match(/^([^\d\-]*)(-?)([\d.,]+)(.*)$/);
  if (!match) return template;
  const [, prefix, sign, numRaw, suffix] = match;
  // Detect thousands dot vs decimal dot
  const isThousands = /^\d{1,3}(\.\d{3})+$/.test(numRaw);
  const numericTarget = isThousands
    ? parseFloat(numRaw.replace(/\./g, ''))
    : parseFloat(numRaw.replace(',', '.'));
  if (!Number.isFinite(numericTarget)) return template;

  const current = numericTarget * progress;
  if (isThousands) {
    return `${prefix}${sign}${Math.round(current).toLocaleString('vi-VN')}${suffix}`;
  }
  const decMatch = numRaw.match(/[.,](\d+)$/);
  const decimals = decMatch ? decMatch[1].length : 0;
  const formatted = decimals > 0 ? current.toFixed(decimals) : String(Math.round(current));
  return `${prefix}${sign}${formatted}${suffix}`;
}

const BG_VS = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const BG_FS = `
precision highp float;
varying vec2 vUv;
uniform vec2 uResolution;
uniform vec2 uCorePixel;
uniform vec3 uStage;
uniform vec3 uAccent;
uniform float uSpin;
uniform float uDisp;
uniform float uTravel;
uniform float uOpen;
uniform float uLight;
uniform float uTime;
uniform float uClickPulse;
uniform vec2 uClickPixel;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 pixel = gl_FragCoord.xy;
  vec2 p = (pixel - uCorePixel) / max(1.0, uResolution.y);
  float r = length(p);
  float a = atan(p.y, p.x);

  float aspect = uResolution.x / max(1.0, uResolution.y);
  float vignette = smoothstep(1.3, 0.15, length((vUv - 0.5) * vec2(aspect, 1.0)));

  float S = uSpin * 2.0 + uDisp * 0.15;
  float r1 = 0.5 + 0.5 * sin(9.0 * a + 2.0 * S);
  float r2 = 0.5 + 0.5 * sin(23.0 * a - 3.0 * S + 1.7);
  float rays = pow(r1 * r2, 3.0) * exp(-2.4 * r) * smoothstep(0.0, 0.14, r);

  float ringWave = 1.0 - abs(fract(log(r + 0.001) * 2.4 - uTravel) - 0.5) * 2.0;
  float rings = pow(clamp(ringWave, 0.0, 1.0), 22.0) * smoothstep(0.06, 0.35, r) * exp(-1.1 * r);

  // Expanding mouse-click ripple wave
  float clickDist = length(pixel - uClickPixel) / max(1.0, uResolution.y);
  float waveRadius = (1.0 - uClickPulse) * 0.55;
  float clickRing = exp(-pow((clickDist - waveRadius) * 28.0, 2.0)) * uClickPulse;
  float clickRing2 = exp(-pow((clickDist - waveRadius * 0.65) * 34.0, 2.0)) * uClickPulse * 0.6;

  float halo = exp(-5.2 * r);
  float core = exp(-260.0 * r * r);
  vec3 tint = mix(vec3(1.0, 0.96, 0.95), uAccent, 0.5);

  vec3 darkCol = uStage * mix(0.5, 1.0, vignette)
    + tint * (halo * 0.26 + rays * 0.15)
    + vec3(1.0) * rings * 0.04
    + vec3(1.0, 0.97, 0.96) * core * 0.72
    + mix(vec3(1.0, 0.92, 0.75), uAccent, 0.45) * (clickRing + clickRing2) * 0.36;
  darkCol *= (1.0 - uOpen * 0.6);

  vec3 lightCol = uStage * mix(0.9, 1.0, vignette);
  lightCol = mix(lightCol, mix(vec3(1.0), uAccent, 0.2), clamp(halo * 0.3 * (1.0 - uOpen * 0.55), 0.0, 1.0));
  lightCol += vec3(1.0) * (rays * 0.09 + core * 0.28) * (1.0 - uOpen * 0.6) - vec3(0.025) * rings * (1.0 - uOpen * 0.5);
  lightCol -= mix(vec3(0.18, 0.22, 0.25), vec3(0.0) + (1.0 - uAccent) * 0.4, 0.5) * (clickRing + clickRing2) * 0.22;
  lightCol = mix(lightCol, vec3(0.955, 0.95, 0.94), uOpen * 0.65);

  vec3 col = mix(darkCol, lightCol, uLight);
  float grainAmp = mix(0.04, 0.028, uLight);
  float grain = (hash12(pixel + fract(uTime) * 100.0) - 0.5) * grainAmp;
  gl_FragColor = vec4(clamp(col + grain, 0.0, 1.0), 1.0);
}
`;

const CARD_VS = `
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const CARD_FS = `
precision highp float;
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

uniform sampler2D uMap;
uniform vec3 uCardColor;
uniform vec3 uStageColor;
uniform vec3 uCorePos;
uniform vec3 uLitColor;
uniform float uAlpha;
uniform float uFog;
uniform float uHover;
uniform float uGlint;

void main() {
  vec2 cardPos = (vUv - 0.5) * vec2(2.5, 1.5625);
  float rad = 0.085;
  vec2 b = vec2(1.25, 0.78125) - rad;
  vec2 q = abs(cardPos) - b;
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  float px = max(fwidth(dist) * 1.2, 0.001);
  float cov = 1.0 - smoothstep(-px, px, dist);
  if (cov < 0.002) discard;

  vec3 baseCol = gl_FrontFacing ? texture2D(uMap, vUv).rgb : uCardColor * 0.58;

  vec3 N = normalize(gl_FrontFacing ? vWorldNormal : -vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float facing = clamp(dot(N, V), 0.0, 1.0);
  vec3 col = baseCol * (0.84 + 0.16 * facing);

  float edgeGlow = smoothstep(-0.05, 0.0, dist);
  float fresnel = pow(1.0 - facing, 3.0);
  float lambert = max(dot(N, normalize(uCorePos - vWorldPos)), 0.0);
  col += uLitColor * (edgeGlow * 0.3 + fresnel * 0.22) * (0.35 + lambert);

  if (uGlint > -0.4 && uGlint < 1.6) {
    float g = vUv.x * 0.85 + vUv.y * 0.4 - uGlint;
    col += uLitColor * 0.2 * exp(-60.0 * g * g);
  }

  col += uHover * 0.035;
  col = mix(col, uStageColor, clamp(uFog, 0.0, 1.0));

  gl_FragColor = vec4(col, cov * uAlpha);
}
`;

export default function ReadingVortexHero({ onJumpToSection }: ReadingVortexHeroProps) {
  const mainRef = useRef<HTMLDivElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const barFillRef = useRef<HTMLDivElement | null>(null);
  const barMobFillRef = useRef<HTMLDivElement | null>(null);
  const followPillRef = useRef<HTMLDivElement | null>(null);
  const casePanelRef = useRef<HTMLDivElement | null>(null);
  const indexListRef = useRef<HTMLDivElement | null>(null);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [activeIdx, setActiveIdx] = useState(0);
  const [hintHidden, setHintHidden] = useState(false);
  const [openCaseIdx, setOpenCaseIdx] = useState<number | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statProgress, setStatProgress] = useState(0);
  const [hoveredTick, setHoveredTick] = useState<number | null>(null);
  const [followState, setFollowState] = useState<{ visible: boolean; brand: string; color: string }>({
    visible: false,
    brand: '',
    color: '#D01C35',
  });
  const [webglFailed, setWebglFailed] = useState(false);
  const [fallbackImages, setFallbackImages] = useState<string[]>([]);

  // Shared mutable state refs for the 60fps Three.js loop
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const openCaseRef = useRef<number | null>(openCaseIdx);
  openCaseRef.current = openCaseIdx;
  const indexOpenRef = useRef(indexOpen);
  indexOpenRef.current = indexOpen;
  const jumpRef = useRef(onJumpToSection);
  jumpRef.current = onJumpToSection;

  const flightHooksRef = useRef<{
    scrollToCard: (idx: number, instant?: boolean) => void;
    openCard: (idx: number) => void;
    closeCard: () => void;
  } | null>(null);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const handleCopyCommitment = async () => {
    const text = 'Cam kết Đọc & Trẻ: 15 phút đọc sâu mỗi tối · Tắt thông báo, mở trang sách.';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  // Animated count-up for stats when a case study opens
  useEffect(() => {
    if (openCaseIdx === null) {
      setStatProgress(0);
      return;
    }
    const motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (motionReduced) {
      setStatProgress(1);
      return;
    }
    setStatProgress(0);
    let raf = 0;
    const delayTimer = window.setTimeout(() => {
      const start = performance.now();
      const duration = 900;
      const step = (now: number) => {
        const t = clamp((now - start) / duration);
        setStatProgress(easeOutCubic(t));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, 420);
    return () => {
      window.clearTimeout(delayTimer);
      cancelAnimationFrame(raf);
    };
  }, [openCaseIdx]);

  // Block wheel/touchmove on background while dialog open
  useEffect(() => {
    if (openCaseIdx === null && !indexOpen) return;
    const preventBgScroll = (e: WheelEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        (casePanelRef.current && target && casePanelRef.current.contains(target)) ||
        (indexListRef.current && target && indexListRef.current.contains(target))
      ) {
        return;
      }
      e.preventDefault();
    };
    window.addEventListener('wheel', preventBgScroll, { passive: false });
    window.addEventListener('touchmove', preventBgScroll, { passive: false });
    return () => {
      window.removeEventListener('wheel', preventBgScroll);
      window.removeEventListener('touchmove', preventBgScroll);
    };
  }, [openCaseIdx, indexOpen]);

  // Escape closes dialogs; Arrow keys inside open case switch cases
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openCaseRef.current !== null) {
          flightHooksRef.current?.closeCard();
        }
        setIndexOpen(false);
        setContactOpen(false);
      } else if (openCaseRef.current !== null) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = (openCaseRef.current + 1) % N_CARDS;
          flightHooksRef.current?.openCard(next);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = (openCaseRef.current - 1 + N_CARDS) % N_CARDS;
          flightHooksRef.current?.openCard(prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Main Three.js Vortex Scene Effect
  useEffect(() => {
    const mainEl = mainRef.current;
    const pinEl = pinRef.current;
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    if (!mainEl || !pinEl || !stageEl || !canvas) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isTouchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    } catch {
      // Build static fallback canvases if WebGL fails
      const urls = READING_VORTEX_ITEMS.map((item) => {
        const c = document.createElement('canvas');
        drawVortexCardCanvas(c, item, null);
        return c.toDataURL('image/jpeg', 0.85);
      });
      setFallbackImages(urls);
      setWebglFailed(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120);
    camera.position.set(0, 0, 0);

    // Background Full-screen Triangle
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    bgGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));

    const bgMat = new THREE.ShaderMaterial({
      vertexShader: BG_VS,
      fragmentShader: BG_FS,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uCorePixel: { value: new THREE.Vector2(0.5, 0.5) },
        uStage: { value: new THREE.Color('#0d0809') },
        uAccent: { value: new THREE.Color(READING_VORTEX_ITEMS[0].color) },
        uSpin: { value: 0 },
        uDisp: { value: 0 },
        uTravel: { value: 0 },
        uOpen: { value: 0 },
        uLight: { value: themeRef.current === 'light' ? 1 : 0 },
        uTime: { value: 0 },
        uClickPulse: { value: 0 },
        uClickPixel: { value: new THREE.Vector2(0.5, 0.5) },
      },
    });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.frustumCulled = false;
    bgMesh.renderOrder = -10;
    scene.add(bgMesh);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    interface CardEntry {
      idx: number;
      item: ReadingVortexItem;
      artCanvas: HTMLCanvasElement;
      tex: THREE.CanvasTexture;
      geo: THREE.PlaneGeometry;
      baseX: Float32Array;
      baseY: Float32Array;
      mat: THREE.ShaderMaterial;
      mesh: THREE.Mesh;
      lastK: number;
      hoverVal: number;
      glint: number;
      openProgress: number;
      flightDir: 1 | -1;
      rollSign: 1 | -1;
      flightStart: number;
      flightFrom: number;
      alphaNow: number;
    }

    const cards: CardEntry[] = READING_VORTEX_ITEMS.map((item, idx) => {
      const artCanvas = document.createElement('canvas');
      drawVortexCardCanvas(artCanvas, item, null);

      const tex = new THREE.CanvasTexture(artCanvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = maxAnisotropy;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;

      const geo = new THREE.PlaneGeometry(2.5, 1.5625, 40, 1);
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const baseX = new Float32Array(posAttr.count);
      const baseY = new Float32Array(posAttr.count);
      for (let v = 0; v < posAttr.count; v++) {
        baseX[v] = posAttr.getX(v);
        baseY[v] = posAttr.getY(v);
      }

      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VS,
        fragmentShader: CARD_FS,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: tex },
          uCardColor: { value: new THREE.Color(item.color) },
          uStageColor: { value: new THREE.Color('#0d0809') },
          uCorePos: { value: new THREE.Vector3(1.6, -0.45, -21.6) },
          uLitColor: { value: new THREE.Color(1, 0.96, 0.95) },
          uAlpha: { value: 1 },
          uFog: { value: 0 },
          uHover: { value: 0 },
          uGlint: { value: -1 },
        },
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.userData.cardIndex = idx;
      scene.add(mesh);

      const entry: CardEntry = {
        idx,
        item,
        artCanvas,
        tex,
        geo,
        baseX,
        baseY,
        mat,
        mesh,
        lastK: -1,
        hoverVal: 0,
        glint: -1,
        openProgress: 0,
        flightDir: 1,
        rollSign: idx % 2 === 0 ? 1 : -1,
        flightStart: 0,
        flightFrom: 0,
        alphaNow: 1,
      };

      // Load bespoke photograph asynchronously if present
      if (item.photoSrc) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (disposed) return;
          drawVortexCardCanvas(artCanvas, item, img);
          tex.needsUpdate = true;
        };
        img.src = item.photoSrc;
      }

      return entry;
    });

    // Redraw all cards cleanly once Anybody / Be Vietnam Pro fonts finish loading
    let disposed = false;
    Promise.all([
      document.fonts.load('800 64px "Anybody"'),
      document.fonts.load('800 64px "Be Vietnam Pro"'),
    ])
      .then(() => {
        if (disposed) return;
        cards.forEach((c) => {
          if (c.item.photoSrc) {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              if (disposed) return;
              drawVortexCardCanvas(c.artCanvas, c.item, img);
              c.tex.needsUpdate = true;
            };
            img.src = c.item.photoSrc;
          } else {
            drawVortexCardCanvas(c.artCanvas, c.item, null);
            c.tex.needsUpdate = true;
          }
        });
      })
      .catch(() => {});

    // Responsive stage sizing
    let W = 1;
    let H = 1;
    let dpr = 1;
    let isTall = false;

    const getRig = () =>
      isTall
        ? { axisX: 0.65, axisY: -0.75, r: 2.45, step: 0.82, dz: 1.4, z0: -6.4, tilt: 0.95, theta0: 1.95, dir: -1, fov: 64 }
        : { axisX: 1.6, axisY: -0.45, r: 2.8, step: 0.8, dz: 1.35, z0: -5.4, tilt: 0.86, theta0: 2.75, dir: -1, fov: 50 };

    const resize = () => {
      W = Math.max(1, stageEl.clientWidth);
      H = Math.max(1, stageEl.clientHeight);
      const aspect = W / H;
      isTall = aspect < 0.85;
      const rig = getRig();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      camera.aspect = aspect;
      camera.fov = rig.fov;
      camera.updateProjectionMatrix();
      bgMat.uniforms.uResolution.value.set(W * dpr, H * dpr);
    };
    resize();

    // Motion & interaction state
    let scrollTarget = 0;
    let disp = motionQuery.matches ? 0 : -5.5;
    let prevDisp = disp;
    let warp = 0;
    let spin = 0;
    let travel = 0;
    let openAmount = 0;
    let pointerX = 0;
    let pointerY = 0;
    let lookX = 0;
    let lookY = 0;
    let hoveredIdx: number | null = null;
    let lightMix = themeRef.current === 'light' ? 1 : 0;
    let clickPulse = 0;

    // Cursor follow-pill coordinates
    let pillTargetX = 0;
    let pillTargetY = 0;
    let pillX = 0;
    let pillY = 0;
    let lastActiveReported = 0;
    let lastHintHidden = false;

    const readScroll = () => {
      const mainRect = mainEl.getBoundingClientRect();
      const stickyOffset = parseFloat(window.getComputedStyle(pinEl).top) || 0;
      const scrollable = Math.max(1, mainEl.offsetHeight - pinEl.offsetHeight);
      const progress = clamp((stickyOffset - mainRect.top) / scrollable, 0, 1);
      scrollTarget = progress * (N_CARDS - 1);
      if (progress > 0.05 && !lastHintHidden) {
        lastHintHidden = true;
        setHintHidden(true);
      }
    };
    readScroll();

    const scrollToCard = (idx: number, instant = false) => {
      const clampedIdx = clamp(Math.round(idx), 0, N_CARDS - 1);
      const mainTop = window.scrollY + mainEl.getBoundingClientRect().top;
      const stickyOffset = parseFloat(window.getComputedStyle(pinEl).top) || 0;
      const scrollable = Math.max(1, mainEl.offsetHeight - pinEl.offsetHeight);
      const destY = Math.max(0, mainTop - stickyOffset + (clampedIdx / (N_CARDS - 1)) * scrollable);
      window.scrollTo({
        top: destY,
        behavior: instant || motionQuery.matches ? 'instant' : 'smooth',
      });
    };

    const startCardFlight = (idx: number) => {
      const now = performance.now();
      cards.forEach((c) => {
        if (c.idx === idx) {
          c.flightDir = 1;
          c.flightFrom = c.openProgress;
          c.flightStart = now;
          c.rollSign = Math.random() > 0.5 ? 1 : -1;
        } else if (c.openProgress > 0.001) {
          c.flightDir = -1;
          c.flightFrom = c.openProgress;
          c.flightStart = now;
        }
      });
      setOpenCaseIdx(idx);
      setIndexOpen(false);
      setContactOpen(false);
      setFollowState((s) => (s.visible ? { ...s, visible: false } : s));
      scrollToCard(idx, true);
      scrollTarget = idx;
      if (motionQuery.matches) disp = idx;
      lastTime = now;
      if (!rafId && !isPaused()) {
        scheduleNext();
      }
    };

    const closeCardFlight = () => {
      const now = performance.now();
      cards.forEach((c) => {
        if (c.openProgress > 0.001 || c.flightDir === 1) {
          c.flightDir = -1;
          c.flightFrom = c.openProgress;
          c.flightStart = now;
        }
      });
      setOpenCaseIdx(null);
      lastTime = now;
      if (!rafId && !isPaused()) {
        scheduleNext();
      }
    };

    flightHooksRef.current = {
      scrollToCard,
      openCard: startCardFlight,
      closeCard: closeCardFlight,
    };

    // Scroll snapping (170ms debounce only while vortex is actively pinned)
    let snapTimer = 0;
    const onScroll = () => {
      readScroll();
      if (!rafId && !isPaused()) {
        lastTime = performance.now();
        scheduleNext();
      }
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => {
        if (openCaseRef.current !== null || indexOpenRef.current) return;
        const mainRect = mainEl.getBoundingClientRect();
        const stickyOffset = parseFloat(window.getComputedStyle(pinEl).top) || 0;
        const isPinned = mainRect.top <= stickyOffset + 2 && mainRect.bottom >= stickyOffset + pinEl.offsetHeight - 2;
        if (!isPinned) return;
        const nearest = Math.round(scrollTarget);
        if (Math.abs(scrollTarget - nearest) > 0.01) {
          scrollToCard(nearest, false);
        }
      }, 170);
    };

    // Pre-allocated math helpers (zero per-frame GC allocations)
    const _coreWorld = new THREE.Vector3();
    const _coreProj = new THREE.Vector3();
    const _darkStage = new THREE.Color('#0d0809');
    const _lightStage = new THREE.Color('#f5f3f2');
    const _stageColor = new THREE.Color('#0d0809');
    const _accentColor = new THREE.Color(READING_VORTEX_ITEMS[0].color);
    const _targetAccent = new THREE.Color();
    const _litDark = new THREE.Color(1, 0.96, 0.95);
    const _litLight = new THREE.Color(1, 1, 1);
    const _litColor = new THREE.Color();

    const _worldUp = new THREE.Vector3(0, 1, 0);
    const _norm = new THREE.Vector3();
    const _up = new THREE.Vector3();
    const _right = new THREE.Vector3();
    const _spiralPos = new THREE.Vector3();
    const _spiralMat = new THREE.Matrix4();
    const _spiralQuat = new THREE.Quaternion();
    const _targetPos = new THREE.Vector3();
    const _targetEuler = new THREE.Euler();
    const _targetQuat = new THREE.Quaternion();
    const _rollAxis = new THREE.Vector3(0, 0, 1);
    const _rollQuat = new THREE.Quaternion();
    const _camFwd = new THREE.Vector3();
    const _raycaster = new THREE.Raycaster();
    const _ndc = new THREE.Vector2();

    const bendCard = (card: CardEntry, k: number) => {
      if (!(k === 0 && card.lastK !== 0) && Math.abs(k - card.lastK) < 0.0004) return;
      card.lastK = k;
      const pos = card.geo.attributes.position as THREE.BufferAttribute;
      const nrm = card.geo.attributes.normal as THREE.BufferAttribute;
      const flat = k < 1e-4;
      for (let i = 0; i < pos.count; i++) {
        const x = card.baseX[i];
        const y = card.baseY[i];
        if (flat) {
          pos.setXYZ(i, x, y, 0);
          nrm.setXYZ(i, 0, 0, 1);
        } else {
          const ang = x * k;
          pos.setXYZ(i, Math.sin(ang) / k, y, (1 - Math.cos(ang)) / k);
          nrm.setXYZ(i, -Math.sin(ang), 0, Math.cos(ang));
        }
      }
      pos.needsUpdate = true;
      nrm.needsUpdate = true;
    };

    // Pointer hover, drag-to-scroll & click
    let isDragging = false;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let raycastTimer = 0;

    const performHoverCheck = (clientX: number, clientY: number, forClick = false) => {
      if ((isTouchOnly && !forClick) || openCaseRef.current !== null || indexOpenRef.current) {
        if (hoveredIdx !== null) {
          hoveredIdx = null;
          stageEl.style.cursor = isDragging ? 'grabbing' : 'grab';
          setFollowState((s) => (s.visible ? { ...s, visible: false } : s));
        }
        return null;
      }
      const rect = pinEl.getBoundingClientRect();
      _ndc.set(((clientX - rect.left) / W) * 2 - 1, -((clientY - rect.top) / H) * 2 + 1);
      _raycaster.setFromCamera(_ndc, camera);
      const meshes = cards.filter((c) => c.mesh.visible && c.alphaNow > 0.35).map((c) => c.mesh);
      const hits = _raycaster.intersectObjects(meshes, false);
      const hitIdx = hits.length > 0 ? (hits[0].object.userData.cardIndex as number) : null;

      if (forClick) return hitIdx;

      if (hitIdx !== hoveredIdx) {
        hoveredIdx = hitIdx;
        if (hitIdx !== null) {
          const item = READING_VORTEX_ITEMS[hitIdx];
          cards[hitIdx].glint = -0.4;
          stageEl.style.cursor = 'pointer';
          setFollowState({ visible: true, brand: item.brand, color: item.color });
        } else {
          stageEl.style.cursor = isDragging ? 'grabbing' : 'grab';
          setFollowState((s) => (s.visible ? { ...s, visible: false } : s));
        }
      }
      return hitIdx;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || openCaseRef.current !== null || indexOpenRef.current) return;
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      stageEl.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = pinEl.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / W) * 2 - 1;
      const ny = -((e.clientY - rect.top) / H) * 2 + 1;
      pointerX = clamp(nx, -1, 1);
      pointerY = clamp(ny, -1, 1);
      pillTargetX = e.clientX + 18;
      pillTargetY = e.clientY + 18;

      if (isDragging) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 5) {
          dragMoved = true;
        }
        if (dragMoved) {
          window.scrollBy(0, -(dy * 2.2 + dx * 1.4));
        }
        return;
      }

      const now = performance.now();
      if (now - raycastTimer > 30) {
        raycastTimer = now;
        performHoverCheck(e.clientX, e.clientY);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (!dragMoved && openCaseRef.current === null && !indexOpenRef.current) {
        const rect = pinEl.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          bgMat.uniforms.uClickPixel.value.set(
            (e.clientX - rect.left) * dpr,
            (H - (e.clientY - rect.top)) * dpr
          );
          clickPulse = motionQuery.matches ? 0 : 1;
          if (!motionQuery.matches) {
            spin += 0.06;
          }
        }
        const clickedIdx = performHoverCheck(e.clientX, e.clientY, true);
        if (clickedIdx !== null) {
          cards[clickedIdx].glint = -0.35;
          startCardFlight(clickedIdx);
        }
      }
      stageEl.style.cursor = hoveredIdx !== null ? 'pointer' : 'grab';
    };

    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
      hoveredIdx = null;
      isDragging = false;
      stageEl.style.cursor = 'grab';
      setFollowState((s) => (s.visible ? { ...s, visible: false } : s));
    };

    const onStageKeyDown = (e: KeyboardEvent) => {
      if (openCaseRef.current !== null || indexOpenRef.current) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToCard(Math.round(scrollTarget) + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToCard(Math.round(scrollTarget) - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToCard(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToCard(N_CARDS - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startCardFlight(clamp(Math.round(disp), 0, N_CARDS - 1));
      }
    };

    // Pause render loop only when main container is scrolled completely offscreen or tab is hidden (never pause while a case is open)
    let isTabVisible = !document.hidden;
    let rafId = 0;

    const isInViewport = () => {
      if (openCaseRef.current !== null) return true;
      const r = mainEl.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      return r.bottom > -200 && r.top < vh + 200;
    };

    const isPaused = () => disposed || !isTabVisible || !isInViewport();

    const ro = new ResizeObserver(() => {
      resize();
      readScroll();
      if (!rafId && !isPaused()) {
        lastTime = performance.now();
        scheduleNext();
      }
    });
    ro.observe(stageEl);
    ro.observe(mainEl);

    const onVisibilityChange = () => {
      const wasPaused = isPaused();
      isTabVisible = !document.hidden;
      if (wasPaused && !isPaused() && !rafId) {
        lastTime = performance.now();
        scheduleNext();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    stageEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    stageEl.addEventListener('pointerleave', onPointerLeave);
    stageEl.addEventListener('keydown', onStageKeyDown);

    let lastTime = performance.now();
    let elapsed = 0;
    let lastSheenSlot = -1;
    let lastGlintSweep = 0;

    const scheduleNext = () => {
      if (isPaused()) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    const tick = () => {
      rafId = 0;
      if (isPaused()) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const reduced = motionQuery.matches;
      elapsed += dt;

      // Easing disp toward scroll target
      const rateDisp = reduced ? 40 : 6;
      disp += (scrollTarget - disp) * (1 - Math.exp(-rateDisp * dt));

      const vel = (disp - prevDisp) / dt;
      prevDisp = disp;
      const targetWarp = reduced ? 0 : clamp(Math.abs(vel) * 0.32, 0, 1.3);
      warp += (targetWarp - warp) * (1 - Math.exp(-5 * dt));

      const isCaseOpen = openCaseRef.current !== null;
      openAmount += ((isCaseOpen ? 1 : 0) - openAmount) * (1 - Math.exp(-5 * dt));
      if (!reduced) {
        spin += dt * 0.03 * (1 - openAmount * 0.7);
      }
      travel = disp * 0.5 + (reduced ? 0 : elapsed * 0.04);

      const curIdx = clamp(Math.round(clamp(disp, 0, N_CARDS - 1)), 0, N_CARDS - 1);
      if (curIdx !== lastActiveReported) {
        lastActiveReported = curIdx;
        setActiveIdx(curIdx);
      }

      // Update vertical / mobile progress bar scale directly at 60fps
      const frac = clamp(disp / (N_CARDS - 1), 0, 1);
      if (barFillRef.current) {
        barFillRef.current.style.transform = `scaleY(${frac})`;
      }
      if (barMobFillRef.current) {
        barMobFillRef.current.style.transform = `scaleX(${frac})`;
      }

      // Pointer parallax on camera
      lookX += ((reduced ? 0 : pointerX) - lookX) * (1 - Math.exp(-3 * dt));
      lookY += ((reduced ? 0 : pointerY) - lookY) * (1 - Math.exp(-3 * dt));
      camera.rotation.set(lookY * 0.035, -lookX * 0.05, 0);
      camera.updateMatrixWorld();

      // Smooth follow pill coordinates
      if (followPillRef.current) {
        pillX += (pillTargetX - pillX) * 0.22;
        pillY += (pillTargetY - pillY) * 0.22;
        followPillRef.current.style.transform = `translate3d(${pillX}px, ${pillY}px, 0) scale(${
          hoveredIdx !== null && !isCaseOpen ? 1 : 0.6
        })`;
      }

      // Theme & Accent color interpolation
      const targetLight = themeRef.current === 'light' ? 1 : 0;
      lightMix += (targetLight - lightMix) * (1 - Math.exp(-6 * dt));
      _stageColor.lerpColors(_darkStage, _lightStage, lightMix);
      _litColor.lerpColors(_litDark, _litLight, lightMix);
      renderer.setClearColor(_stageColor, 1);

      const accentOwner = openCaseRef.current !== null ? openCaseRef.current : curIdx;
      _targetAccent.set(READING_VORTEX_ITEMS[accentOwner].color);
      _accentColor.lerp(_targetAccent, 1 - Math.exp(-3 * dt));

      const rig = getRig();
      _coreWorld.set(rig.axisX, rig.axisY, rig.z0 - rig.dz * 12);
      _coreProj.copy(_coreWorld).project(camera);
      bgMat.uniforms.uCorePixel.value.set(
        (_coreProj.x * 0.5 + 0.5) * W * dpr,
        (_coreProj.y * 0.5 + 0.5) * H * dpr
      );
      bgMat.uniforms.uStage.value.copy(_stageColor);
      bgMat.uniforms.uAccent.value.copy(_accentColor);
      bgMat.uniforms.uSpin.value = spin;
      bgMat.uniforms.uDisp.value = disp;
      bgMat.uniforms.uTravel.value = travel;
      bgMat.uniforms.uOpen.value = openAmount;
      bgMat.uniforms.uLight.value = lightMix;
      bgMat.uniforms.uTime.value = elapsed;
      clickPulse *= Math.exp(-3.4 * dt);
      if (clickPulse < 0.002) clickPulse = 0;
      bgMat.uniforms.uClickPulse.value = clickPulse;

      // Slot target calculation for flying card
      let hasSlot = false;
      if (slotRef.current) {
        const pinRect = pinEl.getBoundingClientRect();
        const slotRect = slotRef.current.getBoundingClientRect();
        if (slotRect.width > 10 && slotRect.height > 10) {
          hasSlot = true;
          const F = Math.max(40, Math.min(slotRect.width, slotRect.height * 1.6));
          const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
          const D = (2.5 * pinRect.height) / (2 * F * tanHalf);
          const cx = slotRect.left - pinRect.left + slotRect.width * 0.5;
          const cy = slotRect.top - pinRect.top + slotRect.height * 0.5;
          const ndcX = (cx / pinRect.width) * 2 - 1;
          const ndcY = 1 - (cy / pinRect.height) * 2;
          _targetPos.set(ndcX * D * tanHalf * camera.aspect, ndcY * D * tanHalf, -D);
          _targetPos.applyMatrix4(camera.matrixWorld);

          _targetEuler.set(
            camera.rotation.x + lookY * 0.04,
            camera.rotation.y - lookX * 0.06,
            0
          );
          _targetQuat.setFromEuler(_targetEuler);
          _camFwd.set(0, 0, 1).applyQuaternion(camera.quaternion);
        }
      }

      // Position & shade each of the 14 cards
      for (const c of cards) {
        // Update shared-element flight animation
        if (c.flightStart > 0) {
          const dur = reduced ? 320 : c.flightDir === 1 ? 950 : 850;
          const rawT = clamp((now - c.flightStart) / dur);
          const eased = reduced ? rawT : c.flightDir === 1 ? easeInOutCubic(rawT) : easeOutQuart(rawT);
          c.openProgress = c.flightDir === 1
            ? c.flightFrom + (1 - c.flightFrom) * eased
            : c.flightFrom * (1 - eased);
          if (rawT >= 1) {
            c.openProgress = c.flightDir === 1 ? 1 : 0;
            c.flightStart = 0;
          }
        }

        // Hover easing & glint (plus gentle periodic light sheen across active front card)
        const isHov = hoveredIdx === c.idx && !isCaseOpen;
        c.hoverVal += ((isHov ? 1 : 0) - c.hoverVal) * (1 - Math.exp(-9 * dt));
        if (!reduced && c.idx === curIdx && !isCaseOpen) {
          if (curIdx !== lastSheenSlot) {
            lastSheenSlot = curIdx;
            c.glint = -0.35;
            lastGlintSweep = elapsed;
          } else if (elapsed - lastGlintSweep > 4.6) {
            c.glint = -0.35;
            lastGlintSweep = elapsed;
          }
        }
        if (!reduced && c.glint >= -0.4 && c.glint < 1.6) {
          c.glint += dt * 1.9;
        } else if (reduced) {
          c.glint = -1;
        }

        // Spiral slot X in (-2.5, 11.5]
        let X = ((c.idx - disp) % N_CARDS + N_CARDS) % N_CARDS;
        if (X > 11.5) X -= N_CARDS;

        const U = rig.theta0 + rig.dir * X * rig.step * (1 - warp * 0.06) + spin;
        const z = rig.z0 - X * rig.dz * (1 + warp * 0.2);

        const cosU = Math.cos(U);
        const sinU = Math.sin(U);

        // Spiral position + subtle hover pull & organic ambient float
        const floatAmp = reduced ? 0 : (1 - smoothstep(0.05, 0.55, c.openProgress));
        const floatY = Math.sin(elapsed * 1.15 + c.idx * 0.9) * 0.055 * floatAmp;
        const floatZ = Math.cos(elapsed * 0.85 + c.idx * 1.2) * 0.045 * floatAmp;
        const hovAxisPull = c.hoverVal * 0.32;
        const sx = rig.axisX + (rig.r - hovAxisPull) * cosU;
        const sy = rig.axisY + (rig.r - hovAxisPull) * sinU + floatY;
        const sz = z + c.hoverVal * 0.3 + floatZ;
        _spiralPos.set(sx, sy, sz);

        // Orientation: normal leans toward axis and camera
        _norm.set(-cosU, -sinU, rig.tilt * (1 + c.hoverVal * 0.35)).normalize();
        _up.copy(_worldUp).addScaledVector(_norm, -_norm.y).normalize();
        _right.crossVectors(_up, _norm).normalize();
        _spiralMat.makeBasis(_right, _up, _norm);
        _spiralQuat.setFromRotationMatrix(_spiralMat);

        const op = c.openProgress;
        if (op > 0.001 && hasSlot) {
          if (reduced) {
            c.mesh.position.copy(_targetPos);
            c.mesh.quaternion.copy(_targetQuat);
          } else {
            c.mesh.position.lerpVectors(_spiralPos, _targetPos, op);
            c.mesh.position.addScaledVector(_camFwd, Math.sin(Math.PI * op) * 0.7);
            c.mesh.quaternion.slerpQuaternions(_spiralQuat, _targetQuat, op);
            _rollQuat.setFromAxisAngle(_rollAxis, Math.sin(Math.PI * op) * 0.22 * c.rollSign);
            c.mesh.quaternion.multiply(_rollQuat);
          }
          c.mesh.scale.setScalar(1);
        } else {
          c.mesh.position.copy(_spiralPos);
          c.mesh.quaternion.copy(_spiralQuat);
          if (floatAmp > 0.01) {
            _rollQuat.setFromAxisAngle(_rollAxis, Math.sin(elapsed * 0.7 + c.idx) * 0.016 * floatAmp);
            c.mesh.quaternion.multiply(_rollQuat);
          }
          c.mesh.scale.setScalar(1 + c.hoverVal * 0.035);
        }

        // Curvature k
        const flatBlend = 1 - smoothstep(0.12, 0.85, op);
        const k = 0.42 * (1 + warp * 0.9) * (1 - c.hoverVal * 0.25) * flatBlend;
        bendCard(c, k);

        // Visibility & fog (heavily dim & fog background cards when a case study is open for sharp text readability)
        const back = smoothstep(1.5, 11, X);
        const frontFade = smoothstep(-0.95, -0.25, X) * (1 - back * 0.9) * (1 - smoothstep(9.5, 11.3, X));
        const dim = 1 - openAmount * (1 - op) * 0.9;
        const alpha = (frontFade + (1 - frontFade) * op) * dim;
        const fog = Math.min(1, back * 0.35 * (1 - op) + openAmount * (1 - op) * 0.88);

        c.alphaNow = alpha;
        c.mesh.visible = alpha >= 0.002;
        c.mesh.renderOrder = op > 0.02 ? 20 : 0;
        c.mat.depthTest = op <= 0.02;

        c.mat.uniforms.uStageColor.value.copy(_stageColor);
        c.mat.uniforms.uCorePos.value.copy(_coreWorld);
        c.mat.uniforms.uLitColor.value.copy(_litColor);
        c.mat.uniforms.uAlpha.value = alpha;
        c.mat.uniforms.uFog.value = fog;
        c.mat.uniforms.uHover.value = c.hoverVal;
        c.mat.uniforms.uGlint.value = c.glint;
      }

      renderer.render(scene, camera);
      scheduleNext();
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(snapTimer);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stageEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      stageEl.removeEventListener('pointerleave', onPointerLeave);
      stageEl.removeEventListener('keydown', onStageKeyDown);

      bgGeo.dispose();
      bgMat.dispose();
      for (const c of cards) {
        c.tex.dispose();
        c.geo.dispose();
        c.mat.dispose();
      }
      renderer.dispose();
    };
  }, []);

  const currentItem = READING_VORTEX_ITEMS[activeIdx] || READING_VORTEX_ITEMS[0];
  const openItem = openCaseIdx !== null ? READING_VORTEX_ITEMS[openCaseIdx] : null;
  const anyOverlayOpen = openCaseIdx !== null || indexOpen;

  const handleActionJump = useCallback(
    (sectionId: string) => {
      flightHooksRef.current?.closeCard();
      setIndexOpen(false);
      setContactOpen(false);
      window.setTimeout(() => {
        jumpRef.current(sectionId);
      }, 280);
    },
    []
  );

  return (
    <div
      ref={mainRef}
      data-theme={theme}
      className="vx-root relative w-full select-none"
      style={
        {
          height: webglFailed ? 'auto' : `calc(100svh + (${N_CARDS - 1}) * 42svh)`,
          overflowX: 'clip',
          '--n': N_CARDS,
          '--ease': 'cubic-bezier(.22,1,.36,1)',
          '--spring': 'cubic-bezier(.34,1.36,.64,1)',
          '--gut': 'clamp(16px, 3vw, 40px)',
          '--brand': 'clamp(36px, 5.8vw, 88px)',
          '--bg': theme === 'dark' ? '#0d0809' : '#f5f3f2',
          '--fg': theme === 'dark' ? '#f5f3f2' : '#151112',
          '--soft': theme === 'dark' ? 'rgba(245,243,242,0.74)' : 'rgba(21,17,18,0.74)',
          '--mute': theme === 'dark' ? 'rgba(245,243,242,0.54)' : 'rgba(21,17,18,0.55)',
          '--line': theme === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(21,17,18,0.14)',
          '--glass': theme === 'dark' ? 'rgba(26,20,21,0.78)' : 'rgba(255,255,255,0.80)',
          '--glass-h': theme === 'dark' ? 'rgba(38,30,31,0.94)' : 'rgba(255,255,255,0.96)',
          '--shadow':
            theme === 'dark'
              ? '0 18px 50px -18px rgba(0,0,0,0.85)'
              : '0 18px 50px -18px rgba(40,18,20,0.28)',
          backgroundColor: 'var(--bg)',
          color: 'var(--fg)',
          fontFamily: '"Anybody", "Be Vietnam Pro", system-ui, sans-serif',
        } as React.CSSProperties
      }
    >
      <style>{`
        @keyframes vx-in {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .vx-anim-topbar > * { animation: vx-in 0.9s var(--ease) backwards; }
        .vx-anim-topbar > *:nth-child(2) { animation-delay: 0.08s; }
        .vx-anim-topbar > *:nth-child(3) { animation-delay: 0.16s; }
        .vx-anim-caption > * { animation: vx-in 1s var(--ease) 0.35s backwards; }
        .vx-anim-meter { animation: vx-in 1s var(--ease) 0.45s backwards; }
        .vx-stage:focus-visible { outline: none; }
        .vx-stage:focus-visible::after {
          content: '';
          position: absolute;
          inset: 10px;
          border: 2px solid var(--fg);
          border-radius: 22px;
          pointer-events: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .vx-root *, .vx-root *::before, .vx-root *::after {
            animation-duration: 0.001ms !important;
            transition-duration: 0.001ms !important;
          }
        }
      `}</style>

      {/* Sticky Full-Viewport Pin (sits cleanly beneath Header) */}
      <div
        ref={pinRef}
        className={`${
          webglFailed
            ? 'relative py-16 min-h-[560px]'
            : 'sticky top-[72px] sm:top-20 h-[calc(100svh-72px)] sm:h-[calc(100svh-80px)] min-h-[540px]'
        } w-full overflow-clip`}
      >
        {webglFailed ? (
          /* Clean Horizontal Fallback Row if WebGL cannot start */
          <div className="px-6 pt-24 pb-10 space-y-6">
            <div className="max-w-3xl">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">NHỊP ĐỌC — 14 LÁT CẮT THÓI QUEN</h1>
              <p className="text-sm mt-2" style={{ color: 'var(--soft)' }}>
                Chọn bất kỳ thẻ nào bên dưới để xem phân tích chi tiết và đi tới bài tập thực hành.
              </p>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {READING_VORTEX_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOpenCaseIdx(idx)}
                  className="shrink-0 overflow-hidden rounded-2xl border transition-transform hover:scale-[1.02] cursor-pointer text-left"
                  style={{ width: 'min(60vw, 420px)', borderColor: 'var(--line)', backgroundColor: item.color }}
                >
                  {fallbackImages[idx] ? (
                    <img src={fallbackImages[idx]} alt={item.title} className="w-full aspect-[16/10] object-cover" />
                  ) : (
                    <div className="w-full aspect-[16/10] p-6 flex flex-col justify-between" style={{ color: item.ink }}>
                      <span className="text-xs font-semibold uppercase opacity-75">{item.role}</span>
                      <span className="text-2xl font-extrabold">{item.brand}</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* 1. 3D WebGL Stage */
          <div
            ref={stageRef}
            tabIndex={0}
            role="group"
            aria-roledescription="carousel"
            aria-label="14 thẻ thói quen đọc sách. Cuộn hoặc dùng phím mũi tên để xoay vòng xoáy, Enter để mở thẻ phía trước."
            className="vx-stage absolute inset-0 cursor-grab touch-pan-y"
          >
            <canvas ref={canvasRef} className="block w-full h-full" />
          </div>
        )}

        {/* 2. Top Bar (Header inside Vortex Stage) */}
        <header
          className={`vx-anim-topbar absolute top-0 left-0 right-0 z-[3] grid grid-cols-[1fr_auto] items-start pointer-events-none transition-all duration-300 ${
            openCaseIdx !== null ? 'opacity-0 -translate-y-2 pointer-events-none' : ''
          }`}
          style={{ padding: '20px var(--gut)' }}
        >
          <div className="pointer-events-auto min-w-0">
            <button
              type="button"
              onClick={() => flightHooksRef.current?.scrollToCard(0)}
              className="text-left font-extrabold leading-none tracking-[-0.035em] hover:opacity-80 transition-opacity cursor-pointer"
              style={{
                fontSize: 'clamp(24px, 2.5vw, 38px)',
                fontStretch: '72%',
                color: 'var(--fg)',
              }}
            >
              NHỊP ĐỌC
            </button>
            <p
              className="mt-1.5 text-[12px] sm:text-[13px] whitespace-nowrap truncate"
              style={{ color: 'var(--mute)' }}
            >
              Văn hóa đọc người trẻ · 14 lát cắt thực hành
            </p>
          </div>

          <div className="row-span-2 flex items-center gap-1.5 pointer-events-auto relative">
            {/* Theme Toggle Pill */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className="w-[38px] h-[38px] rounded-full border flex items-center justify-center relative transition-transform active:scale-95 cursor-pointer"
              style={{
                borderColor: 'var(--line)',
                backgroundColor: 'var(--glass)',
                color: 'var(--fg)',
              }}
            >
              {/* Sun SVG */}
              <svg
                viewBox="0 0 20 20"
                className="w-[18px] h-[18px] absolute transition-all duration-500"
                style={{
                  transform: theme === 'dark' ? 'rotate(90deg) scale(0.5)' : 'rotate(0deg) scale(1)',
                  opacity: theme === 'dark' ? 0 : 1,
                }}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
              >
                <circle cx="10" cy="10" r="3.6" />
                <path d="M10 2.5v1.6M10 15.9v1.6M2.5 10h1.6M15.9 10h1.6M4.7 4.7l1.1 1.1M14.2 14.2l1.1 1.1M4.7 15.3l1.1-1.1M14.2 5.8l1.1-1.1" />
              </svg>
              {/* Moon SVG */}
              <svg
                viewBox="0 0 20 20"
                className="w-[18px] h-[18px] absolute transition-all duration-500"
                style={{
                  transform: theme === 'light' ? 'rotate(-70deg) scale(0.5)' : 'rotate(0deg) scale(1)',
                  opacity: theme === 'light' ? 0 : 1,
                }}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
              >
                <path d="M15.6 12.4A6.2 6.2 0 0 1 7.6 4.4a6.2 6.2 0 1 0 8 8Z" />
              </svg>
            </button>

            {/* Index 14 Pill */}
            <button
              type="button"
              aria-expanded={indexOpen}
              onClick={() => {
                setIndexOpen((v) => !v);
                setContactOpen(false);
              }}
              className="h-[36px] sm:h-[38px] px-3.5 sm:px-4 rounded-full border text-[13px] sm:text-[14px] font-semibold flex items-center gap-1 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              style={{
                borderColor: 'var(--line)',
                backgroundColor: indexOpen ? 'var(--glass-h)' : 'var(--glass)',
                color: 'var(--fg)',
              }}
            >
              <span>Mục lục</span>
              <sup className="text-[10px] tabular-nums" style={{ color: 'var(--mute)' }}>
                {N_CARDS}
              </sup>
            </button>

            {/* Quick Action / Manifesto Pop-up Pill */}
            <button
              type="button"
              aria-expanded={contactOpen}
              onClick={() => {
                setContactOpen((v) => !v);
                setIndexOpen(false);
              }}
              className="h-[36px] sm:h-[38px] px-3.5 sm:px-4 rounded-full border text-[13px] sm:text-[14px] font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              style={{
                borderColor: 'var(--line)',
                backgroundColor: contactOpen ? 'var(--glass-h)' : 'var(--glass)',
                color: 'var(--fg)',
              }}
            >
              Thực hành
            </button>

            {/* Pop-up anchored top-right */}
            <div
              role="dialog"
              aria-label="Cam kết và lối tắt thực hành đọc"
              aria-hidden={!contactOpen}
              className={`absolute right-0 top-[48px] p-[18px] rounded-[20px] border transition-all duration-200 ${
                contactOpen
                  ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                  : 'opacity-0 -translate-y-1 scale-[0.94] pointer-events-none'
              }`}
              style={{
                width: 'min(330px, calc(100vw - 32px))',
                borderColor: 'var(--line)',
                backgroundColor: 'var(--glass-h)',
                boxShadow: 'var(--shadow)',
                transformOrigin: 'calc(100% - 40px) 0',
              }}
            >
              <p className="text-[13.5px] leading-[1.5] mb-3.5" style={{ color: 'var(--soft)' }}>
                Mỗi ngày 15 phút đọc sâu thay cho việc cuộn màn hình. Mười bốn lát cắt, bốn phương pháp, một quy tắc: mở sách ra và đọc một trang ngay hôm nay.
              </p>

              <button
                type="button"
                onClick={handleCopyCommitment}
                className="w-full h-[44px] px-4 rounded-full border flex items-center justify-between text-[13px] font-semibold transition-colors cursor-pointer"
                style={{ borderColor: 'var(--line)', color: 'var(--fg)', backgroundColor: 'var(--glass)' }}
              >
                <span className="truncate">Cam kết 15 phút/ngày</span>
                {copied ? <Check size={17} className="text-emerald-400 shrink-0" /> : <Copy size={16} className="shrink-0 opacity-75" />}
              </button>
              <span className="sr-only" aria-live="polite">
                {copied ? 'Đã sao chép cam kết đọc sách' : ''}
              </span>

              <div className="mt-3.5 flex flex-wrap items-center gap-4 text-[13px]" style={{ color: 'var(--mute)' }}>
                <button
                  type="button"
                  onClick={() => handleActionJump('chuong-01-trac-nghiem')}
                  className="hover:opacity-100 hover:underline cursor-pointer"
                  style={{ color: 'var(--fg)' }}
                >
                  Trắc nghiệm
                </button>
                <button
                  type="button"
                  onClick={() => handleActionJump('chuong-03-phuong-phap')}
                  className="hover:opacity-100 hover:underline cursor-pointer"
                  style={{ color: 'var(--fg)' }}
                >
                  SQ3R & 2 Phút
                </button>
                <button
                  type="button"
                  onClick={() => handleActionJump('chuong-04-thuc-hanh')}
                  className="hover:opacity-100 hover:underline cursor-pointer"
                  style={{ color: 'var(--fg)' }}
                >
                  Lộ trình 21 ngày
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* 3. Caption Block (Bottom Left) */}
        <div
          className={`vx-anim-caption absolute z-[2] pointer-events-none transition-all duration-300 left-[var(--gut)] bottom-[46px] md:bottom-[clamp(22px,4.5vh,44px)] w-[calc(100%-2*var(--gut))] md:w-[min(680px,62vw)] ${
            anyOverlayOpen ? 'opacity-0 translate-y-2' : ''
          }`}
        >
          {/* Rolling Counter */}
          <div
            className="flex items-center gap-2 text-[13px] md:text-[15px] font-semibold tabular-nums mb-2.5 md:mb-3.5"
            style={{ color: 'var(--fg)' }}
          >
            <div className="h-[1.3em] overflow-hidden leading-[1.3em]">
              <div
                className="transition-transform duration-[550ms]"
                style={{
                  transform: `translateY(${-activeIdx * 1.3}em)`,
                  transitionTimingFunction: 'var(--ease)',
                }}
              >
                {READING_VORTEX_ITEMS.map((item, idx) => (
                  <div key={item.id} className="h-[1.3em] leading-[1.3em]">
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                ))}
              </div>
            </div>
            <span style={{ color: 'var(--mute)' }}>/ {N_CARDS}</span>
          </div>

          {/* Meta-line stack */}
          <div className="relative h-[40px] md:h-[22px] overflow-hidden">
            {READING_VORTEX_ITEMS.map((item, idx) => {
              const offset = idx === activeIdx ? '0%' : idx < activeIdx ? '-42%' : '42%';
              return (
                <div
                  key={item.id}
                  className="absolute inset-0 text-[13.5px] md:text-[15px] font-medium md:whitespace-nowrap transition-all duration-[550ms]"
                  style={{
                    color: 'var(--soft)',
                    opacity: idx === activeIdx ? 1 : 0,
                    transform: `translateY(${offset})`,
                    transitionDelay: idx === activeIdx ? '60ms' : '0ms',
                    transitionTimingFunction: 'var(--ease)',
                  }}
                >
                  {item.role} · {item.channels} · {item.year}
                </div>
              );
            })}
          </div>

          {/* Scroll hint (fades out once scrolled past 0.05) */}
          <div
            className="hidden md:block text-[13px] mt-3 transition-opacity duration-500"
            style={{ color: 'var(--fg)', opacity: hintHidden ? 0 : 0.88 }}
          >
            Cuộn để xoay dòng chảy · nhấp vào thẻ để mở chi tiết
          </div>

          {/* Title stack */}
          <div
            className="relative mt-2.5 md:mt-[clamp(22px,4.4vh,42px)]"
            style={{ height: 'calc(var(--brand) * 1.06)' }}
          >
            {READING_VORTEX_ITEMS.map((item, idx) => {
              const offset = idx === activeIdx ? '0%' : idx < activeIdx ? '-42%' : '42%';
              const isCur = idx === activeIdx;
              return (
                <h2
                  key={item.id}
                  className="absolute left-0 top-0 flex items-center whitespace-nowrap font-extrabold leading-[0.98] tracking-[-0.04em] transition-all duration-[600ms]"
                  style={{
                    fontSize: 'var(--brand)',
                    fontStretch: '72%',
                    gap: '0.2em',
                    color: 'var(--fg)',
                    textShadow:
                      theme === 'dark' ? '0 2px 30px rgba(13,8,9,0.75)' : '0 2px 30px rgba(245,243,242,0.75)',
                    opacity: isCur ? 1 : 0,
                    transform: `translateY(${offset})`,
                    transitionDelay: isCur ? '60ms' : '0ms',
                    transitionTimingFunction: 'var(--ease)',
                  }}
                >
                  <span
                    className="inline-block rounded-full shrink-0"
                    style={{ width: '0.26em', height: '0.26em', backgroundColor: item.color }}
                  />
                  <span>{item.brand}</span>
                </h2>
              );
            })}
          </div>
        </div>

        {/* 4. Vertical Progress Meter (Right Edge on Desktop, Bottom Bar on Mobile) */}
        <div
          className={`vx-anim-meter hidden md:flex items-center gap-2 absolute top-1/2 -translate-y-1/2 z-[2] transition-all duration-300 ${
            openCaseIdx !== null ? 'opacity-0 translate-x-2 pointer-events-none' : ''
          }`}
          style={{ right: 'calc(var(--gut) - 6px)' }}
        >
          {/* 14 Ticks */}
          <div className="flex flex-col">
            {READING_VORTEX_ITEMS.map((item, idx) => {
              const isCurrent = idx === activeIdx;
              const isHovered = hoveredTick === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Đi tới ${item.brand}`}
                  onMouseEnter={() => setHoveredTick(idx)}
                  onMouseLeave={() => setHoveredTick(null)}
                  onClick={() => flightHooksRef.current?.scrollToCard(idx)}
                  className="relative w-[26px] h-[30px] cursor-pointer group"
                >
                  <span
                    className="absolute right-[6px] top-[7px] w-[2px] h-[17px] rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: isCurrent ? item.color : 'var(--fg)',
                      opacity: isCurrent ? 1 : isHovered ? 0.6 : 0.25,
                      transform: isCurrent || isHovered ? 'scaleX(1.6)' : 'scaleX(1)',
                      transitionTimingFunction: 'var(--spring)',
                    }}
                  />
                  {/* Tick Hover Tooltip */}
                  <span
                    className={`pointer-events-none absolute right-[30px] top-1/2 -translate-y-1/2 px-[9px] py-[5px] rounded-[8px] text-[12px] font-semibold whitespace-nowrap transition-all duration-150 ${
                      isHovered ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-1'
                    }`}
                    style={{ backgroundColor: 'var(--fg)', color: 'var(--bg)' }}
                  >
                    {item.brand}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 1px Vertical Bar */}
          <div
            className="w-px relative overflow-hidden"
            style={{ height: `${N_CARDS * 30}px`, backgroundColor: 'var(--line)' }}
          >
            <div
              ref={barFillRef}
              className="absolute inset-0 origin-top"
              style={{ backgroundColor: 'var(--fg)', transform: 'scaleY(0)' }}
            />
          </div>
        </div>

        {/* Mobile Horizontal Meter Bar */}
        <div
          className={`md:hidden absolute left-[var(--gut)] right-[var(--gut)] bottom-[20px] h-px z-[2] transition-opacity duration-300 ${
            openCaseIdx !== null ? 'opacity-0' : ''
          }`}
          style={{ backgroundColor: 'var(--line)' }}
        >
          <div
            ref={barMobFillRef}
            className="h-full w-full origin-left"
            style={{ backgroundColor: 'var(--fg)', transform: 'scaleX(0)' }}
          />
        </div>

        {/* 5. Follow Pill (Desktop Hover Only) */}
        <div
          ref={followPillRef}
          aria-hidden="true"
          className="fixed left-0 top-0 pointer-events-none z-[5] rounded-full hidden md:flex items-center gap-2 text-[13px] font-semibold transition-opacity duration-150"
          style={{
            padding: '8px 13px 8px 10px',
            backgroundColor: 'var(--fg)',
            color: 'var(--bg)',
            boxShadow: 'var(--shadow)',
            opacity: followState.visible && openCaseIdx === null ? 1 : 0,
            transformOrigin: 'top left',
          }}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: followState.color }}
          />
          <span>{followState.brand}</span>
          <span className="font-normal opacity-55">Xem</span>
        </div>

        {/* 6. Case-Study Layer (Shared-Element Flight Dialog) */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label={openItem ? `${openItem.brand} — ${openItem.title}` : 'Chi tiết thói quen đọc'}
          aria-hidden={openCaseIdx === null}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              flightHooksRef.current?.closeCard();
            }
          }}
          className={`absolute inset-0 z-[4] transition-opacity duration-200 ${
            openCaseIdx !== null ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Soft gradient scrim behind right panel (desktop) / bottom panel (mobile) for crisp AA contrast without backdrop-blur */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-0"
            style={{
              background:
                theme === 'dark'
                  ? 'linear-gradient(90deg, rgba(13,8,9,0) 0%, rgba(13,8,9,0.28) 42%, rgba(13,8,9,0.88) 64%, rgba(13,8,9,0.96) 100%)'
                  : 'linear-gradient(90deg, rgba(245,243,242,0) 0%, rgba(245,243,242,0.32) 42%, rgba(245,243,242,0.9) 64%, rgba(245,243,242,0.96) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="md:hidden pointer-events-none absolute inset-0"
            style={{
              background:
                theme === 'dark'
                  ? 'linear-gradient(180deg, rgba(13,8,9,0) 0%, rgba(13,8,9,0.18) 38%, rgba(13,8,9,0.9) 52%, rgba(13,8,9,0.97) 100%)'
                  : 'linear-gradient(180deg, rgba(245,243,242,0) 0%, rgba(245,243,242,0.22) 38%, rgba(245,243,242,0.92) 52%, rgba(245,243,242,0.97) 100%)',
            }}
          />

          {/* Left Measuring Slot where 3D card flies */}
          <div
            ref={slotRef}
            className="
              absolute left-[var(--gut)] right-[var(--gut)] top-[72px] h-[calc((100vw-2*var(--gut))/1.6)] max-h-[38svh]
              md:max-h-none md:h-auto md:left-[clamp(16px,4vw,72px)] md:top-[84px] md:bottom-[56px]
              md:right-[calc(min(420px,max(34vw,300px))+var(--gut)+clamp(24px,4vw,72px))]
              pointer-events-none
            "
          />

          {/* Right Panel (or Below Slot on Mobile) */}
          {openItem && (
            <div
              ref={casePanelRef}
              className="
                absolute left-[var(--gut)] right-[var(--gut)] bottom-4 overflow-y-auto pt-3 pb-6
                top-[calc(72px+min((100vw-2*var(--gut))/1.6,38svh)+12px)]
                md:left-auto md:right-[var(--gut)] md:top-[72px] md:bottom-[36px] md:w-[min(420px,max(34vw,300px))]
                md:flex md:flex-col md:py-4
              "
            >
              <div className="space-y-0 md:my-auto">
                {/* 0. Case Kicker */}
                <div
                  className="flex items-center gap-2 text-[13px] font-semibold"
                  style={{ color: 'var(--mute)' }}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: openItem.color }}
                  />
                  <span className="tabular-nums">
                    Thẻ {String((openCaseIdx ?? 0) + 1).padStart(2, '0')} / {N_CARDS} · {openItem.year}
                  </span>
                </div>

                {/* 1. Brand Name */}
                <h3
                  className="font-extrabold leading-[0.96] tracking-[-0.04em] mt-3.5 mb-1"
                  style={{
                    fontSize: 'clamp(36px, 4.4vw, 68px)',
                    fontStretch: '72%',
                    color: 'var(--fg)',
                  }}
                >
                  {openItem.brand}
                </h3>

                {/* 2. Title */}
                <p className="text-[17px] md:text-[20px] font-semibold" style={{ color: 'var(--fg)' }}>
                  {openItem.title}
                </p>

                {/* 3. Paragraph */}
                <p
                  className="text-[14px] md:text-[15px] leading-[1.55] max-w-[40ch] mt-4"
                  style={{ color: 'var(--soft)' }}
                >
                  {openItem.caseText}
                </p>

                {/* 4. Two Animated Stats */}
                <div
                  className="grid grid-cols-2 gap-4 mt-6 pt-5 border-t"
                  style={{ borderColor: 'var(--line)' }}
                >
                  {openItem.stats.map((st) => (
                    <div key={st.label}>
                      <div
                        className="text-[28px] md:text-[34px] font-bold tabular-nums leading-none"
                        style={{ fontStretch: '80%', color: 'var(--fg)' }}
                      >
                        {formatAnimatedStat(st.value, statProgress)}
                      </div>
                      <div className="text-[12px] md:text-[13px] mt-1.5" style={{ color: 'var(--mute)' }}>
                        {st.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 5. Two-row Spec List */}
                <div className="mt-5 border-t text-[13.5px] md:text-[14px]" style={{ borderColor: 'var(--line)' }}>
                  <div
                    className="flex items-center justify-between py-2.5 border-b gap-4"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <span style={{ color: 'var(--mute)' }}>Trọng tâm</span>
                    <span className="font-semibold text-right" style={{ color: 'var(--fg)' }}>
                      {openItem.role}
                    </span>
                  </div>
                  <div
                    className="flex items-center justify-between py-2.5 border-b gap-4"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <span style={{ color: 'var(--mute)' }}>Ngữ cảnh</span>
                    <span className="font-semibold text-right" style={{ color: 'var(--fg)' }}>
                      {openItem.channels}
                    </span>
                  </div>
                </div>

                {/* 6. Action Row */}
                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleActionJump(openItem.targetSectionId)}
                    className="h-[46px] px-5 rounded-full font-semibold text-[14px] inline-flex items-center gap-2 transition-transform hover:scale-[1.02] active:scale-95 group cursor-pointer whitespace-nowrap"
                    style={{ backgroundColor: 'var(--fg)', color: 'var(--bg)' }}
                  >
                    <span>Thực hành ngay</span>
                    <ArrowDownRight
                      size={17}
                      className="transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                    />
                  </button>

                  <button
                    type="button"
                    aria-label="Thẻ trước"
                    onClick={() =>
                      flightHooksRef.current?.openCard(((openCaseIdx ?? 0) - 1 + N_CARDS) % N_CARDS)
                    }
                    className="w-[46px] h-[46px] rounded-full border flex items-center justify-center transition-colors cursor-pointer"
                    style={{
                      borderColor: 'var(--line)',
                      backgroundColor: 'var(--glass)',
                      color: 'var(--fg)',
                    }}
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <button
                    type="button"
                    aria-label="Thẻ tiếp theo"
                    onClick={() =>
                      flightHooksRef.current?.openCard(((openCaseIdx ?? 0) + 1) % N_CARDS)
                    }
                    className="w-[46px] h-[46px] rounded-full border flex items-center justify-center transition-colors cursor-pointer"
                    style={{
                      borderColor: 'var(--line)',
                      backgroundColor: 'var(--glass)',
                      color: 'var(--fg)',
                    }}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Close Button */}
          <button
            type="button"
            aria-label="Đóng chi tiết"
            onClick={() => flightHooksRef.current?.closeCard()}
            className="w-[42px] h-[42px] rounded-full border flex items-center justify-center absolute top-[20px] md:top-[24px] right-[var(--gut)] z-[6] transition-all duration-300 cursor-pointer"
            style={{
              borderColor: 'var(--line)',
              backgroundColor: 'var(--glass-h)',
              color: 'var(--fg)',
              opacity: openCaseIdx !== null ? 1 : 0,
              transform: openCaseIdx !== null ? 'scale(1) rotate(0deg)' : 'scale(0.8) rotate(-45deg)',
              transitionDelay: openCaseIdx !== null ? '260ms' : '0ms',
              transitionTimingFunction: 'var(--spring)',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* 7. Index List Dialog */}
        <div
          role="dialog"
          aria-label="Mục lục 14 lát cắt thói quen đọc"
          aria-hidden={!indexOpen}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIndexOpen(false);
          }}
          className={`absolute left-[var(--gut)] top-[76px] md:top-[88px] bottom-[clamp(22px,4.5vh,44px)] z-[4] flex flex-col justify-end ${
            indexOpen ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
          style={{ width: 'min(480px, calc(100% - 2 * var(--gut)))' }}
        >
          <div
            ref={indexListRef}
            className={`max-h-full overflow-y-auto rounded-[22px] border px-4 py-2.5 md:px-[22px] md:py-3 transition-all duration-300 ${
              indexOpen
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-2.5 scale-[0.97]'
            }`}
            style={{
              borderColor: 'var(--line)',
              backgroundColor: theme === 'dark' ? 'rgba(13,8,9,0.88)' : 'rgba(245,243,242,0.92)',
              boxShadow: 'var(--shadow)',
              transformOrigin: 'bottom left',
              transitionTimingFunction: 'var(--ease)',
            }}
          >
            {READING_VORTEX_ITEMS.map((item, idx) => {
              const isCur = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => flightHooksRef.current?.scrollToCard(idx)}
                  onFocus={() => flightHooksRef.current?.scrollToCard(idx)}
                  onClick={() => flightHooksRef.current?.openCard(idx)}
                  className="w-full grid grid-cols-[24px_9px_auto_1fr_auto] items-center gap-3 py-[11px] border-b last:border-b-0 text-left group cursor-pointer transition-colors"
                  style={{
                    borderColor: 'var(--line)',
                    color: isCur ? 'var(--fg)' : 'var(--mute)',
                  }}
                >
                  <span className="text-[12px] tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
                  <span
                    className="w-[9px] h-[9px] rounded-full transition-transform duration-300 group-hover:scale-[1.35]"
                    style={{
                      backgroundColor: item.color,
                      transform: isCur ? 'scale(1.35)' : undefined,
                      transitionTimingFunction: 'var(--spring)',
                    }}
                  />
                  <span
                    className="text-[15px] md:text-[16px] font-bold transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[var(--fg)]"
                    style={{ fontStretch: '86%', color: isCur ? 'var(--fg)' : undefined }}
                  >
                    {item.brand}
                  </span>
                  <span className="hidden md:block text-[13.5px] opacity-80 truncate group-hover:text-[var(--fg)]">
                    {item.title}
                  </span>
                  <span className="text-[12px] tabular-nums justify-self-end group-hover:text-[var(--fg)]">
                    {item.year}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
