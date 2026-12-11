import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Bookmark, BookmarkCheck, ArrowLeft, ArrowRight, X, Sparkles, Compass, ChevronDown, BookOpen, Trash2 } from 'lucide-react';
import type { SpecializedGenreItem } from '../pages/GenresPage';
import type { PageId } from '../types';
import { getGenrePrintArtwork } from './genrePrintArt';

interface GenreGallery3DProps {
  genres: SpecializedGenreItem[];
  bookmarkedIds: string[];
  onToggleBookmark: (e: React.MouseEvent, id: string, title: string) => void;
  onJumpToCatalog: () => void;
  onNavigate: (page: PageId) => void;
}

interface Pose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

interface SlotMeta {
  genreIndex: number;
  angle: number;
  wall: 'outer' | 'inner';
  mesh: THREE.Mesh;
  group: THREE.Group;
}

type FrameStyle = 'unframed' | 'classic' | 'dark';

const R = 18;
const RIN = 12.2;
const H = 6.2;
const PW = 1.36;
const PH = (1.36 * 763) / 567;
const PY = 1.95;
const OUTER_COUNT = 36;
const INNER_COUNT = 24;
const STEP = (Math.PI * 2) / OUTER_COUNT;

const MOOD_LABELS: Record<string, string> = {
  adventure: 'Phiêu lưu',
  thoughtful: 'Suy ngẫm',
  dreamy: 'Mộng mơ',
  productive: 'Năng suất',
  confused: 'Tìm hướng đi',
  energetic: 'Nhiệt huyết',
  stressed: 'Giải tỏa căng thẳng',
  lonely: 'Lắng đọng',
  sad: 'Chữa lành nỗi buồn',
  bored: 'Tìm cảm hứng mới',
  ambitious: 'Tham vọng',
  curious: 'Tò mò khám phá',
};

const APPROACH_CHIPS = [
  'Đọc chậm 20 phút/ngày',
  'Ghi chú trích dẫn hay',
  'Thực hành thử thách 7 ngày',
  'Thảo luận cùng bạn đọc',
];

function easeOutQuart(t: number) {
  return 1 - Math.pow(1 - t, 4);
}
function easeOutQuad(t: number) {
  return 1 - Math.pow(1 - t, 2);
}
function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}
function easeOutExpo(t: number) {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(trimmed + '…').width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed.trimEnd() + '…';
}

function makeVerticalGradientTexture(stops: [number, string][]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [pos, col] of stops) grad.addColorStop(pos, col);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EFDAB8';
  ctx.fillRect(0, 0, 1024, 1024);
  const grad = ctx.createRadialGradient(512, 512, (512 * RIN) / R, 512, 512, 512);
  grad.addColorStop(0, '#EDD6B0');
  grad.addColorStop(0.55, '#F3E1C3');
  grad.addColorStop(1, '#EFDAB8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHaloTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.95)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(120,90,50,0.28)');
  grad.addColorStop(0.25, 'rgba(120,90,50,0.28)');
  grad.addColorStop(1, 'rgba(120,90,50,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawWallLabelCanvas(canvas: HTMLCanvasElement, genre: SpecializedGenreItem) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 640, 260);
  ctx.fillStyle = '#3A3550';
  ctx.textAlign = 'left';

  // Line 1: Category / Badge
  ctx.font = `500 46px "Newsreader", "Lora", Georgia, serif`;
  const kicker = fitText(ctx, genre.badge, 580);
  ctx.fillText(kicker, 30, 78);

  // Line 2: Genre title (italic serif)
  const cleanTitle = genre.title.split('/')[0].trim();
  ctx.font = `italic 400 44px "Newsreader", "Lora", Georgia, serif`;
  const fittedTitle = fitText(ctx, cleanTitle, 580);
  ctx.fillText(fittedTitle, 30, 146);

  // Line 3: Survey meta
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.font = `400 26px "DM Mono", "Be Vietnam Pro", monospace`;
  const shortStat = genre.popularRatio.split(' ').slice(0, 4).join(' ');
  const metaLine = fitText(ctx, `CHUYÊN ĐỀ 02 · ${shortStat.toUpperCase()}`, 580);
  ctx.fillText(metaLine, 30, 212);
  ctx.restore();
}

