import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { BookItem, Category } from '../types';
import { Bookmark, BookmarkCheck, ExternalLink, ArrowDown, Star, Compass, Lightbulb, Brain, Tag, Award, Globe } from 'lucide-react';

interface CurvedBookArchiveProps {
  books: BookItem[];
  savedBookIds: string[];
  onToggleBookmark: (e: React.MouseEvent, book: BookItem) => void;
  onJumpToCatalog: () => void;
}

interface SpinePalette {
  bg: string;
  ink: string;
  accent: string;
  border: string;
}

const SPINE_PALETTES: Record<Category, SpinePalette[]> = {
  [Category.COMEDY]: [
    { bg: '#C68B3C', ink: '#16130E', accent: '#FAF3E4', border: 'rgba(22,19,14,0.35)' },
    { bg: '#B56D4F', ink: '#FAF6EE', accent: '#F2D6B3', border: 'rgba(250,246,238,0.4)' },
    { bg: '#DED4C0', ink: '#1A1713', accent: '#B56D4F', border: 'rgba(26,23,19,0.3)' },
    { bg: '#8C4E32', ink: '#FAF5EC', accent: '#E8C58E', border: 'rgba(250,245,236,0.35)' },
  ],
  [Category.HORROR]: [
    { bg: '#222226', ink: '#EDE8DF', accent: '#C94A4A', border: 'rgba(237,232,223,0.35)' },
    { bg: '#682323', ink: '#FAF3EE', accent: '#E8B8A8', border: 'rgba(250,243,238,0.35)' },
    { bg: '#3E2735', ink: '#F4ECEE', accent: '#D88C9A', border: 'rgba(244,236,238,0.35)' },
    { bg: '#CFC7B6', ink: '#141414', accent: '#7D2020', border: 'rgba(20,20,20,0.35)' },
  ],
  [Category.EDUCATION]: [
    { bg: '#1F3FB0', ink: '#F5F2EB', accent: '#CBD8FF', border: 'rgba(245,242,235,0.4)' },
    { bg: '#2D4F43', ink: '#F4F2EA', accent: '#BFE0D0', border: 'rgba(244,242,234,0.35)' },
    { bg: '#2B425E', ink: '#F4F4F0', accent: '#A8C7EA', border: 'rgba(244,244,240,0.35)' },
    { bg: '#E1D9C8', ink: '#141414', accent: '#1F3FB0', border: 'rgba(20,20,20,0.3)' },
  ],
  [Category.COMICS]: [
    { bg: '#B83B2B', ink: '#FFF8F2', accent: '#FFD6A5', border: 'rgba(255,248,242,0.4)' },
    { bg: '#27579A', ink: '#F7F9FF', accent: '#B8D4FF', border: 'rgba(247,249,255,0.4)' },
    { bg: '#A8691F', ink: '#FFF9F0', accent: '#FCE0B2', border: 'rgba(255,249,240,0.4)' },
    { bg: '#E6DEC8', ink: '#181614', accent: '#B83B2B', border: 'rgba(24,22,20,0.3)' },
  ],
};

const INK_CIRCLES: [number, number, number][] = [
  [150, 330, 0],
  [340, 600, 120],
  [250, 120, 220],
  [90, 760, 300],
  [400, 250, 360],
  [260, 860, 420],
  [230, 470, 180],
];

const getCategoryVi = (cat: Category): string => {
  switch (cat) {
    case Category.COMEDY:
      return 'HÀI HƯỚC';
    case Category.HORROR:
      return 'KINH DỊ';
    case Category.EDUCATION:
      return 'HỌC TẬP & KỸ NĂNG';
    case Category.COMICS:
      return 'TRUYỆN TRANH';
    default:
      return String(cat).toUpperCase();
  }
};

const getCategoryShortCode = (cat: Category): string => {
  switch (cat) {
    case Category.COMEDY:
      return 'HÀI';
    case Category.HORROR:
      return 'KINH DỊ';
    case Category.EDUCATION:
      return 'TRI THỨC';
    case Category.COMICS:
      return 'MANGA';
    default:
      return 'SÁCH';
  }
};

