import { ReadingVortexItem, VortexArtMotif } from '../data/readingVortexData';

const W = 1024;
const H = 640;
const M = 30;
const FONT_STACK = '"Anybody", "Be Vietnam Pro", system-ui, sans-serif';

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function setFont(
  ctx: CanvasRenderingContext2D,
  weight: number,
  size: number,
  stretch: 'condensed' | 'extra-condensed' | 'normal' = 'condensed'
) {
  if ('fontStretch' in ctx) {
    (ctx as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = stretch;
  }
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
}

function fitLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  weight: number,
  startSize: number,
  maxWidth: number,
  stretch: 'condensed' | 'extra-condensed' | 'normal' = 'condensed'
): number {
  let size = startSize;
  while (size > 20) {
    setFont(ctx, weight, size, stretch);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function drawRingDotBrand(
  ctx: CanvasRenderingContext2D,
  name: string,
  rightX: number,
  centerY: number,
  size: number,
  inkColor: string,
  dotInnerColor: string,
  align: 'right' | 'center' = 'right'
) {
  setFont(ctx, 800, size, 'condensed');
  const textW = ctx.measureText(name).width;
  const rOuter = size * 0.34;
  const gap = size * 0.28;
  const totalW = rOuter * 2 + gap + textW;
  const startX = align === 'right' ? rightX - totalW : rightX - totalW / 2;

  const cx = startX + rOuter;
  ctx.save();
  ctx.fillStyle = inkColor;
  ctx.beginPath();
  ctx.arc(cx, centerY - size * 0.04, rOuter, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = dotInnerColor;
  ctx.beginPath();
  ctx.arc(cx, centerY - size * 0.04, rOuter * 0.42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = inkColor;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(name, startX + rOuter * 2 + gap, centerY);
  ctx.restore();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focusY: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) * 0.5;
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * focusY));
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawEditorialMotif(
  ctx: CanvasRenderingContext2D,
  motif: VortexArtMotif,
  item: ReadingVortexItem,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  // Deep architectural canvas surface
  const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  bgGrad.addColorStop(0, '#141112');
  bgGrad.addColorStop(0.55, '#1D1718');
  bgGrad.addColorStop(1, '#0F0C0D');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(x, y, w, h);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(245,243,242,0.06)';
  ctx.lineWidth = 1;
  const stepX = w / 8;
  const stepY = h / 5;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * stepX, y);
    ctx.lineTo(x + i * stepX, y + h);
    ctx.stroke();
  }
  for (let j = 1; j < 5; j++) {
    ctx.beginPath();
    ctx.moveTo(x, y + j * stepY);
    ctx.lineTo(x + w, y + j * stepY);
    ctx.stroke();
  }

  const cx = x + w * 0.56;
  const cy = y + h * 0.48;
  const accent = item.color === '#E5E5E0' || item.color === '#F2F0EA' ? '#E05A3C' : item.color;

  // Ambient radial glow behind motif
  const rad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.65);
  rad.addColorStop(0, `${accent}55`);
  rad.addColorStop(1, 'rgba(13,8,9,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(x, y, w, h);

  if (motif === 'waves') {
    // Neuroplasticity synapse sine waves
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.strokeStyle = k === 2 ? '#FCEB93' : k % 2 === 0 ? accent : 'rgba(245,243,242,0.32)';
      ctx.lineWidth = k === 2 ? 3.5 : 1.8;
      for (let t = 0; t <= 1; t += 0.01) {
        const px = x + w * 0.08 + t * w * 0.84;
        const amp = (28 + k * 14) * Math.sin(t * Math.PI);
        const py = cy + Math.sin(t * Math.PI * (3 + k * 0.6) + k) * amp;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (motif === 'twomin') {
    // 2-minute precision dial & single-page marker
    ctx.strokeStyle = 'rgba(245,243,242,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 140, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 140, -Math.PI / 2, -Math.PI / 2 + Math.PI * 0.42);
    ctx.stroke();

    ctx.fillStyle = '#F5F3F2';
    setFont(ctx, 800, 74, 'condensed');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('02:00', cx, cy);
  } else if (motif === 'streak') {
    // 21-day matrix (7x3 dots)
    const cols = 7;
    const rows = 3;
    const sp = 56;
    const sx = cx - ((cols - 1) * sp) / 2;
    const sy = cy - ((rows - 1) * sp) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        ctx.beginPath();
        ctx.arc(sx + c * sp, sy + r * sp, idx < 15 ? 15 : 12, 0, Math.PI * 2);
        if (idx < 14) {
          ctx.fillStyle = accent;
          ctx.fill();
        } else if (idx === 14) {
          ctx.fillStyle = '#FCEB93';
          ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(245,243,242,0.35)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  } else if (motif === 'barrier') {
    // Split contrast: distraction noise vs quiet page arc
    ctx.strokeStyle = 'rgba(245,243,242,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 170, cy - 110, 120, 220);
    ctx.beginPath();
    ctx.moveTo(cx - 190, cy + 130);
    ctx.lineTo(cx - 30, cy - 130);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Clean open page silhouette on right
    ctx.fillStyle = '#F5F3F2';
    roundRectPath(ctx, cx + 20, cy - 115, 160, 230, 10);
    ctx.fill();
    ctx.fillStyle = '#141112';
    for (let l = 0; l < 7; l++) {
      ctx.fillRect(cx + 42, cy - 75 + l * 24, l % 2 === 0 ? 114 : 88, 6);
    }
  } else if (motif === 'focus') {
    // SQ3R 5 concentric focal rings
    [165, 130, 95, 62, 28].forEach((radSize, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radSize, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 2 ? accent : `rgba(245,243,242,${0.14 + idx * 0.14})`;
      ctx.lineWidth = idx === 2 ? 4 : 1.5;
      ctx.stroke();
    });
  } else if (motif === 'parallel') {
    // 3 overlapping reading spines
    const colors = ['#D01C35', '#F2F0EA', '#C9A27A'];
    colors.forEach((col, i) => {
      ctx.save();
      ctx.translate(cx - 75 + i * 75, cy);
      ctx.rotate((i - 1) * 0.12);
      ctx.fillStyle = col;
      roundRectPath(ctx, -46, -125, 92, 250, 12);
      ctx.fill();
      ctx.restore();
    });
  } else if (motif === 'sanctuary') {
    // Warm architectural lamp cone over open book
    const cone = ctx.createRadialGradient(cx, cy - 160, 12, cx, cy + 60, 260);
    cone.addColorStop(0, 'rgba(252,235,147,0.75)');
    cone.addColorStop(0.5, 'rgba(201,162,122,0.22)');
    cone.addColorStop(1, 'rgba(13,8,9,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 150);
    ctx.lineTo(cx - 210, cy + 160);
    ctx.lineTo(cx + 210, cy + 160);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F5F3F2';
    roundRectPath(ctx, cx - 105, cy + 35, 100, 72, 6);
    ctx.fill();
    roundRectPath(ctx, cx + 5, cy + 35, 100, 72, 6);
    ctx.fill();
  } else {
    // 4 Reader archetypes / Journal ledger cards
    for (let i = 0; i < 4; i++) {
      const bx = cx - 150 + (i % 2) * 165;
      const by = cy - 115 + Math.floor(i / 2) * 125;
      ctx.strokeStyle = i === 0 ? accent : 'rgba(245,243,242,0.28)';
      ctx.lineWidth = i === 0 ? 3 : 1.5;
      roundRectPath(ctx, bx, by, 145, 105, 10);
      ctx.stroke();
      ctx.fillStyle = i === 0 ? accent : 'rgba(245,243,242,0.45)';
      setFont(ctx, 700, 26, 'condensed');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`0${i + 1}`, bx + 16, by + 14);
    }
  }

  // Metric stamp bottom-right inside visual panel
  ctx.fillStyle = 'rgba(245,243,242,0.6)';
  setFont(ctx, 600, 20, 'normal');
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`${item.stats[0].value} · ${item.year}`, x + w - 28, y + h - 22);

  ctx.restore();
}

export function drawVortexCardCanvas(
  canvas: HTMLCanvasElement,
  item: ReadingVortexItem,
  img?: HTMLImageElement | null
) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = item.color;
  ctx.fillRect(0, 0, W, H);

  const renderPanelMedia = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    if (img && img.complete && img.naturalWidth > 0) {
      drawCoverImage(ctx, img, x, y, w, h, item.focusY);
    } else if (item.motif) {
      drawEditorialMotif(ctx, item.motif, item, x, y, w, h);
    } else {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#1B1517');
      grad.addColorStop(1, '#0E0A0B');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  };

  if (item.layout === 'band') {
    // Photo / visual from (30, 168) to right/bottom margins
    renderPanelMedia(M, 168, W - M * 2, H - 168 - M, 20);

    // Headline in top 168px band, left at 42
    const size = fitLines(ctx, item.headline, 800, 62, 590, 'condensed');
    const lh = size * 0.94;
    const blockH = lh * item.headline.length;
    const startY = (168 - blockH) / 2 + lh * 0.78;
    ctx.fillStyle = item.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 800, size, 'condensed');
    item.headline.forEach((line, idx) => {
      ctx.fillText(line, 42, startY + idx * lh);
    });

    // Brand pill right-aligned at (W - 40, 64)
    drawRingDotBrand(ctx, item.brand, W - 40, 64, 34, item.ink, item.color, 'right');
  } else if (item.layout === 'side') {
    // Photo / visual fills x 250 -> right margin, full height inside margins
    renderPanelMedia(250, M, W - 250 - M, H - M * 2, 20);

    // Subtle dark gradient top-right for white pill legibility
    const topScrim = ctx.createLinearGradient(0, M, 0, 170);
    topScrim.addColorStop(0, 'rgba(0,0,0,0.48)');
    topScrim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    roundRectPath(ctx, 250, M, W - 250 - M, H - M * 2, 20);
    ctx.clip();
    ctx.fillStyle = topScrim;
    ctx.fillRect(250, M, W - 250 - M, 140);
    ctx.restore();

    // Rotated -90 deg uppercase extra-condensed headline running up left strip
    const upperLines = item.headline.map((l) => l.toUpperCase());
    const size = fitLines(ctx, upperLines, 900, 96, H - 72, 'extra-condensed');
    const lh = size * 0.88;
    ctx.save();
    ctx.translate(42, H - 34);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = item.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 900, size, 'extra-condensed');
    upperLines.forEach((line, idx) => {
      ctx.fillText(line, 0, idx * lh + size * 0.72);
    });
    ctx.restore();

    drawRingDotBrand(ctx, item.brand, W - 56, 74, 30, '#FFFFFF', item.color, 'right');
  } else {
    // Full bleed inside 18px frame (radius 22)
    renderPanelMedia(18, 18, W - 36, H - 36, 22);

    ctx.save();
    roundRectPath(ctx, 18, 18, W - 36, H - 36, 22);
    ctx.clip();
    const scrim = ctx.createLinearGradient(0, H * 0.36, 0, H - 18);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = scrim;
    ctx.fillRect(18, H * 0.36, W - 36, H * 0.64);
    ctx.restore();

    // White headline bottom-left at x = 58, last baseline 62px above bottom
    const size = fitLines(ctx, item.headline, 800, 72, 740, 'condensed');
    const lh = size * 0.94;
    const baseLast = H - 62;
    const firstBase = baseLast - (item.headline.length - 1) * lh;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 800, size, 'condensed');
    item.headline.forEach((line, idx) => {
      ctx.fillText(line, 58, firstBase + idx * lh);
    });

    // Solid pill in campaign color top-right (54px tall, radius 27)
    setFont(ctx, 800, 28, 'condensed');
    const textW = ctx.measureText(item.brand).width;
    const pillW = textW + 84;
    const pillH = 54;
    const pillX = W - 40 - pillW;
    const pillY = 40;
    ctx.save();
    ctx.fillStyle = item.color;
    roundRectPath(ctx, pillX, pillY, pillW, pillH, 27);
    ctx.fill();
    ctx.restore();

    drawRingDotBrand(ctx, item.brand, pillX + pillW / 2, pillY + pillH / 2 + 1, 28, item.ink, item.color, 'center');
  }
}
