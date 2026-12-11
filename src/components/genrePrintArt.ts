import type { SpecializedGenreItem } from '../pages/GenresPage';

export interface GenreArtworkAssets {
  canvas: HTMLCanvasElement;
  dataUrl: string;
}

const artworkCache = new Map<string, GenreArtworkAssets>();

const W = 567;
const H = 763;

function drawPaperGrain(ctx: CanvasRenderingContext2D, seed: number) {
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  ctx.save();
  for (let i = 0; i < 1600; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 0.6 + rand() * 1.4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(58,53,80,0.035)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, y, r, r);
  }
  ctx.restore();
}

function drawArchWindow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  width: number,
  height: number,
  fill: string
) {
  const r = width / 2;
  ctx.beginPath();
  ctx.moveTo(cx - r, topY + height);
  ctx.lineTo(cx - r, topY + r);
  ctx.arc(cx, topY + r, r, Math.PI, 0, false);
  ctx.lineTo(cx + r, topY + height);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawShortTitle(ctx: CanvasRenderingContext2D, genre: SpecializedGenreItem, inkColor: string) {
  const shortTitle = genre.title.split('/')[0].split('&')[0].trim().toUpperCase();
  ctx.save();
  ctx.fillStyle = inkColor;
  ctx.textAlign = 'center';

  let fontSize = 26;
  ctx.font = `600 ${fontSize}px "Oswald", "Be Vietnam Pro", sans-serif`;
  while (ctx.measureText(shortTitle).width > W - 120 && fontSize > 16) {
    fontSize -= 2;
    ctx.font = `600 ${fontSize}px "Oswald", "Be Vietnam Pro", sans-serif`;
  }
  ctx.fillText(shortTitle, W / 2, H - 72);

  ctx.font = `400 14px "DM Mono", "Be Vietnam Pro", monospace`;
  ctx.globalAlpha = 0.72;
  ctx.fillText(`CHUYÊN ĐỀ 02 · ${genre.badge.toUpperCase()}`, W / 2, H - 42);
  ctx.restore();
}

function paintGenreMotif(ctx: CanvasRenderingContext2D, genre: SpecializedGenreItem, idx: number) {
  const id = genre.id;

  // Base cream archival paper background
  ctx.fillStyle = '#FFF7E8';
  ctx.fillRect(0, 0, W, H);

  // Subtle tinted inner mat
  const bgTints: Record<string, string> = {
    fiction: '#F8E3D4',
    'self-help': '#FCEFD2',
    healing: '#FCE3E2',
    comics: '#E3EFF6',
    finance: '#E2EFE7',
    history: '#EDE6F4',
    science: '#E7EBF2',
    biography: '#F5EAD8',
    poetry: '#FAE4E6',
    art: '#FDF0CE',
    travel: '#E2EEF8',
    spirituality: '#ECE5F7',
  };
  ctx.fillStyle = bgTints[id] || '#FAF1E0';
  ctx.fillRect(28, 28, W - 56, H - 140);

  // Inner archival border
  ctx.strokeStyle = 'rgba(58,53,80,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, W - 56, H - 140);

  ctx.save();
  ctx.beginPath();
  ctx.rect(28, 28, W - 56, H - 140);
  ctx.clip();

  if (id === 'fiction') {
    // Terracotta night arch, floating moon, open book silhouette & winding river
    drawArchWindow(ctx, W / 2, 72, 340, 440, '#8C4328');
    ctx.fillStyle = '#FCEB93';
    ctx.beginPath();
    ctx.arc(W / 2 + 65, 165, 42, 0, Math.PI * 2);
    ctx.fill();

    // Rolling dusk hills
    ctx.fillStyle = '#5B2B1B';
    ctx.beginPath();
    ctx.moveTo(80, 520);
    ctx.quadraticCurveTo(210, 350, 340, 460);
    ctx.quadraticCurveTo(430, 510, 490, 410);
    ctx.lineTo(490, 560);
    ctx.lineTo(80, 560);
    ctx.closePath();
    ctx.fill();

    // Open book centerpiece
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.moveTo(W / 2, 420);
    ctx.quadraticCurveTo(W / 2 - 95, 385, W / 2 - 145, 415);
    ctx.lineTo(W / 2 - 145, 515);
    ctx.quadraticCurveTo(W / 2 - 80, 485, W / 2, 525);
    ctx.quadraticCurveTo(W / 2 + 80, 485, W / 2 + 145, 515);
    ctx.lineTo(W / 2 + 145, 415);
    ctx.quadraticCurveTo(W / 2 + 95, 385, W / 2, 420);
    ctx.fill();
    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (id === 'self-help') {
    // Sunburst + ascending ochre & butter staircase
    ctx.fillStyle = '#FBE46D';
    ctx.beginPath();
    ctx.arc(W / 2, 220, 128, 0, Math.PI * 2);
    ctx.fill();

    const steps = 6;
    for (let s = 0; s < steps; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#B56D4F' : '#3A3550';
      const sw = 280 - s * 36;
      const sx = W / 2 - 140 + s * 28;
      const sy = 485 - s * 42;
      ctx.fillRect(sx, sy, sw, 42);
    }

    // North star spark
    ctx.fillStyle = '#3A3550';
    ctx.beginPath();
    ctx.moveTo(W / 2 + 78, 130);
    ctx.quadraticCurveTo(W / 2 + 78, 178, W / 2 + 126, 178);
    ctx.quadraticCurveTo(W / 2 + 78, 178, W / 2 + 78, 226);
    ctx.quadraticCurveTo(W / 2 + 78, 178, W / 2 + 30, 178);
    ctx.quadraticCurveTo(W / 2 + 78, 178, W / 2 + 78, 130);
    ctx.fill();
  } else if (id === 'healing') {
    // Striped teacup, citrus slice & botanical sprigs (homage to calm morning tea)
    ctx.fillStyle = '#F7D2D1';
    ctx.fillRect(50, 395, W - 100, 180);

    // Gingham table stripes
    ctx.fillStyle = 'rgba(192,92,110,0.22)';
    for (let x = 50; x < W - 50; x += 36) {
      ctx.fillRect(x, 395, 16, 180);
    }

    // Botanical leaves behind cup
    ctx.strokeStyle = '#3A6B5C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 30, 395);
    ctx.quadraticCurveTo(W / 2 - 100, 240, W / 2 - 130, 140);
    ctx.stroke();

    ctx.fillStyle = '#538E78';
    const leaves = [
      [W / 2 - 90, 260, -0.6],
      [W / 2 - 115, 200, -0.4],
      [W / 2 - 65, 210, 0.5],
      [W / 2 - 125, 145, 0.2],
    ];
    for (const [lx, ly, rot] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Striped ceramic mug
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 75, 295, 165, 145, [8, 8, 56, 56]);
    ctx.fill();
    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Stripes on mug
    ctx.fillStyle = '#C05C6E';
    ctx.fillRect(W / 2 - 73, 330, 161, 20);
    ctx.fillRect(W / 2 - 73, 370, 161, 18);

    // Handle
    ctx.beginPath();
    ctx.arc(W / 2 + 95, 360, 32, -Math.PI / 2, Math.PI / 2);
    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Citrus lemon slice
    ctx.fillStyle = '#FBE46D';
    ctx.beginPath();
    ctx.arc(W / 2 + 125, 455, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFF9EC';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (id === 'comics') {
    // Dynamic graphic panels + bold sunburst
    ctx.fillStyle = '#367B99';
    ctx.fillRect(62, 68, 215, 230);
    ctx.fillStyle = '#FBE46D';
    ctx.fillRect(292, 68, 213, 145);
    ctx.fillStyle = '#C05C6E';
    ctx.fillRect(292, 228, 213, 210);
    ctx.fillStyle = '#FFF9EC';
    ctx.fillRect(62, 314, 215, 215);

    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 5;
    ctx.strokeRect(62, 68, 215, 230);
    ctx.strokeRect(292, 68, 213, 145);
    ctx.strokeRect(292, 228, 213, 210);
    ctx.strokeRect(62, 314, 215, 215);

    // Halftone circle motif
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.arc(170, 182, 54, 0, Math.PI * 2);
    ctx.fill();

    // Speech bubble
    ctx.fillStyle = '#3A3550';
    ctx.beginPath();
    ctx.ellipse(398, 333, 68, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(355, 365);
    ctx.lineTo(332, 405);
    ctx.lineTo(385, 375);
    ctx.fill();
  } else if (id === 'finance') {
    // Emerald geometric columns, golden coin sun & balance beam
    ctx.fillStyle = '#2D7F60';
    const heights = [150, 230, 320, 400];
    heights.forEach((bh, bIdx) => {
      ctx.fillRect(88 + bIdx * 102, 515 - bh, 74, bh);
    });

    // Golden rising arc & sun coin
    ctx.fillStyle = '#FCEB93';
    ctx.beginPath();
    ctx.arc(185, 190, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = '#B56D4F';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(95, 420);
    ctx.quadraticCurveTo(260, 310, 445, 130);
    ctx.stroke();
  } else if (id === 'history') {
    // Classical plum arch & concentric astrolabe rings
    drawArchWindow(ctx, W / 2, 76, 330, 455, '#6B5490');

    // Inner stone columns
    ctx.fillStyle = '#F5EBD8';
    ctx.fillRect(145, 305, 32, 225);
    ctx.fillRect(W - 177, 305, 32, 225);

    // Astrolabe / sun rings
    ctx.strokeStyle = '#FCEB93';
    ctx.lineWidth = 5;
    [52, 88, 122].forEach((r) => {
      ctx.beginPath();
      ctx.arc(W / 2, 245, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.fillStyle = '#FCEB93';
    ctx.beginPath();
    ctx.arc(W / 2, 245, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'science') {
    // Deep slate sky, prism triangle & refracted arc
    ctx.fillStyle = '#2B3044';
    ctx.fillRect(48, 54, W - 96, H - 196);

    // Orbital ellipses
    ctx.strokeStyle = 'rgba(252,235,147,0.65)';
    ctx.lineWidth = 3;
    [0.5, -0.5, 0].forEach((ang) => {
      ctx.save();
      ctx.translate(W / 2, 290);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, 180, 62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Center prism
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.moveTo(W / 2, 180);
    ctx.lineTo(W / 2 + 100, 360);
    ctx.lineTo(W / 2 - 100, 360);
    ctx.closePath();
    ctx.fill();

    // Accent planetary nodes
    ctx.fillStyle = '#67B7D1';
    ctx.beginPath();
    ctx.arc(W / 2 + 125, 210, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7D2D1';
    ctx.beginPath();
    ctx.arc(W / 2 - 135, 350, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'biography') {
    // Oval archival portrait frame + fountain pen nib
    ctx.fillStyle = '#B56D4F';
    ctx.beginPath();
    ctx.ellipse(W / 2, 255, 130, 165, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Abstract silhouette bust inside cameo
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.arc(W / 2, 215, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(W / 2, 335, 76, 60, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Manuscript lines
    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 3;
    for (let l = 0; l < 4; l++) {
      ctx.beginPath();
      ctx.moveTo(115, 460 + l * 26);
      ctx.lineTo(W - 115 - (l === 3 ? 90 : 0), 460 + l * 26);
      ctx.stroke();
    }
  } else if (id === 'poetry') {
    // Tall striped pitcher with white daisies & blush background
    ctx.fillStyle = '#F7D2D1';
    ctx.fillRect(48, 54, W - 96, H - 196);

    // Vase body
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 48, 305);
    ctx.quadraticCurveTo(W / 2 - 102, 430, W / 2 - 64, 535);
    ctx.lineTo(W / 2 + 64, 535);
    ctx.quadraticCurveTo(W / 2 + 102, 430, W / 2 + 48, 305);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Vertical stripes on vase
    ctx.strokeStyle = '#3A3550';
    ctx.lineWidth = 6;
    [-34, -12, 12, 34].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(W / 2 + ox * 0.8, 315);
      ctx.lineTo(W / 2 + ox, 525);
      ctx.stroke();
    });

    // Daisy stems and blooms
    const blooms = [
      [W / 2 - 70, 195],
      [W / 2 + 10, 145],
      [W / 2 + 78, 210],
    ];
    blooms.forEach(([bx, by]) => {
      ctx.strokeStyle = '#2D7F60';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W / 2, 305);
      ctx.lineTo(bx, by);
      ctx.stroke();

      for (let p = 0; p < 8; p++) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate((p * Math.PI) / 4);
        ctx.fillStyle = '#FFF9EC';
        ctx.beginPath();
        ctx.ellipse(0, -24, 9, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FBE46D';
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'art') {
    // Bold gouache shapes (Matisse/Bauhaus spirit)
    ctx.fillStyle = '#2B5B84';
    ctx.beginPath();
    ctx.arc(W / 2 - 40, 265, 130, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FBE46D';
    ctx.fillRect(W / 2 - 15, 110, 185, 250);

    ctx.fillStyle = '#C05C6E';
    ctx.beginPath();
    ctx.arc(W / 2 + 55, 405, 88, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping organic brushstroke cutout
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.moveTo(140, 240);
    ctx.bezierCurveTo(220, 140, 320, 380, 425, 220);
    ctx.lineTo(425, 275);
    ctx.bezierCurveTo(315, 435, 215, 195, 140, 295);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'travel') {
    // Window arch framing sunlit sea & layered mountains
    drawArchWindow(ctx, W / 2, 74, 340, 455, '#3182CE');

    // Sun
    ctx.fillStyle = '#FCEB93';
    ctx.beginPath();
    ctx.arc(W / 2 + 55, 175, 48, 0, Math.PI * 2);
    ctx.fill();

    // Mountains
    ctx.fillStyle = '#1E4E79';
    ctx.beginPath();
    ctx.moveTo(110, 529);
    ctx.lineTo(225, 285);
    ctx.lineTo(350, 529);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2D7F60';
    ctx.beginPath();
    ctx.moveTo(215, 529);
    ctx.lineTo(355, 325);
    ctx.lineTo(458, 529);
    ctx.closePath();
    ctx.fill();

    // Horizon sail
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 70, 460);
    ctx.lineTo(W / 2 - 40, 385);
    ctx.lineTo(W / 2 - 18, 460);
    ctx.closePath();
    ctx.fill();
  } else {
    // spirituality: Concentric zen ripples, lotus petals & crescent moon
    ctx.fillStyle = '#533E7B';
    ctx.fillRect(48, 54, W - 96, H - 196);

    ctx.strokeStyle = 'rgba(252,235,147,0.35)';
    ctx.lineWidth = 3;
    [80, 130, 180].forEach((r) => {
      ctx.beginPath();
      ctx.arc(W / 2, 310, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crescent moon
    ctx.fillStyle = '#FCEB93';
    ctx.beginPath();
    ctx.arc(W / 2, 165, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#533E7B';
    ctx.beginPath();
    ctx.arc(W / 2 + 16, 155, 36, 0, Math.PI * 2);
    ctx.fill();

    // Stylized lotus petals
    const petals = [-0.65, -0.32, 0, 0.32, 0.65];
    petals.forEach((ang) => {
      ctx.save();
      ctx.translate(W / 2, 420);
      ctx.rotate(ang);
      ctx.fillStyle = ang === 0 ? '#FFF9EC' : '#F7D2D1';
      ctx.beginPath();
      ctx.ellipse(0, -68, 28, 72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  ctx.restore();

  // Top small index tag on the artwork print itself
  ctx.fillStyle = '#3A3550';
  ctx.font = `500 13px "DM Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText(`NO. ${String(idx + 1).padStart(2, '0')}`, 42, 54);

  drawShortTitle(ctx, genre, '#3A3550');
  drawPaperGrain(ctx, idx + 7);
}

export function getGenrePrintArtwork(genre: SpecializedGenreItem, index: number): GenreArtworkAssets {
  const existing = artworkCache.get(genre.id);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    paintGenreMotif(ctx, genre, index);
  }

  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    dataUrl = '';
  }

  const assets: GenreArtworkAssets = { canvas, dataUrl };
  artworkCache.set(genre.id, assets);
  return assets;
}