const formatYearDisplay = (yearStr: string): string => {
  const n = parseInt(yearStr, 10);
  if (Number.isNaN(n)) return yearStr;
  if (n < 0) return `${Math.abs(n)} TCN`;
  return String(n);
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

export default function CurvedBookArchive({
  books,
  savedBookIds,
  onToggleBookmark,
  onJumpToCatalog,
}: CurvedBookArchiveProps) {
  // Sort books chronologically so the timeline flows oldest -> newest
  const chronologicalBooks = useMemo(() => {
    return [...books].sort((a, b) => {
      const ya = parseInt(a.publishedYear, 10) || 0;
      const yb = parseInt(b.publishedYear, 10) || 0;
      return ya - yb;
    });
  }, [books]);

  // Ensure at least 36 items on the curved arc so both left and right flanks stay full
  const shelfBooks = useMemo(() => {
    if (chronologicalBooks.length === 0) return [];
    const minCount = 36;
    const copies = Math.max(1, Math.ceil(minCount / chronologicalBooks.length));
    const list: BookItem[] = [];
    for (let c = 0; c < copies; c++) {
      for (let i = 0; i < chronologicalBooks.length; i++) {
        list.push(chronologicalBooks[i]);
      }
    }
    return list;
  }, [chronologicalBooks]);

  const uniqueCount = chronologicalBooks.length || 1;
  const totalCount = shelfBooks.length || 1;

  // Start on an iconic book around the middle of the chronological archive (e.g. Hoàng Tử Bé 1943 or index ~45%)
  const initialIndex = useMemo(() => {
    const idx = chronologicalBooks.findIndex((b) => b.id === 'e1');
    if (idx !== -1) return idx;
    return Math.floor(chronologicalBooks.length * 0.45);
  }, [chronologicalBooks]);

  const [activeUniqueIdx, setActiveUniqueIdx] = useState<number>(initialIndex);
  const [captionDir, setCaptionDir] = useState<number>(1);
  const [detailBook, setDetailBook] = useState<BookItem | null>(null);
  const [isDetailVisible, setIsDetailVisible] = useState<boolean>(false);
  const [coverImageErrors, setCoverImageErrors] = useState<Record<string, boolean>>({});
  const [cursorState, setCursorState] = useState<'default' | 'open' | 'spine' | 'btn'>('default');
  const [cursorActive, setCursorActive] = useState<boolean>(false);

  // Refs for direct 60fps DOM manipulation without React re-renders
  const rootRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tapeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const spineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const coverRefs = useRef<(HTMLDivElement | null)[]>([]);
  const playRingRef = useRef<HTMLButtonElement>(null);
  const timelineDotRef = useRef<HTMLDivElement>(null);
  const timelineTrackRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const inkCircleRefs = useRef<(SVGCircleElement | null)[]>([]);
  const detailLineRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Caption mask refs for Web Animations API mask-slide
  const titleMaskRef = useRef<HTMLDivElement>(null);
  const subMaskRef = useRef<HTMLDivElement>(null);
  const metaMaskRef = useRef<HTMLDivElement>(null);
  const prevCaptionBookIdRef = useRef<string | null>(null);

  // Mutable animation state inside ref
  const animState = useRef({
    s: initialIndex,
    T: initialIndex,
    lastRoundedS: initialIndex,
    lifts: new Float32Array(Math.max(60, totalCount)),
    hoveredV: -1,
    dragging: false,
    dragStartX: 0,
    dragStartT: 0,
    dragMoved: false,
    mx: 0,
    my: 0,
    cxSmooth: 0,
    cySmooth: 0,
    tiltX: 0,
    tiltY: 0,
    dotNorm: uniqueCount > 1 ? initialIndex / (uniqueCount - 1) : 0.5,
    detailOpen: false,
    wheelTimer: null as number | null,
    H: 340,
    ws: 57,
    d: 224,
    gap: 12,
    U: 442,
    P: 1400,
    cyPx: 260,
    W: 1200,
    XS: new Float32Array(1000),
    XSReady: false,
  });

  // Reset position when books count changes
  useEffect(() => {
    animState.current.s = initialIndex;
    animState.current.T = initialIndex;
    animState.current.lastRoundedS = initialIndex;
    animState.current.dotNorm = uniqueCount > 1 ? initialIndex / (uniqueCount - 1) : 0.5;
    setActiveUniqueIdx(initialIndex);
  }, [initialIndex, uniqueCount]);

  // Sync detailOpen ref
  useEffect(() => {
    animState.current.detailOpen = isDetailVisible;
  }, [isDetailVisible]);

  // Measure geometry & precompute XS integral on resize
  const measureGeometry = useCallback(() => {
    const rootEl = rootRef.current;
    const probeEl = probeRef.current;
    if (!rootEl || !probeEl) return;

    const rootRect = rootEl.getBoundingClientRect();
    const W = rootRect.width || window.innerWidth;
    const H_container = rootRect.height || window.innerHeight;
    const H = probeEl.getBoundingClientRect().height || Math.min(H_container * 0.44, W * 0.30);
    const isPhone = window.innerWidth <= 767;
    const cyFrac = isPhone ? 0.41 : 0.42;
    const cyPx = H_container * cyFrac;

    const ws = (H * 142) / 840;
    const d = (H * 474) / 720; // crisp book cover ratio (~2:3)
    const gap = H * 0.035;
    const U = isPhone ? H * 1.05 : H * 1.3;
    const P = 1400;

    // Precompute integral XS for xsc(u) in 2px steps up to 3U
    const maxSteps = Math.max(10, Math.ceil((3 * U) / 2) + 2);
    const XS = new Float32Array(maxSteps);
    let acc = 0;
    for (let i = 0; i < maxSteps; i++) {
      XS[i] = acc;
      const uVal = i * 2;
      acc += 2 / (1 + Math.pow(uVal / U, 1.6));
    }

    const st = animState.current;
    st.W = W;
    st.H = H;
    st.ws = ws;
    st.d = d;
    st.gap = gap;
    st.U = U;
    st.P = P;
    st.cyPx = cyPx;
    st.XS = XS;
    st.XSReady = true;

    // Update CSS custom properties on root
    rootEl.style.setProperty('--cba-H', `${H}px`);
    rootEl.style.setProperty('--cba-ws', `${ws}px`);
    rootEl.style.setProperty('--cba-d', `${d}px`);
    rootEl.style.setProperty('--cba-cy', `${cyPx}px`);
  }, []);

  useEffect(() => {
    measureGeometry();
    window.addEventListener('resize', measureGeometry);
    return () => window.removeEventListener('resize', measureGeometry);
  }, [measureGeometry]);

  // Mask-slide caption swap using Web Animations API (no opacity fades!)
  const activeBook = chronologicalBooks[activeUniqueIdx] || chronologicalBooks[0];

  useEffect(() => {
    if (!activeBook) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prevCaptionBookIdRef.current === activeBook.id) return;
    const isInitial = prevCaptionBookIdRef.current === null;
    prevCaptionBookIdRef.current = activeBook.id;

    if (isInitial || reduced) return;

    const dir = captionDir >= 0 ? 1 : -1;
    const targets = [titleMaskRef.current, subMaskRef.current, metaMaskRef.current];
    targets.forEach((el, idx) => {
      if (!el) return;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [
          { transform: `translateY(${dir * 105}%)` },
          { transform: 'translateY(0%)' },
        ],
        {
          duration: 650,
          delay: idx * 45,
          easing: 'cubic-bezier(.2,.8,.2,1)',
          fill: 'both',
        }
      );
    });
  }, [activeBook, captionDir]);

  // Open detail sheet with clip-path growing out of active cover & ink-bleed SVG circles
  const openDetailForBook = useCallback((book: BookItem) => {
    const st = animState.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Snap T so the center cover is aligned
    st.T = Math.round(st.T);
    st.s = st.T;

    // Find the currently centered cover face rect
    const centerV = ((Math.round(st.s) % totalCount) + totalCount) % totalCount;
    const cvEl = coverRefs.current[centerV];
    const rect = cvEl?.getBoundingClientRect();

    setDetailBook(book);
    setIsDetailVisible(true);

    requestAnimationFrame(() => {
      const sheetEl = detailRef.current;
      if (!sheetEl) return;

      sheetEl.getAnimations().forEach((a) => a.cancel());

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const startInset = rect && rect.width > 10 && rect.height > 10
        ? `inset(${Math.max(0, rect.top)}px ${Math.max(0, vw - rect.right)}px ${Math.max(0, vh - rect.bottom)}px ${Math.max(0, rect.left)}px round 3px)`
        : `inset(20% 35% 20% 35% round 3px)`;

      if (reduced) {
        sheetEl.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
      } else {
        sheetEl.animate(
          [
            { clipPath: startInset },
            { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
          ],
          {
            duration: 1050,
            easing: 'cubic-bezier(.76,0,.18,1)',
            fill: 'both',
          }
        );
      }

      // Staggered text mask reveals
      detailLineRefs.current.forEach((lineEl, i) => {
        if (!lineEl) return;
        lineEl.getAnimations().forEach((a) => a.cancel());
        if (reduced) {
          lineEl.style.transform = 'translateY(0%)';
        } else {
          lineEl.animate(
            [{ transform: 'translateY(110%)' }, { transform: 'translateY(0%)' }],
            {
              duration: 900,
              delay: 620 + i * 75,
              easing: 'cubic-bezier(.2,.8,.2,1)',
              fill: 'both',
            }
          );
        }
      });

      // Ink-bleed 7 circles
      inkCircleRefs.current.forEach((circleEl, i) => {
        if (!circleEl) return;
        circleEl.getAnimations().forEach((a) => a.cancel());
        const [, , delay] = INK_CIRCLES[i] || [230, 470, 0];
        if (reduced) {
          circleEl.setAttribute('r', '720');
        } else {
          circleEl.setAttribute('r', '0');
          circleEl.animate(
            [{ r: '0px' }, { r: '720px' }],
            {
              duration: 1250,
              delay: 520 + delay,
              easing: 'cubic-bezier(.22,1,.36,1)',
              fill: 'both',
            }
          );
        }
      });
    });
  }, [totalCount]);

  const closeDetailSheet = useCallback(() => {
    const sheetEl = detailRef.current;
    const st = animState.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!sheetEl) {
      setIsDetailVisible(false);
      setDetailBook(null);
      return;
    }

    const centerV = ((Math.round(st.s) % totalCount) + totalCount) % totalCount;
    const cvEl = coverRefs.current[centerV];
    const rect = cvEl?.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const endInset = rect && rect.width > 10 && rect.height > 10
      ? `inset(${Math.max(0, rect.top)}px ${Math.max(0, vw - rect.right)}px ${Math.max(0, vh - rect.bottom)}px ${Math.max(0, rect.left)}px round 3px)`
      : `inset(25% 38% 25% 38% round 3px)`;

    sheetEl.getAnimations().forEach((a) => a.cancel());
    const anim = sheetEl.animate(
      [
        { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
        { clipPath: endInset },
      ],
      {
        duration: reduced ? 1 : 850,
        easing: 'cubic-bezier(.76,0,.18,1)',
        fill: 'both',
      }
    );

    anim.onfinish = () => {
      sheetEl.getAnimations().forEach((a) => a.cancel());
      setIsDetailVisible(false);
      setDetailBook(null);
    };
  }, [totalCount]);

  // Step helper
  const stepShelf = useCallback((delta: number) => {
    const st = animState.current;
    st.T = Math.round(st.T) + delta;
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Do not hijack keys when typing in search input
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape' && isDetailVisible) {
        closeDetailSheet();
        return;
      }
      if (isDetailVisible) return;

      if (e.key === 'ArrowLeft') {
        stepShelf(-1);
      } else if (e.key === 'ArrowRight') {
        stepShelf(1);
      } else if (e.key === 'Enter' && cursorActive) {
        const idx = ((Math.round(animState.current.s) % uniqueCount) + uniqueCount) % uniqueCount;
        const book = chronologicalBooks[idx];
        if (book) openDetailForBook(book);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDetailVisible, closeDetailSheet, stepShelf, cursorActive, uniqueCount, chronologicalBooks, openDetailForBook]);

  // Main requestAnimationFrame loop (all 3D arc math, spring, tilt, play ring, timeline dot, cursor)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const st = animState.current;
      if (!st.XSReady) {
        measureGeometry();
      }

      const { H, ws, d, gap, U, P, cyPx, W, XS } = st;

      // 1. Spring s -> T
      if (reduced) {
        st.s = st.T;
      } else {
        const springK = st.dragging ? 18 : 5.2;
        st.s += (st.T - st.s) * (1 - Math.exp(-springK * dt));
      }

      // Loop normalization when passing ±4 loops
      const loopSpan = totalCount;
      if (st.s > loopSpan * 4) {
        st.s -= loopSpan * 4;
        st.T -= loopSpan * 4;
      } else if (st.s < -loopSpan * 4) {
        st.s += loopSpan * 4;
        st.T += loopSpan * 4;
      }

      // Check active unique book index change
      const roundedS = Math.round(st.s);
      if (roundedS !== st.lastRoundedS) {
        const dir = roundedS > st.lastRoundedS ? 1 : -1;
        st.lastRoundedS = roundedS;
        const nextUnique = ((roundedS % uniqueCount) + uniqueCount) % uniqueCount;
        setCaptionDir(dir);
        setActiveUniqueIdx(nextUnique);
      }

      // 2. Cover tilt
      const rootRect = rootRef.current?.getBoundingClientRect();
      const localMx = rootRect ? st.mx - rootRect.left : W / 2;
      const localMy = rootRect ? st.my - rootRect.top : cyPx;
      const settled = Math.abs(st.T - st.s) < 0.3 && !st.detailOpen;
      const onCover =
        settled &&
        Math.abs(localMx - W / 2) <= 0.55 * d &&
        Math.abs(localMy - cyPx) <= 0.55 * H;

      const targetTiltY = onCover
        ? ((localMx - W / 2) / (0.55 * d)) * 8
        : ((localMx - W / 2) / Math.max(1, W)) * 4;
      const targetTiltX = onCover
        ? -((localMy - cyPx) / (H / 2)) * 5
        : 0;

      const tiltEase = reduced ? 1 : 1 - Math.exp(-7 * dt);
      st.tiltY += (targetTiltY - st.tiltY) * tiltEase;
      st.tiltX += (targetTiltX - st.tiltX) * tiltEase;

      // 3. Helper functions for arc geometry
      const scl = (u: number) => 1 / (1 + Math.pow(Math.abs(u) / U, 1.6));
      const xsc = (u: number) => {
        const idx = Math.min(XS.length - 1, Math.floor(Math.abs(u) / 2));
        return Math.sign(u) * XS[idx];
      };

      const halfN = totalCount / 2;

      // 4. Update every book on the curved arc
      for (let v = 0; v < totalCount; v++) {
        const tapeEl = tapeRefs.current[v];
        const spEl = spineRefs.current[v];
        const cvEl = coverRefs.current[v];
        if (!tapeEl || !spEl || !cvEl) continue;

        // rel(v, s) mapped into [-halfN, halfN)
        let r = (((v - st.s) % totalCount) + totalCount) % totalCount;
        if (r >= halfN) r -= totalCount;

        // Hover lift easing
        const isHovered = st.hoveredV === v && Math.abs(r) > 0.5 && !st.detailOpen;
        const targetLift = isHovered ? 1 : 0;
        const liftEase = reduced ? 1 : 1 - Math.exp(-12 * dt);
        st.lifts[v] += (targetLift - st.lifts[v]) * liftEase;
        const lift = st.lifts[v];

        const B = Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5;
        const u = r * (ws + gap) + (d - ws + 1.4 * gap) * B;

        if (Math.abs(u) > U * 1.95) {
          tapeEl.style.display = 'none';
          continue;
        }
        tapeEl.style.display = 'block';

        const o = smoothstep(Math.max(0, 1 - Math.abs(r)));
        const sc = scl(u);
        const k = 1 / sc;

        const z = P * (1 - k) + o * H * 0.1;
        const x = xsc(u) * k;
        const y = (H * 0.5 * (1 - sc) * 0.42 + o * H * 0.012 - lift * H * 0.05) * k;

        const rotY = Math.sign(u) * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) - 90 * o + st.tiltY * o;
        const rotX = st.tiltX * o;

        tapeEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
        tapeEl.style.zIndex = String(Math.round(3000 + z));

        const spineShade = Math.min(0.6, o * 0.55 + (1 - sc) * 0.32);
        const coverShade = (1 - o) * 0.82;
        spEl.style.setProperty('--shade', spineShade.toFixed(3));
        cvEl.style.setProperty('--shade', coverShade.toFixed(3));
      }

      // 5. Play / Open ring scale & position
      if (playRingRef.current) {
        const ringScale = st.detailOpen ? 0 : smoothstep(Math.max(0, 1 - Math.abs(st.T - st.s) * 3));
        playRingRef.current.style.left = `${(W / 2 - d / 2 - 6).toFixed(1)}px`;
        playRingRef.current.style.top = `${(cyPx + 0.36 * H).toFixed(1)}px`;
        playRingRef.current.style.transform = `translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;
        playRingRef.current.style.pointerEvents = ringScale > 0.5 ? 'auto' : 'none';
      }

      // 6. Timeline cobalt dot position
      if (timelineDotRef.current && uniqueCount > 1) {
        const sWrapped = ((st.s % uniqueCount) + uniqueCount) % uniqueCount;
        const targetNorm = sWrapped / (uniqueCount - 1);
        // Handle wrap jump cleanly
        if (Math.abs(targetNorm - st.dotNorm) > 0.45) {
          st.dotNorm = targetNorm;
        } else {
          const dotEase = reduced ? 1 : 1 - Math.exp(-14 * dt);
          st.dotNorm += (targetNorm - st.dotNorm) * dotEase;
        }
        timelineDotRef.current.style.left = `${(st.dotNorm * 100).toFixed(3)}%`;
      }

      // 7. Custom cursor smooth follow
      if (cursorRef.current) {
        const cEase = reduced ? 1 : 1 - Math.exp(-16 * dt);
        st.cxSmooth += (st.mx - st.cxSmooth) * cEase;
        st.cySmooth += (st.my - st.cySmooth) * cEase;
        cursorRef.current.style.transform = `translate3d(${st.cxSmooth.toFixed(1)}px, ${st.cySmooth.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [totalCount, uniqueCount, measureGeometry]);

  // Pointer & Wheel Handlers for the curved shelf stage
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDetailVisible) return;
    if ((e.target as HTMLElement).closest('button, a, .cba-timeline')) return;
    const st = animState.current;
    st.dragging = true;
    st.dragStartX = e.clientX;
    st.dragStartT = st.T;
    st.dragMoved = false;
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const st = animState.current;
      st.mx = e.clientX;
      st.my = e.clientY;
      if (!st.dragging) return;
      const dx = e.clientX - st.dragStartX;
      if (Math.abs(dx) > 5) {
        st.dragMoved = true;
      }
      if (st.dragMoved) {
        st.T = st.dragStartT - dx / (st.ws + st.gap);
      }
    };

    const onPointerUp = () => {
      const st = animState.current;
      if (!st.dragging) return;
      st.dragging = false;
      if (st.dragMoved) {
        st.T = Math.round(st.T);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleShelfWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (isDetailVisible) return;
    // Only capture horizontal wheel or shift+wheel so vertical page scrolling to catalog below remains effortless!
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    if (absX > absY || e.shiftKey) {
      e.preventDefault();
      const delta = absX >= absY ? e.deltaX : e.deltaY;
      const st = animState.current;
      st.T += (delta / (st.ws + st.gap)) * 0.5;
      if (st.wheelTimer) window.clearTimeout(st.wheelTimer);
      st.wheelTimer = window.setTimeout(() => {
        st.T = Math.round(st.T);
      }, 160);
    }
  };

  const handleTapeClick = (v: number, book: BookItem) => {
    const st = animState.current;
    if (st.dragMoved) return;

    let r = (((v - st.s) % totalCount) + totalCount) % totalCount;
    if (r >= totalCount / 2) r -= totalCount;

    if (Math.abs(r) < 0.45) {
      openDetailForBook(book);
    } else {
      st.T = Math.round(st.T + r);
    }
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineTrackRef.current || uniqueCount <= 1) return;
    const rect = timelineTrackRef.current.getBoundingClientRect();
    const frac = clamp01((e.clientX - rect.left) / rect.width);
    const targetUnique = Math.round(frac * (uniqueCount - 1));

    const st = animState.current;
    const curUnique = ((Math.round(st.T) % uniqueCount) + uniqueCount) % uniqueCount;
    let delta = targetUnique - curUnique;
    if (delta > uniqueCount / 2) delta -= uniqueCount;
    if (delta < -uniqueCount / 2) delta += uniqueCount;
    st.T = Math.round(st.T) + delta;
  };

  // Milestone ticks for the bottom timeline ruler
  const milestoneTicks = useMemo(() => {
    if (chronologicalBooks.length === 0) return [];
    const step = Math.max(1, Math.floor(chronologicalBooks.length / 7));
    return chronologicalBooks.map((b, i) => ({
      book: b,
      idx: i,
      pct: chronologicalBooks.length > 1 ? (i / (chronologicalBooks.length - 1)) * 100 : 50,
      isMajor: i === 0 || i === chronologicalBooks.length - 1 || i % step === 0,
    }));
  }, [chronologicalBooks]);

  return (
    <section
      ref={rootRef}
      onPointerEnter={() => setCursorActive(true)}
      onPointerLeave={() => {
        setCursorActive(false);
        setCursorState('default');
      }}
      className="cba-root relative w-full h-[calc(100svh-72px)] sm:h-[calc(100svh-80px)] min-h-[640px] max-h-[920px] overflow-hidden select-none bg-[#ECE8E0] text-[#141414] border-b border-[#141414]/15"
      style={
        {
          '--paper': '#ECE8E0',
          '--sheet': '#F3F0EA',
          '--ink': '#141414',
          '--muted': '#6D6A63',
          '--cobalt': '#1F3FB0',
          '--rule': 'rgba(20,20,20,.9)',
          '--cba-H': 'min(44vh, 30vw)',
        } as React.CSSProperties
      }
    >
      {/* Scoped CSS for Curved Archive typography, halftone, 3D faces, and custom cursor */}
      <style>{`
        .cba-lbl {
          font-family: "Inter Tight", "Plus Jakarta Sans", "Noto Sans JP", system-ui, sans-serif;
          font-weight: 600;
          font-size: 10.5px;
          line-height: 1;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }
        .cba-box {
          display: inline-flex;
          align-items: center;
          height: 24px;
          padding: 0 9px;
          border: 1px solid rgba(20, 20, 20, 0.85);
        }
        .cba-kanji {
          writing-mode: vertical-rl;
          font-family: "Inter Tight", "Plus Jakarta Sans", "Noto Sans JP", sans-serif;
          font-weight: 800;
          font-size: min(17vh, 11vw);
          line-height: 1;
          letter-spacing: 0.04em;
          color: transparent;
          -webkit-text-fill-color: transparent;
          background-image:
            radial-gradient(circle at 50% 50%, rgba(31, 63, 176, 0.45) 0 36%, transparent 40%),
            linear-gradient(rgba(110, 122, 160, 0.22), rgba(110, 122, 160, 0.22));
          background-size: 3px 3px, 100% 100%;
          -webkit-background-clip: text;
          background-clip: text;
        }
        .cba-face-shade::after {
          content: '';
          position: absolute;
          inset: 0;
          background: #000;
          opacity: var(--shade, 0);
          pointer-events: none;
          border-radius: inherit;
        }
        .cba-spine-vertical {
          writing-mode: vertical-rl;
          text-orientation: mixed;
        }
        @media (max-width: 767px) {
          .cba-kanji {
            font-size: 19vw;
            opacity: 0.8;
          }
        }
        @media (pointer: fine) {
          .cba-shelf-cursor-hide {
            cursor: none;
          }
        }
      `}</style>

      {/* Probe element to measure --cba-H accurately */}
      <div
        ref={probeRef}
        aria-hidden="true"
        className="pointer-events-none absolute opacity-0 h-[min(44vh,30vw)] max-md:h-[min(60vw,36svh)] w-0"
      />

      {/* Archival Top Strip inside Library Hero */}
      <div className="relative z-20 flex items-center justify-between h-[64px] sm:h-[74px] px-4 sm:px-9 text-[#1F3FB0]">
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="cba-lbl">ĐỌC &amp; TRẺ</span>
          <span className="w-[22px] sm:w-[40px] h-px bg-[#1F3FB0]" />
          <span className="cba-lbl">THƯ VIỆN SÁCH MỞ · {chronologicalBooks.length} TÁC PHẨM</span>
        </div>

        <button
          type="button"
          onClick={onJumpToCatalog}
          onMouseEnter={() => setCursorState('btn')}
          onMouseLeave={() => setCursorState('default')}
          className="cba-lbl inline-flex items-center gap-2 px-3 py-1.5 border border-[#1F3FB0]/40 hover:bg-[#1F3FB0] hover:text-[#ECE8E0] transition-colors cursor-pointer"
        >
          <span>DANH MỤC &amp; TÌM KIẾM</span>
          <ArrowDown size={13} />
        </button>
      </div>

      {/* Giant Halftone Vertical Typography behind the Curved Shelf */}
      <div
        aria-hidden="true"
        className="cba-kanji pointer-events-none absolute left-[2.4vw] top-[12vh] z-[1]"
      >
        ĐỌC &amp; TRẺ
      </div>
      <div
        aria-hidden="true"
        className="cba-kanji pointer-events-none absolute right-[2.4vw] top-[9vh] z-[1]"
      >
        THƯ VIỆN
      </div>

      {/* Soft Floor Shadow beneath the curved bowl */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-[2]"
        style={{
          top: 'calc(var(--cba-cy) + var(--cba-H) * 0.47)',
          width: 'min(96vw, calc(var(--cba-H) * 3.6))',
          height: 'calc(var(--cba-H) * 0.26)',
          background:
            'radial-gradient(50% 50% at 50% 40%, rgba(40,32,20,.30), rgba(40,32,20,.10) 55%, transparent 72%)',
        }}
      />

      {/* Curved 3D Book Shelf Stage */}
      <div
        onPointerDown={handleStagePointerDown}
        onWheel={handleShelfWheel}
        className={`cba-shelf-cursor-hide absolute left-0 right-0 z-10 touch-pan-y`}
        style={{
          top: 'calc(var(--cba-cy) - var(--cba-H) / 2 - 48px)',
          height: 'calc(var(--cba-H) + 96px)',
          perspective: '1400px',
          perspectiveOrigin: '50% 50%',
        }}
      >
        <div
          ref={stageRef}
          className="absolute left-1/2 top-1/2 w-0 h-0"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {shelfBooks.map((book, v) => {
            const palettes = SPINE_PALETTES[book.category] || SPINE_PALETTES[Category.EDUCATION];
            const pal = palettes[v % palettes.length];
            const hasErr = !!coverImageErrors[book.id];

            return (
              <div
                key={`${book.id}-${v}`}
                ref={(el) => {
                  tapeRefs.current[v] = el;
                }}
                onMouseEnter={() => {
                  animState.current.hoveredV = v;
                  const st = animState.current;
                  let r = (((v - st.s) % totalCount) + totalCount) % totalCount;
                  if (r >= totalCount / 2) r -= totalCount;
                  setCursorState(Math.abs(r) < 0.45 ? 'open' : 'spine');
                }}
                onMouseLeave={() => {
                  if (animState.current.hoveredV === v) animState.current.hoveredV = -1;
                  setCursorState('default');
                }}
                onClick={() => handleTapeClick(v, book)}
                className="absolute left-0 top-0 w-0 h-0"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Spine Face (.sp) */}
                <div
                  ref={(el) => {
                    spineRefs.current[v] = el;
                  }}
                  className="cba-face-shade absolute left-0 flex flex-col items-center justify-between py-2.5 px-1 rounded-[2px] overflow-hidden"
                  style={{
                    width: 'var(--cba-ws)',
                    height: 'var(--cba-H)',
                    top: 'calc(var(--cba-H) * -0.5)',
                    marginLeft: 'calc(var(--cba-ws) * -0.5)',
                    backfaceVisibility: 'hidden',
                    transform: 'translateZ(calc(var(--cba-d) / 2))',
                    backgroundColor: pal.bg,
                    color: pal.ink,
                    backgroundImage:
                      'linear-gradient(90deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.02) 18%, rgba(0,0,0,0.03) 82%, rgba(0,0,0,0.28) 100%)',
                    boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.14)',
                  }}
                >
                  {/* Top miniature archival motif */}
                  <div className="w-full flex flex-col items-center gap-1 shrink-0">
                    <div
                      className="w-[62%] aspect-square rounded-[2px] flex items-center justify-center border"
                      style={{ borderColor: pal.border, backgroundColor: 'rgba(255,255,255,0.08)' }}
                    >
                      <span className="text-[7px] font-bold tracking-tighter" style={{ color: pal.accent }}>
                        {getCategoryShortCode(book.category).slice(0, 3)}
                      </span>
                    </div>
                    <div className="w-[70%] h-px" style={{ backgroundColor: pal.border }} />
                  </div>

                  {/* Vertical Book Title */}
                  <div
                    className="cba-spine-vertical flex-1 flex items-center justify-center overflow-hidden my-1 font-semibold tracking-wide"
                    style={{
                      fontFamily: '"Inter Tight", "Plus Jakarta Sans", sans-serif',
                      fontSize: 'clamp(9px, 1.05vh, 13px)',
                      lineHeight: 1.05,
                      maxHeight: '62%',
                    }}
                  >
                    <span className="truncate">{book.title}</span>
                  </div>

                  {/* Bottom Author & Boxed Year */}
                  <div className="w-full flex flex-col items-center gap-1 shrink-0">
                    <span
                      className="text-[7px] uppercase tracking-wider truncate max-w-[90%] opacity-85"
                      style={{ fontFamily: '"Inter Tight", sans-serif' }}
                    >
                      {book.author.split(' ').slice(-1)[0]}
                    </span>
                    <span
                      className="text-[7px] font-bold px-1 py-[1px] border leading-none"
                      style={{ borderColor: pal.border, color: pal.accent }}
                    >
                      {formatYearDisplay(book.publishedYear)}
                    </span>
                  </div>
                </div>

                {/* Cover Face (.cv) */}
                <div
                  ref={(el) => {
                    coverRefs.current[v] = el;
                  }}
                  className="cba-face-shade absolute left-0 rounded-[2px] overflow-hidden bg-[#F3F0EA]"
                  style={{
                    width: 'var(--cba-d)',
                    height: 'var(--cba-H)',
                    top: 'calc(var(--cba-H) * -0.5)',
                    marginLeft: 'calc(var(--cba-d) * -0.5)',
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(90deg) translateZ(calc(var(--cba-ws) / 2))',
                    boxShadow: '0 34px 60px -30px rgba(20,16,10,.6)',
                    border: '1px solid rgba(20,20,20,0.16)',
                  }}
                >
                  {!hasErr ? (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      draggable={false}
                      loading="eager"
                      onError={() => setCoverImageErrors((prev) => ({ ...prev, [book.id]: true }))}
                      className="w-full h-full object-cover select-none pointer-events-none"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex flex-col justify-between p-4 text-left"
                      style={{ backgroundColor: pal.bg, color: pal.ink }}
                    >
                      <span className="text-[9px] font-bold uppercase tracking-widest opacity-80">
                        ĐỌC &amp; TRẺ ARCHIVE
                      </span>
                      <div>
                        <div className="font-playfair font-bold text-base leading-tight mb-1">{book.title}</div>
                        <div className="text-[11px] opacity-80">{book.author}</div>
                      </div>
                      <span className="text-[10px] font-bold border px-1.5 py-0.5 self-start" style={{ borderColor: pal.border }}>
                        {formatYearDisplay(book.publishedYear)}
                      </span>
                    </div>
                  )}

                  {/* Subtle screen-print paper sheen & archival VHS-inspired badge */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 40%, rgba(20,16,10,0.18) 100%)',
                    }}
                  />
                  <div className="pointer-events-none absolute bottom-2 right-2 bg-[#ECE8E0]/90 text-[#141414] border border-[#141414]/80 px-1.5 py-0.5 text-[8px] font-bold tracking-widest uppercase">
                    {getCategoryShortCode(book.category)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cobalt Play/Open Ring on Lower-Left Corner of Active Cover */}
      <button
        ref={playRingRef}
        type="button"
        aria-label="Mở chi tiết tác phẩm"
        onClick={() => activeBook && openDetailForBook(activeBook)}
        onMouseEnter={() => setCursorState('btn')}
        onMouseLeave={() => setCursorState('default')}
        className="absolute z-20 w-[42px] h-[42px] rounded-full border border-[#1F3FB0] bg-[#ECE8E0]/85 flex items-center justify-center cursor-pointer hover:bg-[#1F3FB0] hover:text-[#ECE8E0] text-[#1F3FB0] transition-colors"
      >
        <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true">
          <path d="M1 1.5L11 7L1 12.5V1.5Z" />
        </svg>
      </button>

      {/* Center Caption with Mask-Slide Transitions + Flanking Cobalt Arrows */}
      <div
        className="absolute left-0 right-0 z-20 flex flex-col items-center text-center pointer-events-none"
        style={{ top: 'calc(var(--cba-cy) + var(--cba-H) / 2 + 3.8vh)' }}
      >
        <div className="relative flex items-center justify-center w-full max-w-[760px] px-4">
          {/* Left Arrow */}
          <button
            type="button"
            aria-label="Cuốn sách trước"
            onClick={() => stepShelf(-1)}
            onMouseEnter={() => setCursorState('btn')}
            onMouseLeave={() => setCursorState('default')}
            className="pointer-events-auto absolute left-4 sm:left-[calc(50%-min(25vw,310px))] w-11 h-11 flex items-center justify-center text-[#1F3FB0] hover:scale-110 transition-transform cursor-pointer max-md:top-[82px] max-md:left-3"
          >
            <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M6 1L1 6l5 5M1 6h23" />
            </svg>
          </button>

          {/* Masked Title */}
          <div className="overflow-hidden w-[min(78vw,600px)]">
            <div
              ref={titleMaskRef}
              onClick={() => activeBook && openDetailForBook(activeBook)}
              className="pointer-events-auto cursor-pointer font-semibold tracking-[-0.015em] text-[#1F3FB0] leading-[1.12] line-clamp-1"
              style={{
                fontFamily: '"Inter Tight", "Plus Jakarta Sans", sans-serif',
                fontSize: 'clamp(22px, 3vw, 40px)',
              }}
              title={activeBook?.title}
            >
              {activeBook?.title}
            </div>
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            aria-label="Cuốn sách tiếp theo"
            onClick={() => stepShelf(1)}
            onMouseEnter={() => setCursorState('btn')}
            onMouseLeave={() => setCursorState('default')}
            className="pointer-events-auto absolute right-4 sm:right-[calc(50%-min(25vw,310px))] w-11 h-11 flex items-center justify-center text-[#1F3FB0] hover:scale-110 transition-transform cursor-pointer max-md:top-[82px] max-md:right-3"
          >
            <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M18 1l5 5-5 5M23 6H0" />
            </svg>
          </button>
        </div>

        {/* Masked Subtitle (Author) */}
        <div className="overflow-hidden w-[min(80vw,640px)] mt-2">
          <div
            ref={subMaskRef}
            className="cba-lbl text-[#1F3FB0]"
            style={{ fontSize: '9.5px', letterSpacing: '0.24em' }}
          >
            TÁC GIẢ / {activeBook?.author}
          </div>
        </div>

        {/* Cobalt Short Rule */}
        <div className="w-[18px] h-px bg-[#1F3FB0] my-2.5" />

        {/* Masked Year — Category */}
        <div className="overflow-hidden w-[min(80vw,640px)]">
          <div
            ref={metaMaskRef}
            className="text-[#141414] font-medium uppercase"
            style={{
              fontFamily: '"Inter Tight", "Plus Jakarta Sans", sans-serif',
              fontSize: '10.5px',
              letterSpacing: '0.08em',
            }}
          >
            {activeBook ? `${formatYearDisplay(activeBook.publishedYear)} — ${getCategoryVi(activeBook.category)}` : ''}
          </div>
        </div>
      </div>

      {/* Bottom Chronological Timeline Ruler */}
      <div className="cba-timeline absolute left-4 right-4 sm:left-9 sm:right-9 bottom-7 sm:bottom-8 h-[42px] z-20">
        <div
          ref={timelineTrackRef}
          onClick={handleTimelineClick}
          onMouseEnter={() => setCursorState('btn')}
          onMouseLeave={() => setCursorState('default')}
          className="relative w-full h-full cursor-pointer"
        >
          {/* Baseline */}
          <div className="absolute left-0 right-0 top-[12px] h-px bg-[#1F3FB0]/75" />

          {/* Ticks */}
          {milestoneTicks.map((t, i) => (
            <div
              key={`${t.book.id}-tick-${i}`}
              className="absolute top-[12px] -translate-x-1/2 flex flex-col items-center pointer-events-none"
              style={{ left: `${t.pct}%` }}
            >
              <div
                className="w-px bg-[#1F3FB0]"
                style={{
                  height: t.isMajor ? '13px' : '7px',
                  opacity: t.isMajor ? 0.75 : 0.38,
                }}
              />
              {t.isMajor && (
                <span
                  className={`mt-1 text-[#1F3FB0] whitespace-nowrap font-medium ${
                    i > 0 && i < milestoneTicks.length - 1 ? 'max-md:hidden' : ''
                  }`}
                  style={{
                    fontFamily: '"Inter Tight", sans-serif',
                    fontSize: '9.5px',
                    transform:
                      i === 0
                        ? 'translateX(40%)'
                        : i === milestoneTicks.length - 1
                        ? 'translateX(-40%)'
                        : 'none',
                  }}
                >
                  {formatYearDisplay(t.book.publishedYear)}
                </span>
              )}
            </div>
          ))}

          {/* Gliding Cobalt Dot */}
          <div
            ref={timelineDotRef}
            className="absolute top-[12px] -translate-x-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full bg-[#1F3FB0] pointer-events-none shadow-xs"
            style={{ left: '50%' }}
          />
        </div>
      </div>

      {/* Subtle Footer Hint inside Hero */}
      <div className="absolute left-4 right-4 sm:left-9 sm:right-9 bottom-2 z-20 flex items-center justify-between text-[#1F3FB0] pointer-events-none">
        <span className="cba-lbl" style={{ fontSize: '9px' }}>
          KÉO HOẶC NHẤN MŨI TÊN ĐỂ XOAY KỆ SÁCH
        </span>
        <span className="cba-lbl hidden sm:inline" style={{ fontSize: '9px' }}>
          NHẤN VÀO BÌA GIỮA ĐỂ MỞ HỒ SƠ SÁCH
        </span>
      </div>

      {/* Custom Archival Cursor (Desktop pointer:fine when inside hero) */}
      {cursorActive && !isDetailVisible && (
        <div
          ref={cursorRef}
          aria-hidden="true"
          className="hidden md:flex fixed top-0 left-0 z-[100] w-[58px] h-[58px] pointer-events-none items-center justify-center"
        >
          <div
            className="absolute inset-0 rounded-full transition-[transform,background-color,border-color] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
            style={{
              border: `1.5px solid ${cursorState === 'open' ? '#1F3FB0' : '#141414'}`,
              backgroundColor: cursorState === 'open' ? '#1F3FB0' : 'transparent',
              transform:
                cursorState === 'open'
                  ? 'scale(1.75)'
                  : cursorState === 'spine'
                  ? 'scale(0.72)'
                  : cursorState === 'btn'
                  ? 'scale(0.55)'
                  : 'scale(1)',
            }}
          />
          <div
            className="w-[6px] h-[6px] rounded-full bg-[#141414] transition-transform duration-300"
            style={{
              transform: cursorState === 'open' || cursorState === 'btn' ? 'scale(0)' : 'scale(1)',
            }}
          />
          <div
            className="relative z-10 text-white text-center leading-tight transition-all duration-300"
            style={{
              fontFamily: '"Inter Tight", sans-serif',
              fontWeight: 600,
              fontSize: '10px',
              letterSpacing: '0.14em',
              transform: cursorState === 'open' ? 'scale(1)' : 'scale(0.5)',
              opacity: cursorState === 'open' ? 1 : 0,
            }}
          >
            MỞ
            <br />
            SÁCH
          </div>
        </div>
      )}

      {/* Fullscreen Paper Detail Sheet with Ink-Bleed SVG Poster Reveal & Complete Book Review */}
      {isDetailVisible && detailBook && (
        <div
          ref={detailRef}
          className="fixed inset-0 z-[70] bg-[#F3F0EA] text-[#141414] overflow-y-auto"
          style={{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }}
        >
          {/* Top Bar inside Detail Sheet */}
          <button
            type="button"
            onClick={closeDetailSheet}
            className="fixed top-6 left-5 sm:top-7 sm:left-9 z-[75] cba-box cba-lbl bg-[#F3F0EA]/95 text-[#141414] hover:bg-[#141414] hover:text-[#F3F0EA] transition-colors cursor-pointer shadow-xs"
          >
            ĐÓNG / CLOSE
          </button>

          <div className="fixed top-7 right-5 sm:right-9 z-[75] hidden sm:flex items-center gap-3 text-[#1F3FB0] bg-[#F3F0EA]/90 px-3 py-1 rounded-full">
            <span className="cba-lbl">ĐỌC &amp; TRẺ</span>
            <span className="w-8 h-px bg-[#1F3FB0]" />
            <span className="cba-lbl">HỒ SƠ &amp; REVIEW SÁCH</span>
          </div>

          <div className="min-h-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-[4vw] px-6 sm:px-[7vw] pt-24 pb-20 items-start max-w-[1440px] mx-auto">
            {/* Right Column first on mobile (sticky on desktop): SVG Ink-Bleed Poster */}
            <div className="lg:col-span-5 lg:order-2 lg:sticky lg:top-24 flex items-center justify-center">
              <svg
                viewBox="0 0 474 720"
                className="w-auto h-[42svh] lg:h-[min(100%,76vh)] max-w-full drop-shadow-[0_24px_48px_rgba(20,16,10,0.22)]"
              >
                <defs>
                  <filter id="cba-ink-bleed" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.011"
                      numOctaves="3"
                      seed="7"
                      result="noise"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="noise"
                      scale="120"
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                  <mask id="cba-poster-mask">
                    <rect width="474" height="720" fill="black" />
                    <g filter="url(#cba-ink-bleed)">
                      {INK_CIRCLES.map(([cx, cy], idx) => (
                        <circle
                          key={idx}
                          ref={(el) => {
                            inkCircleRefs.current[idx] = el;
                          }}
                          cx={cx}
                          cy={cy}
                          r="0"
                          fill="white"
                        />
                      ))}
                    </g>
                  </mask>
                </defs>

                <rect width="474" height="720" fill="#E8E3D9" rx="3" />
                <image
                  href={detailBook.coverUrl}
                  x="0"
                  y="0"
                  width="474"
                  height="720"
                  preserveAspectRatio="xMidYMid slice"
                  mask="url(#cba-poster-mask)"
                />
              </svg>
            </div>

            {/* Left Column: Complete Normal Book Review inside Masked Editorial Layout */}
            <div className="lg:col-span-7 lg:order-1 flex flex-col gap-5 max-w-[660px]">
              {/* 1. Category Label */}
              <div className="overflow-hidden">
                <div
                  ref={(el) => {
                    detailLineRefs.current[0] = el;
                  }}
                  className="cba-lbl text-[#1F3FB0]"
                >
                  {getCategoryVi(detailBook.category)} · THƯ VIỆN ĐỌC &amp; TRẺ
                </div>
              </div>

              {/* 2. Big Cobalt Title */}
              <div className="overflow-hidden">
                <h2
                  ref={(el) => {
                    detailLineRefs.current[1] = el;
                  }}
                  className="text-[#1F3FB0] font-semibold tracking-[-0.03em] leading-[1.06]"
                  style={{
                    fontFamily: '"Inter Tight", "Plus Jakarta Sans", sans-serif',
                    fontSize: 'clamp(32px, 4.2vw, 60px)',
                  }}
                >
                  {detailBook.title}
                </h2>
              </div>

              {/* 3. Meta line */}
              <div className="overflow-hidden">
                <div
                  ref={(el) => {
                    detailLineRefs.current[2] = el;
                  }}
                  className="flex flex-wrap items-center gap-3 cba-lbl text-[#6D6A63]"
                >
                  <span>Xuất bản: {formatYearDisplay(detailBook.publishedYear)}</span>
                  <span>/</span>
                  <span>Tác giả: {detailBook.author}</span>
                  <span>/</span>
                  <span className="inline-flex items-center gap-1 text-amber-700">
                    <Star size={12} className="fill-amber-500 text-amber-500" />
                    {detailBook.rating?.toFixed(1) || '4.8'} ({detailBook.reviewCount || 200}+ đánh giá)
                  </span>
                </div>
              </div>

              {/* 4. Action Buttons (Top quick access) */}
              <div className="overflow-hidden">
                <div
                  ref={(el) => {
                    detailLineRefs.current[3] = el;
                  }}
                  className="flex flex-wrap items-center gap-3 pt-1"
                >
                  <a
                    href={detailBook.readUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-[44px] px-5 border border-[#1F3FB0] bg-[#1F3FB0] text-[#F3F0EA] hover:bg-[#17318C] transition-colors inline-flex items-center gap-2 cba-lbl cursor-pointer"
                  >
                    <span>ĐỌC ONLINE MIỄN PHÍ</span>
                    <ExternalLink size={14} />
                  </a>

                  <button
                    type="button"
                    onClick={(e) => onToggleBookmark(e, detailBook)}
                    className={`h-[44px] px-4 border transition-colors inline-flex items-center gap-2 cba-lbl cursor-pointer ${
                      savedBookIds.includes(detailBook.id)
                        ? 'bg-[#141414] text-[#F3F0EA] border-[#141414]'
                        : 'border-[#141414]/40 text-[#141414] hover:border-[#141414] bg-white/60'
                    }`}
                  >
                    {savedBookIds.includes(detailBook.id) ? (
                      <>
                        <BookmarkCheck size={14} />
                        <span>ĐÃ LƯU VÀO TỦ SÁCH</span>
                      </>
                    ) : (
                      <>
                        <Bookmark size={14} />
                        <span>LƯU VÀO TỦ SÁCH</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 5. Normal Review Sections (What it is about + How it helps you) */}
              <div className="overflow-hidden">
                <div
                  ref={(el) => {
                    detailLineRefs.current[4] = el;
                  }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2"
                >
                  <div className="p-4 rounded-2xl bg-white/75 border border-[#141414]/15">
                    <div className="flex items-center gap-2 font-bold text-[#B56D4F] text-xs uppercase tracking-wider font-sans mb-1.5">
                      <Compass size={15} />
                      <span>Cuốn sách nói về điều gì?</span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-[#3A3530] font-lora leading-relaxed">
                      {detailBook.whatItIsAbout || detailBook.description}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/75 border border-[#141414]/15">
                    <div className="flex items-center gap-2 font-bold text-[#2D7F60] text-xs uppercase tracking-wider font-sans mb-1.5">
                      <Lightbulb size={15} />
                      <span>Cuốn sách giúp ích gì cho bạn?</span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-[#3A3530] font-lora leading-relaxed">
                      {detailBook.howItHelpsYou ||
                        'Mở rộng thế giới quan, rèn luyện tư duy sâu sắc và mang lại những giây phút thư giãn quý giá.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 6. Full Educational Value, Reader Review, Key Takeaway, Plot & Reading Sources */}
              <div className="overflow-hidden">
                <div
                  ref={(el) => {
                    detailLineRefs.current[5] = el;
                  }}
                  className="space-y-4 pt-1"
                >
                  {/* Educational Value & Core Themes */}
                  <div className="p-4 rounded-2xl bg-white/80 border border-[#141414]/15 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#141414] font-sans">
                      <Brain size={15} className="text-[#1F3FB0]" />
                      <span>Giá trị giáo dục &amp; Rèn luyện kỹ năng tư duy</span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-[#3A3530] font-lora leading-relaxed">
                      {detailBook.educationalValue ||
                        (detailBook.category === Category.EDUCATION
                          ? 'Nâng cao năng lực tự học, khai phóng tư duy phản biện, làm chủ kỹ năng quản lý thời gian và nâng tầm hiểu biết về cơ chế hoạt động của xã hội.'
                          : detailBook.category === Category.COMEDY
                          ? 'Rèn luyện óc quan sát sắc sảo, khả năng châm biếm lành mạnh, nuôi dưỡng lòng bao dung và sự lạc quan đối diện trước những nghịch cảnh cuộc đời.'
                          : detailBook.category === Category.HORROR
                          ? 'Khai thác tâm lý học hành vi, sự thấu hiểu về cơ chế nỗi sợ của con người, xây dựng bản lĩnh kiên cường và lòng dũng cảm khi đứng trước áp lực lớn.'
                          : 'Kích hoạt trí tưởng tượng vô hạn, tình yêu cái đẹp của nghệ thuật truyện tranh, bồi đắp lòng trắc ẩn, tình đồng đội và ý chí vượt khó vươn lên.')}
                    </p>
                    <div className="pt-2 border-t border-[#141414]/10 flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-[#6D6A63] font-sans">
                        <Tag size={12} className="text-[#1F3FB0]" />
                        <span>Chủ đề cốt lõi:</span>
                      </div>
                      {(detailBook.coreThemes || ['Bản lĩnh sống', 'Tư duy phản biện', 'Nuôi dưỡng tâm hồn']).map((theme, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#ECE8E0] text-[#1F3FB0] border border-[#1F3FB0]/20"
                        >
                          #{theme}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Reader Review */}
                  {detailBook.review && (
                    <div className="p-4 rounded-2xl bg-white border border-[#141414]/15">
                      <div className="flex items-center justify-between gap-3 mb-2 pb-2 border-b border-[#141414]/10">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#1F3FB0] text-white flex items-center justify-center text-xs font-bold font-sans">
                            {detailBook.review.reviewerName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-sans font-bold text-xs text-[#141414] block">
                              {detailBook.review.reviewerName}
                            </span>
                            {detailBook.review.reviewerRole && (
                              <span className="text-[11px] text-[#6D6A63] font-lora block">
                                {detailBook.review.reviewerRole}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={12} className="fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                      </div>
                      {detailBook.review.quote && (
                        <blockquote className="italic font-lora text-xs sm:text-[13px] text-[#1F3FB0] font-semibold mb-1.5">
                          {detailBook.review.quote}
                        </blockquote>
                      )}
                      <p className="text-xs sm:text-[13px] text-[#6D6A63] font-lora leading-relaxed">
                        {detailBook.review.howItHelpsYou}
                      </p>
                    </div>
                  )}

                  {/* Key Takeaway */}
                  {detailBook.keyTakeaway && (
                    <div className="p-4 rounded-xl bg-white/80 border-l-4 border-l-[#1F3FB0] border border-[#141414]/15">
                      <div className="flex items-center gap-1.5 font-bold text-[#1F3FB0] text-xs uppercase tracking-wider font-sans mb-1">
                        <Award size={14} />
                        <span>Bài học cốt lõi đọng lại:</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#141414] font-lora font-medium leading-relaxed">
                        “{detailBook.keyTakeaway}”
                      </p>
                    </div>
                  )}

                  {/* Plot Summary & Long Description */}
                  <div className="p-4 rounded-xl bg-[#E8E3D9]/75 border border-[#141414]/15 space-y-2">
                    <h4 className="font-playfair font-bold text-sm text-[#141414] uppercase tracking-wider">
                      Tóm tắt &amp; Bối cảnh tác phẩm
                    </h4>
                    <p className="text-xs sm:text-sm text-[#3A3530] leading-relaxed font-lora">
                      {detailBook.description}
                    </p>
                    {detailBook.longDescription && (
                      <p className="text-xs sm:text-[13px] text-[#6D6A63] leading-relaxed font-lora pt-1">
                        {detailBook.longDescription}
                      </p>
                    )}
                  </div>

                  {/* Recommended Reading Sources */}
                  <div className="p-4 rounded-2xl bg-white border border-[#141414]/15">
                    <div className="flex items-center gap-2 mb-3">
                      <Globe className="text-[#1F3FB0]" size={18} />
                      <h4 className="font-bold text-xs text-[#141414] uppercase tracking-wider font-sans">
                        Nguồn đọc đề xuất cho thể loại này:
                      </h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {detailBook.category === Category.COMICS ? (
                        <>
                          <a href="https://truyenqqviet.com" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2.5 bg-[#F3F0EA] rounded-xl border border-[#141414]/15 hover:border-[#1F3FB0] transition-all">
                            <span className="text-xs font-bold text-[#141414]">TruyenQQ (Manga/Comics)</span>
                            <ExternalLink size={13} className="text-[#1F3FB0]" />
                          </a>
                          <a href="https://nettruyenco.vn" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2.5 bg-[#F3F0EA] rounded-xl border border-[#141414]/15 hover:border-[#1F3FB0] transition-all">
                            <span className="text-xs font-bold text-[#141414]">NetTruyen (Truyện tranh)</span>
                            <ExternalLink size={13} className="text-[#1F3FB0]" />
                          </a>
                        </>
                      ) : (
                        <>
                          <a href="https://dtv-ebook.com.vn" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2.5 bg-[#F3F0EA] rounded-xl border border-[#141414]/15 hover:border-[#1F3FB0] transition-all">
                            <span className="text-xs font-bold text-[#141414]">DTV-eBook (Kho sách lớn)</span>
                            <ExternalLink size={13} className="text-[#1F3FB0]" />
                          </a>
                          <a href="https://vukhoa.com" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2.5 bg-[#F3F0EA] rounded-xl border border-[#141414]/15 hover:border-[#1F3FB0] transition-all">
                            <span className="text-xs font-bold text-[#141414]">Vukhoa.com (Sách kỹ năng)</span>
                            <ExternalLink size={13} className="text-[#1F3FB0]" />
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