export default function GenreGallery3D({
  genres,
  bookmarkedIds,
  onToggleBookmark,
  onJumpToCatalog,
  onNavigate,
}: GenreGallery3DProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const detailImgRef = useRef<HTMLDivElement | null>(null);
  const flyerLayerRef = useRef<HTMLDivElement | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [focusedGenreIdx, setFocusedGenreIdx] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'gallery' | 'list' | 'detail'>('gallery');
  const [detailGenreIdx, setDetailGenreIdx] = useState<number>(0);
  const [detailsRevealed, setDetailsRevealed] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [hoveredSlot, setHoveredSlot] = useState<SlotMeta | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const reducedMotionRef = useRef(false);
  const isDrawerOpenRef = useRef(false);

  // Interactive detail sheet options
  const [selectedMoodChip, setSelectedMoodChip] = useState<string>('');
  const [selectedApproachChip, setSelectedApproachChip] = useState<string>(APPROACH_CHIPS[0]);
  const [frameStyle, setFrameStyle] = useState<FrameStyle>('classic');
  const [openAccordion, setOpenAccordion] = useState<number>(0);

  // Mutable Three.js controller refs to decouple RAF from React state re-renders
  const threeStateRef = useRef<{
    camera: THREE.PerspectiveCamera | null;
    renderer: THREE.WebGLRenderer | null;
    slots: SlotMeta[];
    focusedSlot: SlotMeta | null;
    lastGenreIndex: number;
    targetTh: number;
    pose: Pose;
    glide: {
      active: boolean;
      startTime: number;
      duration: number;
      from: Pose;
      to: Pose;
    };
    intro: {
      started: boolean;
      active: boolean;
      startTime: number;
      duration: number;
      fromTh: number;
      fromR: number;
      toPose: Pose;
    };
    isSmallPortrait: boolean;
    paused: boolean;
    stepToIndex: (dir: number) => void;
    stepBack: () => void;
    focusOnGenreInRoom: (genreIdx: number) => void;
    projectSlotScreenRect: (slot: SlotMeta) => DOMRect | null;
  }>({
    camera: null,
    renderer: null,
    slots: [],
    focusedSlot: null,
    lastGenreIndex: 0,
    targetTh: 0.14,
    pose: { th: 0.14, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 },
    glide: {
      active: false,
      startTime: 0,
      duration: 950,
      from: { th: 0.14, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 },
      to: { th: 0.14, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 },
    },
    intro: {
      started: false,
      active: false,
      startTime: 0,
      duration: 1400,
      fromTh: 0.3,
      fromR: 15.25,
      toPose: { th: 0.14, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 },
    },
    isSmallPortrait: false,
    paused: false,
    stepToIndex: () => {},
    stepBack: () => {},
    focusOnGenreInRoom: () => {},
    projectSlotScreenRect: () => null,
  });

  // Pre-generate procedural artwork & data URLs once
  const artworkList = useMemo(() => {
    return genres.map((g, idx) => getGenrePrintArtwork(g, idx));
  }, [genres]);

  // Keep Three.js render paused when List or Detail overlay covers the canvas
  useEffect(() => {
    threeStateRef.current.paused = viewMode !== 'gallery';
  }, [viewMode]);

  useEffect(() => {
    isDrawerOpenRef.current = isDrawerOpen;
  }, [isDrawerOpen]);

  // Run WAAPI Flyer animation from a source screen rect into the Detail Sheet print frame
  const runFlyerTransition = useCallback(
    (genreIdx: number, sourceRect: DOMRect | null) => {
      const layer = flyerLayerRef.current;
      const art = artworkList[genreIdx];
      if (!layer || !art || !art.dataUrl) return;

      const isReduced = reducedMotionRef.current;
      const durDetails = isReduced ? 0 : 1000;
      const durFly = isReduced ? 0 : 300;
      setDetailsRevealed(durDetails === 0);

      if (durDetails > 0) {
        window.setTimeout(() => {
          setDetailsRevealed(true);
        }, durDetails);
      }

      if (!sourceRect || durFly === 0) return;

      requestAnimationFrame(() => {
        const targetEl = detailImgRef.current;
        if (!targetEl) return;
        const targetRect = targetEl.getBoundingClientRect();
        if (targetRect.width <= 0 || targetRect.height <= 0) return;

        targetEl.style.opacity = '0';
        const flyer = document.createElement('div');
        flyer.style.position = 'fixed';
        flyer.style.left = `${sourceRect.left}px`;
        flyer.style.top = `${sourceRect.top}px`;
        flyer.style.width = `${sourceRect.width}px`;
        flyer.style.height = `${sourceRect.height}px`;
        flyer.style.backgroundImage = `url("${art.dataUrl}")`;
        flyer.style.backgroundSize = 'cover';
        flyer.style.backgroundPosition = 'center';
        flyer.style.boxShadow = '0 12px 36px rgba(58,53,80,0.18)';
        flyer.style.transformOrigin = 'top left';
        flyer.style.pointerEvents = 'none';
        flyer.style.zIndex = '95';
        layer.appendChild(flyer);

        const dx = targetRect.left - sourceRect.left;
        const dy = targetRect.top - sourceRect.top;
        const sx = targetRect.width / Math.max(1, sourceRect.width);
        const sy = targetRect.height / Math.max(1, sourceRect.height);

        const anim = flyer.animate(
          [
            { transform: 'translate3d(0px, 0px, 0px) scale(1, 1)' },
            { transform: `translate3d(${dx}px, ${dy}px, 0px) scale(${sx}, ${sy})` },
          ],
          {
            duration: durFly,
            easing: 'cubic-bezier(0.25, 0.75, 0.25, 1)',
            fill: 'forwards',
          }
        );

        anim.onfinish = () => {
          targetEl.style.opacity = '1';
          flyer.remove();
        };
      });
    },
    [artworkList]
  );

  const openDetailForGenre = useCallback(
    (genreIdx: number, sourceRect: DOMRect | null) => {
      const g = genres[genreIdx];
      if (!g) return;
      threeStateRef.current.lastGenreIndex = genreIdx;
      setDetailGenreIdx(genreIdx);
      setFocusedGenreIdx(genreIdx);
      setSelectedMoodChip(g.moods[0] || '');
      setOpenAccordion(0);
      setViewMode('detail');
      runFlyerTransition(genreIdx, sourceRect);
    },
    [genres, runFlyerTransition]
  );

  const handleReturnToGallery = useCallback(
    (genreIdx?: number) => {
      const idx = typeof genreIdx === 'number' ? genreIdx : threeStateRef.current.lastGenreIndex;
      setViewMode('gallery');
      setIsDrawerOpen(false);
      threeStateRef.current.focusOnGenreInRoom(idx);
    },
    []
  );

  // Main Three.js WebGL room lifecycle
  useEffect(() => {
    const host = canvasHostRef.current;
    const stage = stageRef.current;
    if (!host || !stage || genres.length === 0) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const smallQuery = window.matchMedia(
      '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)'
    );

    const updateResponsiveFlags = () => {
      const small = smallQuery.matches;
      setIsSmallScreen(small);
      reducedMotionRef.current = motionQuery.matches;
      setReducedMotion(motionQuery.matches);
      const isPortrait = window.innerHeight > window.innerWidth;
      threeStateRef.current.isSmallPortrait = small && isPortrait;
    };
    updateResponsiveFlags();

    const getWalkPose = (th: number): Pose => {
      if (threeStateRef.current.isSmallPortrait) {
        return { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 };
      }
      return { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
    };

    const getWalkOffset = () => {
      return threeStateRef.current.isSmallPortrait ? 0.14 + 0.9 * STEP : 0.14;
    };

    const getFocusPose = (slot: SlotMeta, currentTh: number): Pose => {
      // Pick the copy of slot.angle within +-pi of currentTh
      let a = slot.angle;
      while (a - currentTh > Math.PI) a -= Math.PI * 2;
      while (a - currentTh < -Math.PI) a += Math.PI * 2;

      const offsetDist = threeStateRef.current.isSmallPortrait ? 5.2 : 4.26;
      const yFocus = threeStateRef.current.isSmallPortrait ? PY - 1.05 : PY - 0.52;

      if (slot.wall === 'outer') {
        return { th: a, r: R - offsetDist, yaw: Math.PI / 2, y: yFocus, pitch: 0 };
      }
      return { th: a, r: RIN + offsetDist, yaw: -Math.PI / 2, y: yFocus, pitch: 0 };
    };

    // Detect software WebGL renderer to adjust quality & frame pacing per threejs skill
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') ||
        probeCanvas.getContext('webgl') ||
        probeCanvas.getContext('experimental-webgl');
      if (probeGl && 'getParameter' in probeGl) {
        const glCtx = probeGl as WebGLRenderingContext;
        const dbg = glCtx.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = String(
          dbg ? glCtx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : glCtx.getParameter(glCtx.RENDERER) || ''
        );
        if (/SwiftShader|llvmpipe|WARP|Software|Microsoft Basic Render/i.test(rendererStr)) {
          isSoftwareGl = true;
        }
      }
    } catch {
      isSoftwareGl = false;
    }

    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff9ec);
    scene.fog = new THREE.Fog(0xfff9ec, 10, 46);

    const camera = new THREE.PerspectiveCamera(width >= height ? 56 : 70, width / height, 0.05, 100);
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    threeStateRef.current.camera = camera;
    threeStateRef.current.renderer = renderer;

    // Optional lights matching spec
    const hemiLight = new THREE.HemisphereLight(0xfffdf6, 0xe9cfa6, 1.55);
    const ambLight = new THREE.AmbientLight(0xfff6e6, 0.55);
    scene.add(hemiLight, ambLight);

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const disposableTex: THREE.Texture[] = [];

    // Room surfaces
    const outerWallTex = makeVerticalGradientTexture([
      [0, '#F5EBD8'],
      [0.2, '#FBF3E3'],
      [0.6, '#FBF3E3'],
      [0.86, '#F8EDD9'],
      [1, '#EFDFC4'],
    ]);
    const innerPillarTex = makeVerticalGradientTexture([
      [0, '#F7EEDD'],
      [0.3, '#FFFAF0'],
      [0.8, '#FDF5E6'],
      [1, '#F1E1C6'],
    ]);
    const floorTex = makeFloorTexture();
    const haloTex = makeHaloTexture();
    const shadowTex = makeShadowTexture();
    disposableTex.push(outerWallTex, innerPillarTex, floorTex, haloTex, shadowTex);

    const outerGeo = new THREE.CylinderGeometry(R, R, H, 160, 1, true);
    const outerMat = new THREE.MeshBasicMaterial({ map: outerWallTex, side: THREE.BackSide });
    const outerWall = new THREE.Mesh(outerGeo, outerMat);
    outerWall.position.y = H / 2;
    scene.add(outerWall);

    const innerGeo = new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true);
    const innerMat = new THREE.MeshBasicMaterial({ map: innerPillarTex, side: THREE.FrontSide });
    const innerWall = new THREE.Mesh(innerGeo, innerMat);
    innerWall.position.y = H / 2;
    scene.add(innerWall);

    const floorGeo = new THREE.CircleGeometry(R, 160);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ceilGeo = new THREE.CircleGeometry(R, 160);
    const ceilMat = new THREE.MeshBasicMaterial({ color: 0xfaf1e0, side: THREE.BackSide });
    const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;
    scene.add(ceiling);

    disposableGeos.push(outerGeo, innerGeo, floorGeo, ceilGeo);
    disposableMats.push(outerMat, innerMat, floorMat, ceilMat);

    // Shared geometries & materials for framed artworks
    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const printTextures = artworkList.map((art) => {
      const tex = new THREE.CanvasTexture(art.canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      disposableTex.push(tex);
      return tex;
    });

    const printMaterials = printTextures.map((tex) => {
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      disposableMats.push(mat);
      return mat;
    });

    // Label textures (1 per genre, redrawn cleanly after document.fonts.ready)
    const labelCanvases: HTMLCanvasElement[] = [];
    const labelTextures: THREE.CanvasTexture[] = [];
    const labelMaterials: THREE.MeshBasicMaterial[] = [];

    genres.forEach((genre) => {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 260;
      drawWallLabelCanvas(c, genre);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
      labelCanvases.push(c);
      labelTextures.push(tex);
      labelMaterials.push(mat);
      disposableTex.push(tex);
      disposableMats.push(mat);
    });

    const haloGeo = new THREE.PlaneGeometry(2.1 * PW, 1.75 * PH);
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });

    const shadowGeo = new THREE.PlaneGeometry(1.25 * PW, 1.18 * PH);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });

    const frameGeo = new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06);
    const frameMat = new THREE.MeshBasicMaterial({ color: 0xd3aa72 });
    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const labelGeo = new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640);

    disposableGeos.push(haloGeo, shadowGeo, frameGeo, printGeo, labelGeo);
    disposableMats.push(haloMat, shadowMat, frameMat);

    const slots: SlotMeta[] = [];
    const clickablePrints: THREE.Mesh[] = [];

    const createFramedSlot = (
      angle: number,
      radius: number,
      wall: 'outer' | 'inner',
      genreIndex: number
    ) => {
      const group = new THREE.Group();
      const px = radius * Math.cos(angle);
      const pz = radius * Math.sin(angle);
      group.position.set(px, 0, pz);
      if (wall === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(px * 2, 0, pz * 2);
      }

      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(0, PY + 0.05, 0.005);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0.05, PY - 0.06, 0.01);

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.045);

      const printMesh = new THREE.Mesh(printGeo, printMaterials[genreIndex]);
      printMesh.position.set(0, PY, 0.077);

      const labelMesh = new THREE.Mesh(labelGeo, labelMaterials[genreIndex]);
      labelMesh.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);

      group.add(halo, shadow, frame, printMesh, labelMesh);
      scene.add(group);

      const meta: SlotMeta = {
        genreIndex,
        angle,
        wall,
        mesh: printMesh,
        group,
      };
      printMesh.userData.slotMeta = meta;
      slots.push(meta);
      clickablePrints.push(printMesh);
    };

    for (let s = 0; s < OUTER_COUNT; s++) {
      createFramedSlot(s * STEP, 17.98, 'outer', s % genres.length);
    }
    for (let k = 0; k < INNER_COUNT; k++) {
      createFramedSlot((k + 0.5) * ((Math.PI * 2) / INNER_COUNT), 12.22, 'inner', (k + 4) % genres.length);
    }

    threeStateRef.current.slots = slots;

    // Initial walk pose & intro setup
    const startD = getWalkOffset();
    const initialWalk = getWalkPose(startD);
    threeStateRef.current.targetTh = startD;
    threeStateRef.current.pose = { ...initialWalk };
    threeStateRef.current.intro = {
      started: false,
      active: false,
      startTime: 0,
      duration: motionQuery.matches ? 0 : 1400,
      fromTh: startD + 0.16,
      fromR: initialWalk.r - 0.35,
      toPose: { ...initialWalk },
    };

    const startEntrance = () => {
      if (threeStateRef.current.intro.started) return;
      threeStateRef.current.intro.started = true;
      // Refresh wall labels with loaded Google Fonts
      genres.forEach((genre, idx) => {
        drawWallLabelCanvas(labelCanvases[idx], genre);
        labelTextures[idx].needsUpdate = true;
      });
      if (!motionQuery.matches) {
        threeStateRef.current.intro.active = true;
        threeStateRef.current.intro.startTime = performance.now();
        threeStateRef.current.pose.th = threeStateRef.current.intro.fromTh;
        threeStateRef.current.pose.r = threeStateRef.current.intro.fromR;
      }
      setIsReady(true);
    };

    let failsafeTimer = window.setTimeout(startEntrance, 3500);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          window.clearTimeout(failsafeTimer);
          startEntrance();
        })
        .catch(() => {
          startEntrance();
        });
    } else {
      startEntrance();
    }

    // Reusable pre-allocated vectors (zero GC allocations inside render loop)
    const _camPos = new THREE.Vector3();
    const _camDir = new THREE.Vector3();
    const _camLook = new THREE.Vector3();
    const _projVec = new THREE.Vector3();
    const _cornerLocal = [
      new THREE.Vector3(-PW / 2, -PH / 2, 0),
      new THREE.Vector3(PW / 2, -PH / 2, 0),
      new THREE.Vector3(-PW / 2, PH / 2, 0),
      new THREE.Vector3(PW / 2, PH / 2, 0),
    ];

    const applyCameraPose = (p: Pose) => {
      const cosT = Math.cos(p.th);
      const sinT = Math.sin(p.th);
      const tanX = sinT;
      const tanZ = -cosT;
      const normX = cosT;
      const normZ = sinT;

      const cosY = Math.cos(p.yaw);
      const sinY = Math.sin(p.yaw);
      _camDir.set(cosY * tanX + sinY * normX, 0, cosY * tanZ + sinY * normZ);

      _camPos.set(p.r * cosT, p.y, p.r * sinT);
      _camLook.set(_camPos.x + _camDir.x, _camPos.y + p.pitch, _camPos.z + _camDir.z);

      camera.position.copy(_camPos);
      camera.lookAt(_camLook);
    };

    const projectSlotScreenRect = (slot: SlotMeta): DOMRect | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      slot.mesh.updateWorldMatrix(true, false);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < 4; i++) {
        _projVec.copy(_cornerLocal[i]).applyMatrix4(slot.mesh.matrixWorld).project(camera);
        const sx = rect.left + ((_projVec.x + 1) / 2) * rect.width;
        const sy = rect.top + ((-_projVec.y + 1) / 2) * rect.height;
        minX = Math.min(minX, sx);
        minY = Math.min(minY, sy);
        maxX = Math.max(maxX, sx);
        maxY = Math.max(maxY, sy);
      }
      if (!Number.isFinite(minX)) return null;
      return new DOMRect(minX, minY, Math.max(12, maxX - minX), Math.max(12, maxY - minY));
    };
    threeStateRef.current.projectSlotScreenRect = projectSlotScreenRect;

    const startGlide = (toPose: Pose) => {
      const st = threeStateRef.current;
      if (motionQuery.matches) {
        st.glide.active = false;
        st.pose = { ...toPose };
        st.targetTh = toPose.th;
        return;
      }
      st.glide = {
        active: true,
        startTime: performance.now(),
        duration: 950,
        from: { ...st.pose },
        to: { ...toPose },
      };
    };

    const stepBack = () => {
      const st = threeStateRef.current;
      if (!st.focusedSlot) return;
      st.focusedSlot = null;
      setIsFocused(false);
      const nextWalkTh = st.pose.th + getWalkOffset();
      st.targetTh = nextWalkTh;
      startGlide(getWalkPose(nextWalkTh));
    };
    threeStateRef.current.stepBack = stepBack;

    const focusSlot = (slot: SlotMeta) => {
      const st = threeStateRef.current;
      st.intro.active = false;
      st.focusedSlot = slot;
      st.lastGenreIndex = slot.genreIndex;
      setFocusedGenreIdx(slot.genreIndex);
      setIsFocused(true);
      const targetPose = getFocusPose(slot, st.pose.th);
      st.targetTh = targetPose.th;
      startGlide(targetPose);
    };

    const focusOnGenreInRoom = (genreIdx: number) => {
      const st = threeStateRef.current;
      const candidates = st.slots.filter((s) => s.wall === 'outer' && s.genreIndex === genreIdx);
      if (candidates.length === 0) return;
      let best = candidates[0];
      let bestDist = Infinity;
      for (const c of candidates) {
        let diff = c.angle - st.pose.th;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < bestDist) {
          bestDist = Math.abs(diff);
          best = c;
        }
      }
      focusSlot(best);
    };
    threeStateRef.current.focusOnGenreInRoom = focusOnGenreInRoom;

    const stepToIndex = (dir: number) => {
      const st = threeStateRef.current;
      if (st.focusedSlot) {
        stepBack();
      }
      st.intro.active = false;
      const d = getWalkOffset();
      st.targetTh = (Math.round((st.targetTh - d) / STEP) - dir) * STEP + d;
    };
    threeStateRef.current.stepToIndex = stepToIndex;

    // Raycaster & input handling
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let dragActive = false;
    let dragMoved = false;
    let downX = 0;
    let downY = 0;
    let downTh = 0;
    let lastHoverTime = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (threeStateRef.current.paused) return;
      dragActive = true;
      dragMoved = false;
      downX = e.clientX;
      downY = e.clientY;
      downTh = threeStateRef.current.targetTh;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (threeStateRef.current.paused) return;

      if (dragActive) {
        const dx = e.clientX - downX;
        const dy = e.clientY - downY;
        if (!dragMoved && Math.hypot(dx, dy) > 6) {
          dragMoved = true;
          if (threeStateRef.current.focusedSlot) {
            stepBack();
            downTh = threeStateRef.current.targetTh;
          }
          threeStateRef.current.intro.active = false;
          threeStateRef.current.glide.active = false;
        }
        if (dragMoved) {
          const factor = smallQuery.matches ? 0.0042 : 0.0022;
          const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
          threeStateRef.current.targetTh = downTh + delta * factor;
          setHoveredSlot(null);
          return;
        }
      }

      // Throttled hover raycast (20fps)
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(clickablePrints, false);
      if (hits.length > 0 && hits[0].distance < 26) {
        const meta = hits[0].object.userData.slotMeta as SlotMeta | undefined;
        if (meta) {
          setHoveredSlot(meta);
          setHoverPos({ x: e.clientX, y: e.clientY });
          return;
        }
      }
      setHoveredSlot(null);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!dragActive) return;
      dragActive = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
      if (dragMoved || threeStateRef.current.paused) return;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(clickablePrints, false);
      if (hits.length > 0 && hits[0].distance < 26) {
        const meta = hits[0].object.userData.slotMeta as SlotMeta | undefined;
        if (meta) {
          if (threeStateRef.current.focusedSlot === meta) {
            const rect = projectSlotScreenRect(meta);
            openDetailForGenre(meta.genreIndex, rect);
          } else {
            focusSlot(meta);
          }
          return;
        }
      }
      if (threeStateRef.current.focusedSlot) {
        stepBack();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (threeStateRef.current.paused) return;
      // Allow horizontal wheel OR vertical wheel on canvas to walk along the corridor
      e.preventDefault();
      if (threeStateRef.current.focusedSlot) {
        stepBack();
      }
      threeStateRef.current.intro.active = false;
      const mult = e.deltaMode === 1 ? 33 : 1;
      const primary = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      threeStateRef.current.targetTh -= primary * mult * 0.0016;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isDrawerOpenRef.current) {
        if (e.key === 'Escape') {
          setIsDrawerOpen(false);
        }
        return;
      }
      if (threeStateRef.current.paused) {
        if (e.key === 'Escape') {
          setViewMode('gallery');
        }
        return;
      }
      if (e.key === 'Escape') {
        stepBack();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepToIndex(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepToIndex(-1);
      }
    };

    const handleResize = () => {
      updateResponsiveFlags();
      const nw = Math.max(1, host.clientWidth);
      const nh = Math.max(1, host.clientHeight);
      camera.fov = nw >= nh ? 56 : 70;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(nw, nh);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    domEl.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    domEl.addEventListener('webglcontextlost', handleContextLost);

    // Animation loop with software GL pacing
    let rafId = 0;
    let softTimerId = 0;
    let prevTime = performance.now();
    let disposed = false;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const st = threeStateRef.current;

      if (!st.paused) {
        if (st.intro.active) {
          const t = Math.min(1, (now - st.intro.startTime) / Math.max(1, st.intro.duration));
          const k = easeOutExpo(t);
          st.pose.th = st.intro.fromTh + (st.intro.toPose.th - st.intro.fromTh) * k;
          st.pose.r = st.intro.fromR + (st.intro.toPose.r - st.intro.fromR) * k;
          st.pose.yaw = st.intro.toPose.yaw;
          st.pose.y = st.intro.toPose.y;
          st.pose.pitch = st.intro.toPose.pitch;
          st.targetTh = st.pose.th;
          if (t >= 1) st.intro.active = false;
        } else if (st.glide.active) {
          const t = Math.min(1, (now - st.glide.startTime) / Math.max(1, st.glide.duration));
          const kTh = easeOutQuart(t);
          const kYaw = easeOutQuad(t);
          const kBody = easeOutCubic(t);

          // Shortest angular delta for yaw
          let dyaw = st.glide.to.yaw - st.glide.from.yaw;
          while (dyaw > Math.PI) dyaw -= Math.PI * 2;
          while (dyaw < -Math.PI) dyaw += Math.PI * 2;

          st.pose.th = st.glide.from.th + (st.glide.to.th - st.glide.from.th) * kTh;
          st.pose.yaw = st.glide.from.yaw + dyaw * kYaw;
          st.pose.r = st.glide.from.r + (st.glide.to.r - st.glide.from.r) * kBody;
          st.pose.y = st.glide.from.y + (st.glide.to.y - st.glide.from.y) * kBody;
          st.pose.pitch = st.glide.from.pitch + (st.glide.to.pitch - st.glide.from.pitch) * kBody;
          st.targetTh = st.pose.th;

          if (t >= 1) {
            st.glide.active = false;
            st.pose = { ...st.glide.to };
          }
        } else if (!st.focusedSlot) {
          const walkBase = getWalkPose(st.targetTh);
          if (motionQuery.matches) {
            st.pose.th = st.targetTh;
          } else {
            const alpha = 1 - Math.exp(-dt / 0.36);
            st.pose.th += (st.targetTh - st.pose.th) * alpha;
          }
          st.pose.r += (walkBase.r - st.pose.r) * 0.14;
          st.pose.yaw += (walkBase.yaw - st.pose.yaw) * 0.14;
          st.pose.y += (walkBase.y - st.pose.y) * 0.14;
          st.pose.pitch += (walkBase.pitch - st.pose.pitch) * 0.14;
        }

        applyCameraPose(st.pose);
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        softTimerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 32);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(softTimerId);
      window.clearTimeout(failsafeTimer);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      domEl.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('webglcontextlost', handleContextLost);

      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTex.forEach((t) => t.dispose());
      renderer.dispose();
      if (domEl.parentNode === host) {
        host.removeChild(domEl);
      }
    };
  }, [genres, artworkList, openDetailForGenre]);

  const activeDetailGenre = genres[detailGenreIdx] || genres[0];
  const bookmarkedGenres = useMemo(
    () => genres.filter((g) => bookmarkedIds.includes(g.id)),
    [genres, bookmarkedIds]
  );

  // Next 4 collection genres starting at activeDetailGenre
  const collectionCards = useMemo(() => {
    const out: { genre: SpecializedGenreItem; idx: number }[] = [];
    for (let offset = 0; offset < 4; offset++) {
      const idx = (detailGenreIdx + offset) % genres.length;
      out.push({ genre: genres[idx], idx });
    }
    return out;
  }, [genres, detailGenreIdx]);

  return (
    <div
      ref={stageRef}
      className="relative w-full overflow-hidden bg-[#FFF9EC] text-[#3A3550] select-none"
      style={{
        height: viewMode === 'gallery' ? 'calc(100svh - 80px)' : 'calc(100svh - 80px)',
        minHeight: '610px',
      }}
    >
      {/* Hidden flyer layer for Web Animations API print-to-detail flights */}
      <div ref={flyerLayerRef} className="fixed inset-0 pointer-events-none z-[95]" />

      {/* Dedicated Three.js Canvas Mount (isolated from React children) */}
      <div
        ref={canvasHostRef}
        className={`absolute inset-0 w-full h-full touch-none ${
          hoveredSlot ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Load Veil fading out once fonts + canvas textures settle */}
      <div
        ref={veilRef}
        className={`absolute inset-0 bg-[#FFF9EC] pointer-events-none transition-opacity duration-[900ms] ease-out z-10 ${
          isReady ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Hover Pill ("KHÁM PHÁ THỂ LOẠI") - strictly NO backdrop-blur over WebGL */}
      {viewMode === 'gallery' && (hoveredSlot || (isFocused && isSmallScreen)) && (
        <button
          type="button"
          onClick={() => {
            const slot = hoveredSlot || threeStateRef.current.focusedSlot;
            if (slot) {
              const rect = threeStateRef.current.projectSlotScreenRect(slot);
              openDetailForGenre(slot.genreIndex, rect);
            } else {
              openDetailForGenre(focusedGenreIdx, null);
            }
          }}
          style={
            hoveredSlot && !isSmallScreen
              ? {
                  left: `${hoverPos.x}px`,
                  top: `${hoverPos.y}px`,
                  transform: 'translate(-50%, -140%)',
                }
              : {
                  left: '50%',
                  top: '55%',
                  transform: 'translate(-50%, -50%)',
                }
          }
          className="fixed z-30 bg-[#1e1b2b] text-[#FFF9EC] px-4 py-2 rounded-full text-[11px] uppercase tracking-[0.14em] shadow-lg transition-opacity duration-150 pointer-events-auto cursor-pointer"
        >
          <span style={{ fontFamily: '"DM Mono", monospace' }}>
            {isFocused ? 'MỞ CHI TIẾT THỂ LOẠI' : 'NHẤP ĐỂ XEM GẦN'}
          </span>
        </button>
      )}

      {/* GALLERY HUD OVERLAY (Fades out smoothly when List or Detail sheet opens) */}
      <div
        className={`absolute inset-0 z-20 pointer-events-none transition-opacity duration-300 ${
          viewMode === 'gallery' ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
      >
        {/* Top-Right Collection Drawer Button (NO backdrop-blur over WebGL) */}
        <div className="absolute top-4 right-4 sm:top-6 sm:right-7 flex items-center gap-2.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-[#3A3550]/35 bg-[#FFF9EC] hover:bg-[#FCEB93] text-[#3A3550] text-[11px] uppercase tracking-[0.12em] transition-colors shadow-xs cursor-pointer"
            style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
          >
            <Bookmark size={14} />
            <span>TỦ QUAN TÂM</span>
            {bookmarkedIds.length > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#3A3550] text-[#FFF9EC] text-[10px]">
                {bookmarkedIds.length}
              </span>
            )}
          </button>
        </div>

        {/* Left Navigation Arrows (Zestwell 50u circles stacked vertically on desktop, side-by-side on mobile) */}
        <div
          className={`pointer-events-auto flex ${
            isSmallScreen
              ? 'flex-row gap-2.5 absolute left-4 bottom-6'
              : 'flex-col gap-2.5 absolute left-7 top-[32%]'
          }`}
        >
          <button
            type="button"
            onClick={() => threeStateRef.current.stepToIndex(-1)}
            aria-label="Đi lùi trong hành lang"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-[1.5px] border-[#3A3550] bg-[#FFF9EC]/90 hover:bg-[#3A3550] text-[#3A3550] hover:text-[#FFF9EC] flex items-center justify-center transition-colors duration-250 cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => threeStateRef.current.stepToIndex(1)}
            aria-label="Đi tới trong hành lang"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-[1.5px] border-[#3A3550] bg-[#FFF9EC]/90 hover:bg-[#3A3550] text-[#3A3550] hover:text-[#FFF9EC] flex items-center justify-center transition-colors duration-250 cursor-pointer"
          >
            <ArrowRight size={18} />
          </button>
        </div>

        {/* Right-aligned Hint Text */}
        <div
          className={`pointer-events-none uppercase text-[#3A3550] tracking-[0.12em] leading-[1.65] text-[11px] ${
            isSmallScreen
              ? 'absolute top-4 left-4 text-left max-w-[58vw]'
              : 'absolute right-7 bottom-[198px] text-right'
          }`}
          style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
        >
          <div className="overflow-hidden">
            <span
              className={`block transition-transform duration-1000 ease-[cubic-bezier(.2,.7,.2,1)] ${
                isReady ? 'translate-y-0' : 'translate-y-[105%]'
              }`}
              style={{ transitionDelay: reducedMotion ? '0ms' : '250ms' }}
            >
              {isFocused ? 'NHẤP LẠI VÀO TRANH ĐỂ MỞ CHI TIẾT' : 'CUỘN HOẶC KÉO ĐỂ DẠO QUANH HÀNH LANG'}
            </span>
          </div>
          <div className="overflow-hidden">
            <span
              className={`block transition-transform duration-1000 ease-[cubic-bezier(.2,.7,.2,1)] ${
                isReady ? 'translate-y-0' : 'translate-y-[105%]'
              }`}
              style={{ transitionDelay: reducedMotion ? '0ms' : '310ms' }}
            >
              {isFocused ? 'NHẤN ESC HOẶC KÉO ĐỂ LÙI LẠI' : 'NHẤP VÀO MỘT THỂ LOẠI ĐỂ XEM GẦN'}
            </span>
          </div>
        </div>

        {/* GALLERY | LIST Pill Toggle */}
        <div
          className={`pointer-events-auto inline-flex items-center p-0.5 rounded-full border border-[#3A3550]/35 bg-[#FFF9EC]/95 ${
            isSmallScreen ? 'absolute right-4 bottom-6' : 'absolute right-7 bottom-[142px]'
          }`}
          style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
        >
          <button
            type="button"
            onClick={() => setViewMode('gallery')}
            className="px-3.5 py-1.5 rounded-full text-[11px] tracking-[0.12em] uppercase bg-[#3A3550] text-[#FFF9EC] cursor-pointer"
          >
            PHÒNG TRANH
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="px-3.5 py-1.5 rounded-full text-[11px] tracking-[0.12em] uppercase text-[#3A3550] hover:bg-[#FCEB93]/60 transition-colors cursor-pointer"
          >
            DANH SÁCH
          </button>
        </div>

        {/* Bottom-Left Giant Condensed Caption Block */}
        <div
          className={`pointer-events-auto ${
            isSmallScreen ? 'absolute left-4 right-4 bottom-24' : 'absolute left-6 bottom-6 right-7'
          }`}
        >
          <div className="overflow-hidden mb-1.5 sm:mb-2">
            <div
              className={`text-[11px] sm:text-xs tracking-[0.14em] uppercase text-[#3A3550] transition-transform duration-1000 ease-[cubic-bezier(.2,.7,.2,1)] ${
                isReady ? 'translate-y-0' : 'translate-y-[105%]'
              }`}
              style={{
                fontFamily: '"DM Mono", "Be Vietnam Pro", monospace',
                transitionDelay: reducedMotion ? '0ms' : '370ms',
              }}
            >
              CHUYÊN ĐỀ 02 · BẠN ĐANG DẠO QUA
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end gap-3 md:gap-6">
            <div className="overflow-hidden">
              <h1
                className={`font-semibold uppercase text-[#3A3550] leading-[0.86] tracking-[0.005em] whitespace-nowrap origin-bottom-left transition-transform duration-1000 ease-[cubic-bezier(.2,.7,.2,1)] ${
                  isReady ? 'translate-y-0' : 'translate-y-[105%]'
                }`}
                style={{
                  fontFamily: '"Oswald", "Inter Tight", sans-serif',
                  fontSize: isSmallScreen ? 'clamp(44px, 12vw, 76px)' : 'clamp(64px, 8.2vw, 132px)',
                  transform: isSmallScreen
                    ? isReady
                      ? 'translateY(0)'
                      : 'translateY(105%)'
                    : `${isReady ? 'translateY(0)' : 'translateY(105%)'} scaleX(0.855)`,
                  transitionDelay: reducedMotion ? '0ms' : '430ms',
                }}
              >
                GU ĐỌC GIỚI TRẺ
              </h1>
            </div>

            <div className="overflow-hidden md:mb-2">
              <button
                type="button"
                onClick={onJumpToCatalog}
                className={`inline-flex items-center gap-2 pb-1 border-b border-[#3A3550] text-[11px] sm:text-xs uppercase tracking-[0.12em] text-[#3A3550] hover:text-[#8C4328] hover:border-[#8C4328] transition-all duration-1000 cursor-pointer ${
                  isReady ? 'translate-y-0' : 'translate-y-[105%]'
                }`}
                style={{
                  fontFamily: '"DM Mono", "Be Vietnam Pro", monospace',
                  transitionDelay: reducedMotion ? '0ms' : '490ms',
                }}
              >
                <span>KHÁM PHÁ BẢN ĐỒ & MOOD PICKER</span>
                <ChevronDown size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* LIST VIEW OVERLAY (12 Genre Cards on #FFF9EF warm paper) */}
      {viewMode === 'list' && (
        <section className="fixed inset-0 top-20 z-40 bg-[#FFF9EF] text-[#3A3550] overflow-y-auto px-5 sm:px-10 lg:px-14 py-10">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[#3A3550]/15">
              <div>
                <p
                  className="text-[11px] uppercase tracking-[0.14em] text-[#3A3550]/60 mb-1"
                  style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                >
                  CHUYÊN ĐỀ 02 · TỔNG HỢP PHÒNG TRANH
                </p>
                <h2
                  className="text-3xl sm:text-4xl font-semibold uppercase tracking-wide"
                  style={{ fontFamily: '"Oswald", "Inter Tight", sans-serif' }}
                >
                  GU ĐỌC GIỚI TRẺ — TẤT CẢ {genres.length} THỂ LOẠI
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#3A3550]/35 bg-[#F9E3DF] text-[#3A3550] text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                  style={{ fontFamily: '"DM Mono", monospace' }}
                >
                  <Bookmark size={14} />
                  <span>TỦ QUAN TÂM ({bookmarkedIds.length})</span>
                </button>

                <div
                  className="inline-flex items-center p-0.5 rounded-full border border-[#3A3550]/35 bg-[#FFF9EC]"
                  style={{ fontFamily: '"DM Mono", monospace' }}
                >
                  <button
                    type="button"
                    onClick={() => handleReturnToGallery()}
                    className="px-4 py-1.5 rounded-full text-[11px] uppercase tracking-[0.12em] text-[#3A3550] hover:bg-[#FCEB93]/60 cursor-pointer"
                  >
                    PHÒNG TRANH
                  </button>
                  <button
                    type="button"
                    className="px-4 py-1.5 rounded-full text-[11px] uppercase tracking-[0.12em] bg-[#3A3550] text-[#FFF9EC] cursor-pointer"
                  >
                    DANH SÁCH
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setViewMode('gallery');
                    window.setTimeout(() => onJumpToCatalog(), 80);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3A3550] text-[#FFF9EC] text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                  style={{ fontFamily: '"DM Mono", monospace' }}
                >
                  <span>BẢN ĐỒ & BIỂU ĐỒ</span>
                  <ChevronDown size={14} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10 pt-10 pb-16">
              {genres.map((genre, idx) => {
                const art = artworkList[idx];
                const isSaved = bookmarkedIds.includes(genre.id);
                return (
                  <div
                    key={genre.id}
                    className="group cursor-pointer flex flex-col"
                    onClick={(e) => {
                      const imgBox = (e.currentTarget.querySelector('[data-art-box]') as HTMLElement | null)?.getBoundingClientRect() || null;
                      openDetailForGenre(idx, imgBox);
                    }}
                  >
                    <div
                      data-art-box
                      className="relative aspect-[3/4] w-full bg-[#F6EAD8] p-2.5 shadow-[0_6px_24px_rgba(58,53,80,0.08)] transition-transform duration-350 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:-translate-y-1.5"
                    >
                      {art?.dataUrl && (
                        <img
                          src={art.dataUrl}
                          alt={genre.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <button
                        type="button"
                        onClick={(e) => onToggleBookmark(e, genre.id, genre.title)}
                        aria-label={`Lưu thể loại ${genre.title}`}
                        className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-[#3A3550] text-[#FCEB93] border-[#3A3550]'
                            : 'bg-[#FFF9EC]/90 text-[#3A3550] border-[#3A3550]/25 hover:bg-[#FCEB93]'
                        }`}
                      >
                        {isSaved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                      </button>
                    </div>

                    <div className="pt-3.5">
                      <h3
                        className="text-base font-medium text-[#3A3550] leading-snug group-hover:text-[#8C4328] transition-colors"
                        style={{ fontFamily: '"Newsreader", "Lora", Georgia, serif' }}
                      >
                        {genre.title}
                      </h3>
                      <p
                        className="text-sm italic text-[#3A3550]/70 mt-0.5 line-clamp-1"
                        style={{ fontFamily: '"Newsreader", "Lora", Georgia, serif' }}
                      >
                        {genre.subtitle}
                      </p>
                      <p
                        className="text-[11px] uppercase tracking-[0.08em] text-[#3A3550]/60 mt-1.5"
                        style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                      >
                        {genre.popularRatio}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* DETAIL PRINT PAGE SHEET (Zestwell #page two-column sticky editorial view) */}
      {viewMode === 'detail' && activeDetailGenre && (
        <section className="fixed inset-0 top-20 z-40 bg-[#FFF9EF] text-[#3A3550] overflow-y-auto">
          {/* Top sticky mini-bar inside Print Page */}
          <div className="sticky top-0 z-20 flex items-center justify-between px-5 sm:px-10 py-3.5 bg-[#FFF9EF] border-b border-[#3A3550]/15">
            <button
              type="button"
              onClick={() => handleReturnToGallery(detailGenreIdx)}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#3A3550] hover:text-[#8C4328] cursor-pointer"
              style={{ fontFamily: '"DM Mono", monospace' }}
            >
              <ArrowLeft size={15} />
              <span>QUAY LẠI PHÒNG TRANH 3D</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="px-3.5 py-1.5 rounded-full border border-[#3A3550]/35 text-[11px] uppercase tracking-[0.12em] hover:bg-[#FCEB93]/60 transition-colors cursor-pointer"
                style={{ fontFamily: '"DM Mono", monospace' }}
              >
                TẤT CẢ 12 THỂ LOẠI
              </button>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F9E3DF] border border-[#3A3550]/30 text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                style={{ fontFamily: '"DM Mono", monospace' }}
              >
                <Bookmark size={13} />
                <span>TỦ QUAN TÂM ({bookmarkedIds.length})</span>
              </button>
            </div>
          </div>

          <div className="max-w-6xl mx-auto px-5 sm:px-10 pt-10 pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              {/* LEFT STICKY COLUMN: Framed Print + Meta */}
              <div className="lg:col-span-5 lg:sticky lg:top-20 flex flex-col items-center">
                <div
                  ref={detailImgRef}
                  className="w-full max-w-[360px] aspect-[3/4.08] transition-all duration-300"
                  style={{
                    backgroundColor: '#F6EAD8',
                    padding: frameStyle === 'unframed' ? '12px' : '16px',
                    border:
                      frameStyle === 'classic'
                        ? '10px solid #C99A63'
                        : frameStyle === 'dark'
                        ? '12px solid #1d1b24'
                        : '1px solid rgba(58,53,80,0.15)',
                    boxShadow: '0 10px 35px rgba(58,53,80,0.09)',
                  }}
                >
                  {artworkList[detailGenreIdx]?.dataUrl && (
                    <img
                      src={artworkList[detailGenreIdx].dataUrl}
                      alt={activeDetailGenre.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                {/* Meta row below print */}
                <div
                  className={`w-full max-w-[360px] flex items-center justify-between pt-5 text-[11px] uppercase tracking-[0.1em] text-[#3A3550]/75 transition-opacity duration-200 ${
                    detailsRevealed ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                >
                  <span>
                    {String(detailGenreIdx + 1).padStart(2, '0')} / {genres.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleReturnToGallery(detailGenreIdx)}
                    className="inline-flex items-center gap-1.5 hover:text-[#3A3550] underline underline-offset-4 cursor-pointer"
                  >
                    <Compass size={14} />
                    <span>XEM TRONG PHÒNG 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onToggleBookmark(e, activeDetailGenre.id, activeDetailGenre.title)}
                    aria-label="Lưu thể loại"
                    className="p-1 hover:text-[#8C4328] cursor-pointer"
                  >
                    {bookmarkedIds.includes(activeDetailGenre.id) ? (
                      <BookmarkCheck size={16} />
                    ) : (
                      <Bookmark size={16} />
                    )}
                  </button>
                </div>
              </div>

              {/* RIGHT COLUMN: Genre Specifications, Interactive Chips & Accordions */}
              <div
                className={`lg:col-span-7 transition-opacity duration-200 ${
                  detailsRevealed ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <span
                  className="inline-block text-[11px] uppercase tracking-[0.14em] px-2.5 py-1 bg-[#FCEB93] border border-[#3A3550]/30 mb-3"
                  style={{ fontFamily: '"DM Mono", monospace' }}
                >
                  {activeDetailGenre.badge} · {activeDetailGenre.popularRatio}
                </span>

                <h2
                  className="text-3xl sm:text-5xl font-semibold uppercase leading-[1.05] text-[#3A3550]"
                  style={{ fontFamily: '"Oswald", "Inter Tight", sans-serif' }}
                >
                  {activeDetailGenre.title}
                </h2>

                <p
                  className="text-lg sm:text-xl italic text-[#3A3550]/85 mt-2"
                  style={{ fontFamily: '"Newsreader", "Lora", Georgia, serif' }}
                >
                  {activeDetailGenre.subtitle}
                </p>

                <p className="text-sm sm:text-[15px] leading-relaxed text-[#3A3550]/75 mt-5 max-w-xl font-lora">
                  {activeDetailGenre.description}
                </p>

                {/* Option Group 1: Mood Chips */}
                <div className="mt-7 space-y-5">
                  <div>
                    <div
                      className="text-[11px] uppercase tracking-[0.1em] mb-2.5"
                      style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                    >
                      <span className="font-medium text-[#3A3550]">TÂM TRẠNG PHÙ HỢP</span>{' '}
                      <span className="text-[#3A3550]/60">
                        · {MOOD_LABELS[selectedMoodChip] || selectedMoodChip}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {activeDetailGenre.moods.map((m) => {
                        const active = selectedMoodChip === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setSelectedMoodChip(m)}
                            className={`px-3.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FCEB93] border-[#3A3550] text-[#3A3550]'
                                : 'bg-transparent border-[#3A3550]/35 text-[#3A3550]/85 hover:border-[#3A3550]'
                            }`}
                            style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                          >
                            {MOOD_LABELS[m] || m}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Option Group 2: Reading Approach Chips */}
                  <div>
                    <div
                      className="text-[11px] uppercase tracking-[0.1em] mb-2.5"
                      style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                    >
                      <span className="font-medium text-[#3A3550]">CÁCH TIẾP CẬN GỢI Ý</span>{' '}
                      <span className="text-[#3A3550]/60">· {selectedApproachChip}</span>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {APPROACH_CHIPS.map((chip) => {
                        const active = selectedApproachChip === chip;
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setSelectedApproachChip(chip)}
                            className={`px-3.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FCEB93] border-[#3A3550] text-[#3A3550]'
                                : 'bg-transparent border-[#3A3550]/35 text-[#3A3550]/85 hover:border-[#3A3550]'
                            }`}
                            style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Option Group 3: Frame Thumbnail Chips (Unframed / Classic Oak / Dark Ink) */}
                  <div>
                    <div
                      className="text-[11px] uppercase tracking-[0.1em] mb-2.5"
                      style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                    >
                      <span className="font-medium text-[#3A3550]">KIỂU TRÌNH BÀY KHUNG TRANH</span>{' '}
                      <span className="text-[#3A3550]/60">
                        ·{' '}
                        {frameStyle === 'unframed'
                          ? 'Không khung'
                          : frameStyle === 'classic'
                          ? 'Khung sồi cổ điển'
                          : 'Khung mực đậm'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 max-w-md">
                      {(
                        [
                          { id: 'unframed', label: 'Không khung', border: '1px solid rgba(58,53,80,0.2)' },
                          { id: 'classic', label: 'Khung sồi', border: '4px solid #C99A63' },
                          { id: 'dark', label: 'Khung mực', border: '5px solid #1d1b24' },
                        ] as { id: FrameStyle; label: string; border: string }[]
                      ).map((opt) => {
                        const active = frameStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFrameStyle(opt.id)}
                            className={`p-3 flex flex-col items-center gap-2 border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FCEB93] border-[#3A3550]'
                                : 'bg-white/40 border-[#3A3550]/15 hover:border-[#3A3550]/50'
                            }`}
                          >
                            <div
                              className="w-10 aspect-[3/4] overflow-hidden bg-[#F6EAD8]"
                              style={{ border: opt.border }}
                            >
                              {artworkList[detailGenreIdx]?.dataUrl && (
                                <img
                                  src={artworkList[detailGenreIdx].dataUrl}
                                  alt={opt.label}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <span
                              className="text-[11px] text-[#3A3550]"
                              style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                            >
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Primary CTA Row */}
                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      onToggleBookmark(e, activeDetailGenre.id, activeDetailGenre.title);
                      if (!bookmarkedIds.includes(activeDetailGenre.id)) {
                        setIsDrawerOpen(true);
                      }
                    }}
                    className="flex-1 h-12 bg-[#3A3550] hover:bg-[#2a2640] text-[#FFF9EC] uppercase tracking-[0.12em] text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    style={{ fontFamily: '"Oswald", "Inter Tight", sans-serif' }}
                  >
                    {bookmarkedIds.includes(activeDetailGenre.id) ? (
                      <>
                        <BookmarkCheck size={16} />
                        <span>ĐÃ LƯU VÀO TỦ QUAN TÂM</span>
                      </>
                    ) : (
                      <>
                        <Bookmark size={16} />
                        <span>THÊM VÀO TỦ QUAN TÂM</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('library')}
                    className="h-12 px-6 border border-[#3A3550] text-[#3A3550] hover:bg-[#FCEB93] uppercase tracking-[0.12em] text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    style={{ fontFamily: '"Oswald", "Inter Tight", sans-serif' }}
                  >
                    <BookOpen size={16} />
                    <span>ĐẾN THƯ VIỆN ĐỌC SÁCH</span>
                  </button>
                </div>

                {/* Accordions */}
                <div className="mt-9 border-t border-[#3A3550]/35">
                  {[
                    {
                      title: 'Lý do độc giả trẻ yêu thích',
                      content: (
                        <p className="text-sm leading-relaxed text-[#3A3550]/80 font-lora">
                          {activeDetailGenre.whyYouthLove}
                        </p>
                      ),
                    },
                    {
                      title: `Tác phẩm tiêu biểu & Trích dẫn (${activeDetailGenre.recommendedBooks.length})`,
                      content: (
                        <div className="space-y-3">
                          {activeDetailGenre.recommendedBooks.map((book, bIdx) => (
                            <div key={bIdx} className="p-3.5 bg-[#FFF9EC] border border-[#3A3550]/15">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <strong className="font-playfair text-sm text-[#3A3550]">
                                  {book.title}
                                </strong>
                                <span
                                  className="text-[11px] text-[#8C4328]"
                                  style={{ fontFamily: '"DM Mono", monospace' }}
                                >
                                  {book.author}
                                </span>
                              </div>
                              <p className="text-xs italic text-[#3A3550]/75 font-lora">
                                "{book.quote}"
                              </p>
                            </div>
                          ))}
                        </div>
                      ),
                    },
                    {
                      title: 'Thử thách đọc dành riêng cho bạn',
                      content: (
                        <div className="p-4 bg-[#FCEB93]/45 border border-[#3A3550]/25 flex items-start gap-3">
                          <Sparkles size={18} className="text-[#8C4328] shrink-0 mt-0.5" />
                          <p className="text-sm text-[#3A3550] font-lora leading-relaxed">
                            {activeDetailGenre.challenge}
                          </p>
                        </div>
                      ),
                    },
                  ].map((acc, accIdx) => {
                    const isOpen = openAccordion === accIdx;
                    return (
                      <div key={acc.title} className="border-b border-[#3A3550]/35">
                        <button
                          type="button"
                          onClick={() => setOpenAccordion(isOpen ? -1 : accIdx)}
                          className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
                        >
                          <span
                            className="text-[15px] font-medium text-[#3A3550]"
                            style={{ fontFamily: '"Newsreader", "Lora", Georgia, serif' }}
                          >
                            {acc.title}
                          </span>
                          <span
                            className={`text-lg transition-transform duration-200 ${
                              isOpen ? 'rotate-45' : 'rotate-0'
                            }`}
                            style={{ fontFamily: '"DM Mono", monospace' }}
                          >
                            +
                          </span>
                        </button>
                        {isOpen && <div className="pb-4">{acc.content}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Collection Band (#FBF3E4) */}
          <div className="bg-[#FBF3E4] border-t border-[#3A3550]/15 py-12 px-5 sm:px-10">
            <div className="max-w-6xl mx-auto">
              <h3
                className="text-2xl sm:text-4xl font-semibold uppercase text-[#3A3550] mb-8"
                style={{ fontFamily: '"Oswald", "Inter Tight", sans-serif' }}
              >
                KHÁM PHÁ THÊM BỘ SƯU TẬP
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-10">
                {collectionCards.map(({ genre, idx }) => {
                  const art = artworkList[idx];
                  return (
                    <button
                      key={genre.id}
                      type="button"
                      onClick={(e) => {
                        const rect =
                          (e.currentTarget.querySelector('[data-col-art]') as HTMLElement | null)?.getBoundingClientRect() ||
                          null;
                        const sectionEl = e.currentTarget.closest('section');
                        sectionEl?.scrollTo({ top: 0, behavior: 'smooth' });
                        openDetailForGenre(idx, rect);
                      }}
                      className="group text-left cursor-pointer"
                    >
                      <div
                        data-col-art
                        className="aspect-[3/4] w-full bg-[#F6EAD8] p-2 shadow-sm transition-transform duration-350 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:-translate-y-1.5"
                      >
                        {art?.dataUrl && (
                          <img
                            src={art.dataUrl}
                            alt={genre.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <h4
                        className="text-sm font-medium text-[#3A3550] mt-3 leading-snug group-hover:text-[#8C4328]"
                        style={{ fontFamily: '"Newsreader", "Lora", Georgia, serif' }}
                      >
                        {genre.title}
                      </h4>
                      <p
                        className="text-xs italic text-[#3A3550]/70 mt-0.5 line-clamp-1"
                        style={{ fontFamily: '"Newsreader", "Lora", Georgia, serif' }}
                      >
                        {genre.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SLIDE-OVER COLLECTION DRAWER (#F9E3DF blush paper) */}
      <div
        className={`fixed inset-0 z-[75] transition-opacity duration-300 ${
          isDrawerOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          className="absolute inset-0 bg-[#3A3550]/35"
          onClick={() => setIsDrawerOpen(false)}
        />
        <aside
          className={`absolute top-0 right-0 h-full w-full max-w-[387px] bg-[#F9E3DF] text-[#3A3550] p-6 sm:p-7 flex flex-col shadow-2xl transition-transform duration-[450ms] ease-[cubic-bezier(.1,.85,.2,1)] ${
            isDrawerOpen ? 'translate-x-0' : 'translate-x-[101%]'
          }`}
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#3A3550]/20">
            <h3
              className="text-2xl font-semibold uppercase tracking-wide"
              style={{ fontFamily: '"Oswald", "Inter Tight", sans-serif' }}
            >
              TỦ THỂ LOẠI QUAN TÂM
            </h3>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              aria-label="Đóng tủ quan tâm"
              className="w-9 h-9 rounded-full hover:bg-[#3A3550]/10 flex items-center justify-center cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-5 space-y-4">
            {bookmarkedGenres.length === 0 ? (
              <div
                className="text-center py-20 text-xs uppercase tracking-[0.12em] text-[#3A3550]/65"
                style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
              >
                TỦ QUAN TÂM CỦA BẠN ĐANG TRỐNG
              </div>
            ) : (
              bookmarkedGenres.map((genre) => {
                const idx = genres.findIndex((g) => g.id === genre.id);
                const art = artworkList[idx];
                return (
                  <div
                    key={genre.id}
                    className="flex items-start gap-3.5 pb-4 border-b border-[#3A3550]/15"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsDrawerOpen(false);
                        openDetailForGenre(idx, null);
                      }}
                      className="w-16 aspect-[3/4] shrink-0 bg-[#F6EAD8] p-1 shadow-xs cursor-pointer"
                    >
                      {art?.dataUrl && (
                        <img
                          src={art.dataUrl}
                          alt={genre.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsDrawerOpen(false);
                          openDetailForGenre(idx, null);
                        }}
                        className="text-left text-sm font-medium text-[#3A3550] hover:text-[#8C4328] cursor-pointer"
                        style={{ fontFamily: '"Newsreader", "Lora", Georgia, serif' }}
                      >
                        {genre.title}
                      </button>
                      <p
                        className="text-xs italic text-[#3A3550]/70 mt-0.5 line-clamp-1"
                        style={{ fontFamily: '"Newsreader", "Lora", Georgia, serif' }}
                      >
                        {genre.subtitle}
                      </p>
                      <p
                        className="text-[11px] text-[#3A3550]/60 mt-1"
                        style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
                      >
                        {genre.badge}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => onToggleBookmark(e, genre.id, genre.title)}
                      aria-label={`Bỏ lưu ${genre.title}`}
                      className="p-1.5 text-[#3A3550]/60 hover:text-[#8C4328] cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-4 border-t border-[#3A3550]/30 space-y-3">
            <div
              className="flex items-center justify-between text-xs uppercase tracking-[0.08em]"
              style={{ fontFamily: '"DM Mono", "Be Vietnam Pro", monospace' }}
            >
              <span>Đã chọn quan tâm</span>
              <span>{bookmarkedGenres.length} / {genres.length} thể loại</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsDrawerOpen(false);
                onNavigate('library');
              }}
              className="w-full h-12 bg-[#3A3550] hover:bg-[#2a2640] text-[#FFF9EC] uppercase tracking-[0.12em] text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              style={{ fontFamily: '"Oswald", "Inter Tight", sans-serif' }}
            >
              <span>ĐẾN THƯ VIỆN ĐỌC SÁCH</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
