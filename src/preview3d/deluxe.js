import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// ============================================================================
//  DELUXE 3D-прототип: детализированный персонаж, живая ткань (Verlet-симуляция
//  мантии, пол камзола и шарфа), заклинание, готический зал со витражом.
//  Оригинальная процедурная сцена без сторонних ассетов.
// ============================================================================

const DATA = window.__PREVIEW3D__;
if (!DATA) throw new Error('Нет данных предпросмотра (preview3d.data.js)');

const TAU = Math.PI * 2;
const RENDER_W = 960;
const RENDER_H = 764;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const rndFactory = (seed) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s & 0xffff) / 0xffff;
  };
};
const hexToRgba = (hex, alpha) => {
  const c = new THREE.Color(hex);
  const n = c.getHex();
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};
const shadeHex = (hex, f) => {
  const c = new THREE.Color(hex);
  if (f >= 0) c.lerp(new THREE.Color('#ffffff'), f);
  else c.multiplyScalar(1 + f);
  return '#' + c.getHexString();
};

// ============================================================================
//  КАНВАСНЫЕ ТЕКСТУРЫ
// ============================================================================
function srgbTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function linearTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 2;
  return t;
}
function makeGlowTex(color) {
  return srgbTex(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, hexToRgba(color, 0.95));
    g.addColorStop(0.28, hexToRgba(color, 0.45));
    g.addColorStop(0.65, hexToRgba(color, 0.12));
    g.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
}
function makeSparkTex(color) {
  return srgbTex(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, hexToRgba('#ffffff', 1));
    g.addColorStop(0.2, hexToRgba(color, 0.95));
    g.addColorStop(0.55, hexToRgba(color, 0.35));
    g.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}
function makeWeaveBump() {
  return linearTex(192, 192, (ctx, W, H) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
    const rnd = rndFactory(17);
    for (let i = 0; i < H; i += 3) {
      ctx.strokeStyle = `rgba(255,255,255,${0.07 + rnd() * 0.05})`;
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(W, i);
      ctx.stroke();
      ctx.strokeStyle = `rgba(0,0,0,${0.07 + rnd() * 0.05})`;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, H);
      ctx.stroke();
    }
    for (let i = 0; i < 800; i += 1) {
      const v = rnd() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${v},${v},${v},0.07)`;
      ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
    }
  });
}
function makeLeatherBump() {
  return linearTex(192, 192, (ctx, W, H) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
    const rnd = rndFactory(29);
    for (let i = 0; i < 2400; i += 1) {
      const v = rnd() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.1})`;
      ctx.beginPath();
      ctx.arc(rnd() * W, rnd() * H, 1 + rnd() * 2, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 10 + i * 16 + rnd() * 5);
      ctx.bezierCurveTo(64, 6 + i * 16 + rnd() * 10, 128, 18 + i * 16 - rnd() * 10, W, 8 + i * 16 + rnd() * 4);
      ctx.stroke();
    }
  });
}
function makeWoodBump() {
  return linearTex(192, 192, (ctx, W, H) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
    const rnd = rndFactory(43);
    for (let i = 0; i < 60; i += 1) {
      const x = rnd() * W;
      ctx.strokeStyle = rnd() > 0.5 ? `rgba(255,255,255,${0.08 + rnd() * 0.14})` : `rgba(0,0,0,${0.08 + rnd() * 0.16})`;
      ctx.lineWidth = 0.8 + rnd() * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rnd() - 0.5) * 26, 64, x + (rnd() - 0.5) * 26, 128, x + (rnd() - 0.5) * 10, H);
      ctx.stroke();
    }
  });
}
function weaveLines(ctx, W, H, alpha) {
  const rnd = rndFactory(97);
  for (let i = 0; i < H; i += 4) {
    ctx.fillStyle = `rgba(255,255,255,${alpha * (0.4 + rnd() * 0.5)})`;
    ctx.fillRect(0, i, W, 1);
    ctx.fillStyle = `rgba(0,0,0,${alpha * (0.4 + rnd() * 0.5)})`;
    ctx.fillRect(0, i + 2, W, 1);
  }
  for (let i = 0; i < W; i += 4) {
    ctx.fillStyle = `rgba(0,0,0,${alpha * 0.35})`;
    ctx.fillRect(i, 0, 1, H);
    ctx.fillStyle = `rgba(255,255,255,${alpha * 0.3})`;
    ctx.fillRect(i + 2, 0, 1, H);
  }
}
function makeFabricTile(base, opts = {}) {
  const { accent = null, pattern = 'twill' } = opts;
  const tex = srgbTex(256, 256, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, shadeHex(base, 0.04));
    g.addColorStop(1, shadeHex(base, -0.14));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    weaveLines(ctx, W, H, 0.075);
    if (pattern === 'twill') {
      ctx.globalAlpha = 0.05;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      for (let i = -H; i < W; i += 9) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + H, H);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (pattern === 'damask') {
      const col = accent || '#F4C15D';
      ctx.strokeStyle = hexToRgba(col, 0.2);
      ctx.fillStyle = hexToRgba(col, 0.14);
      ctx.lineWidth = 1.2;
      for (let y = 0; y <= H; y += 32) {
        for (let x = 0; x <= W; x += 32) {
          const ox = (Math.floor(y / 32) % 2) * 16;
          ctx.beginPath();
          ctx.moveTo(x + ox, y - 8);
          ctx.lineTo(x + ox + 8, y);
          ctx.lineTo(x + ox, y + 8);
          ctx.lineTo(x + ox - 8, y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + ox, y, 2.2, 0, TAU);
          ctx.fill();
        }
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
function drawSideTrim(ctx, x0, w, H, trim, base) {
  ctx.fillStyle = trim;
  ctx.fillRect(x0, 0, w, H);
  ctx.fillStyle = hexToRgba(shadeHex(trim, 0.55), 0.9);
  ctx.fillRect(x0 === 0 ? w - 2 : x0, 0, 2, H);
  ctx.fillStyle = hexToRgba(shadeHex(trim, -0.55), 0.55);
  ctx.fillRect(x0 === 0 ? 0 : x0 + w - 2, 0, 2, H);
  ctx.fillStyle = hexToRgba(shadeHex(base, -0.35), 0.85);
  for (let y = 10; y < H; y += 22) {
    const cx = x0 + w / 2;
    ctx.beginPath();
    ctx.moveTo(cx, y - 4.5);
    ctx.lineTo(cx + 3.2, y);
    ctx.lineTo(cx, y + 4.5);
    ctx.lineTo(cx - 3.2, y);
    ctx.closePath();
    ctx.fill();
  }
}
function drawBottomTrim(ctx, y0, h, W, trim, base) {
  const rnd = rndFactory(51);
  ctx.fillStyle = trim;
  ctx.fillRect(0, y0, W, h);
  // Верхняя и нижняя кромки
  ctx.fillStyle = hexToRgba(shadeHex(trim, 0.6), 0.95);
  ctx.fillRect(0, y0, W, 2.5);
  ctx.fillStyle = hexToRgba(shadeHex(trim, -0.62), 0.65);
  ctx.fillRect(0, y0 + 4, W, 1.5);
  ctx.fillRect(0, y0 + h - 3, W, 3);
  // Орнамент: ромбы и волна
  const cy = y0 + h * 0.52;
  ctx.fillStyle = hexToRgba(shadeHex(base, -0.3), 0.9);
  ctx.strokeStyle = hexToRgba(shadeHex(base, -0.3), 0.9);
  ctx.lineWidth = 1.6;
  for (let x = 8; x < W; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, cy - 5.5);
    ctx.lineTo(x + 5.5, cy);
    ctx.lineTo(x, cy + 5.5);
    ctx.lineTo(x - 5.5, cy);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 9, cy, 2.4 + rnd() * 0.8, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = hexToRgba(shadeHex(trim, 0.7), 0.85);
  for (let x = 17; x < W; x += 18) {
    ctx.beginPath();
    ctx.arc(x, cy - 1, 1.3, 0, TAU);
    ctx.fill();
  }
}
function makePanelTexture(opts) {
  const { base, trim, mode = 'panel', sides = true, bottom = true, accent = null } = opts;
  const W = 256;
  const H = 384;
  return srgbTex(W, H, (ctx) => {
    if (mode === 'stripe') {
      const stripe = 34;
      for (let y = 0, i = 0; y < H; y += stripe, i += 1) {
        ctx.fillStyle = i % 2 === 0 ? base : trim;
        ctx.fillRect(0, y, W, stripe);
        // Лёгкий градиент внутри полосы
        const g = ctx.createLinearGradient(0, y, 0, y + stripe);
        g.addColorStop(0, 'rgba(255,255,255,0.10)');
        g.addColorStop(0.5, 'rgba(255,255,255,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.14)');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, W, stripe);
      }
      weaveLines(ctx, W, H, 0.08);
      ctx.fillStyle = hexToRgba(shadeHex(base, -0.6), 0.55);
      for (let y = stripe; y < H; y += stripe) ctx.fillRect(0, y - 1.5, W, 3);
      return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, shadeHex(base, 0.03));
    g.addColorStop(0.55, shadeHex(base, -0.08));
    g.addColorStop(1, shadeHex(base, -0.2));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    weaveLines(ctx, W, H, 0.085);
    if (mode === 'tile' && accent) {
      ctx.strokeStyle = hexToRgba(accent, 0.12);
      ctx.lineWidth = 1.5;
      for (let i = 0; i <= W; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, H);
        ctx.stroke();
      }
      for (let j = 0; j <= H; j += 64) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(W, j);
        ctx.stroke();
      }
      ctx.fillStyle = hexToRgba(accent, 0.2);
      for (let j = 32; j < H; j += 64) {
        for (let i = 32; i < W; i += 64) {
          ctx.beginPath();
          ctx.moveTo(i, j - 6);
          ctx.lineTo(i + 6, j);
          ctx.lineTo(i, j + 6);
          ctx.lineTo(i - 6, j);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    if (sides) {
      drawSideTrim(ctx, 0, 10, H, trim, base);
      drawSideTrim(ctx, W - 10, 10, H, trim, base);
    }
    if (bottom) drawBottomTrim(ctx, H - 34, 34, W, trim, base);
  });
}
function makeIrisTexture(eyeColor) {
  return srgbTex(128, 128, (ctx, W, H) => {
    const cx = W / 2;
    const cy = H / 2;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
    g.addColorStop(0, shadeHex(eyeColor, 0.55));
    g.addColorStop(0.34, shadeHex(eyeColor, 0.16));
    g.addColorStop(0.72, shadeHex(eyeColor, -0.12));
    g.addColorStop(0.9, shadeHex(eyeColor, -0.62));
    g.addColorStop(1, '#0c1410');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, TAU);
    ctx.fill();
    // Радиальные волокна радужки
    const rnd = rndFactory(71);
    for (let i = 0; i < 64; i += 1) {
      const a = (i / 64) * TAU + rnd() * 0.05;
      const r0 = 24 + rnd() * 12;
      const r1 = 55 + rnd() * 6;
      ctx.strokeStyle = rnd() > 0.5 ? hexToRgba(shadeHex(eyeColor, 0.5), 0.35) : hexToRgba(shadeHex(eyeColor, -0.5), 0.3);
      ctx.lineWidth = 1 + rnd() * 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    // Светлое кольцо вокруг зрачка
    ctx.strokeStyle = hexToRgba(shadeHex(eyeColor, 0.7), 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, TAU);
    ctx.stroke();
    // Тёмный лимбальный ободок
    ctx.strokeStyle = 'rgba(8,12,10,0.85)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, TAU);
    ctx.stroke();
  });
}
function makeMagicTexture(color) {
  return srgbTex(1024, 1024, (ctx) => {
    ctx.translate(512, 512);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    [474, 446, 318, 300, 196, 120].forEach((r, i) => {
      ctx.lineWidth = i === 0 ? 7 : i === 1 ? 3 : 2.4;
      ctx.globalAlpha = i > 2 ? 0.72 : 0.95;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
    });
    ctx.setLineDash([12, 18]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 405, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    // Семиконечная звезда
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    for (let i = 0; i <= 7; i += 1) {
      const a = (((i * 3) % 7) / 7) * TAU - Math.PI / 2;
      const x = Math.cos(a) * 446;
      const y = Math.sin(a) * 446;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.58;
    ctx.beginPath();
    for (let i = 0; i <= 14; i += 1) {
      const a = (((i * 5) % 14) / 14) * TAU - Math.PI / 2;
      const x = Math.cos(a) * 300;
      const y = Math.sin(a) * 300;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Внутренний круг с «пламенем»
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 21; i += 1) {
      const a = (((i * 8) % 21) / 21) * TAU - Math.PI / 2;
      const x = Math.cos(a) * 196;
      const y = Math.sin(a) * 196;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Руны по внешнему кольцу
    ctx.globalAlpha = 0.92;
    for (let i = 0; i < 36; i += 1) {
      const a = (i / 36) * TAU;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -460);
      ctx.rotate(Math.PI);
      ctx.lineWidth = 3;
      ctx.beginPath();
      const kind = i % 6;
      if (kind === 0) {
        ctx.moveTo(-9, 0);
        ctx.lineTo(9, 0);
        ctx.moveTo(0, -11);
        ctx.lineTo(0, 11);
      } else if (kind === 1) {
        ctx.arc(0, 0, 6, 0, TAU);
      } else if (kind === 2) {
        ctx.moveTo(-8, -6);
        ctx.lineTo(8, 0);
        ctx.lineTo(-8, 6);
      } else if (kind === 3) {
        ctx.moveTo(0, -10);
        ctx.lineTo(0, 10);
        ctx.moveTo(-7, -6);
        ctx.lineTo(0, -10);
        ctx.lineTo(7, -6);
      } else if (kind === 4) {
        ctx.moveTo(-7, 7);
        ctx.lineTo(0, -9);
        ctx.lineTo(7, 7);
      } else {
        ctx.moveTo(-8, -7);
        ctx.lineTo(-8, 7);
        ctx.lineTo(8, 7);
      }
      ctx.stroke();
      ctx.restore();
    }
    // Точки-звёзды
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * TAU - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 405, Math.sin(a) * 405, 7, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * TAU + 0.22;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 318, Math.sin(a) * 318, 4, 0, TAU);
      ctx.fill();
    }
  });
}
function makeDaisRuneTexture(color) {
  return srgbTex(512, 512, (ctx) => {
    ctx.translate(256, 256);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.lineCap = 'round';
    [236, 218, 168].forEach((r, i) => {
      ctx.lineWidth = i === 0 ? 5 : 2.4;
      ctx.globalAlpha = i === 0 ? 0.95 : 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
    });
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * TAU;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -227);
      ctx.rotate(Math.PI);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (i % 3 === 0) {
        ctx.moveTo(-6, -6);
        ctx.lineTo(6, 0);
        ctx.lineTo(-6, 6);
      } else if (i % 3 === 1) {
        ctx.arc(0, 0, 4.5, 0, TAU);
      } else {
        ctx.moveTo(0, -7);
        ctx.lineTo(0, 7);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const a = (((i * 3) % 8) / 8) * TAU;
      const x = Math.cos(a) * 218;
      const y = Math.sin(a) * 218;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
}
function archPath(ctx, W, H) {
  const p = new Path2D();
  const x0 = 86;
  const x1 = W - 86;
  const shoulder = 310;
  const apex = 34;
  p.moveTo(x0, H);
  p.lineTo(x0, shoulder);
  p.bezierCurveTo(x0, 190, 170, 82, W / 2, apex);
  p.bezierCurveTo(W - 170, 82, x1, 190, x1, shoulder);
  p.lineTo(x1, H);
  p.closePath();
  return p;
}
function makeWindowTexture() {
  const W = 520;
  const H = 780;
  const tex = srgbTex(W, H, (ctx) => {
    ctx.clearRect(0, 0, W, H);
    const arch = archPath(ctx, W, H);
    ctx.save();
    ctx.clip(arch);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1c2f8a');
    bg.addColorStop(0.45, '#121c5a');
    bg.addColorStop(1, '#0a0f36');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const palette = ['#2b6fe0', '#43b7ff', '#2fb7a5', '#6f5be0', '#e8b04a', '#ff8a5a', '#d0486a', '#8f5be8'];
    const rnd = rndFactory(123);
    const cell = 26;

    // Две боковые ланцетные створки
    for (const side of [0, 1]) {
      const x0 = side === 0 ? 128 : 272;
      const x1 = x0 + 120;
      const topY = 262;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, H - 14);
      ctx.lineTo(x0, topY + 70);
      ctx.quadraticCurveTo(x0, topY + 26, (x0 + x1) / 2, topY);
      ctx.quadraticCurveTo(x1, topY + 26, x1, topY + 70);
      ctx.lineTo(x1, H - 14);
      ctx.closePath();
      ctx.clip();
      for (let y = topY - 10; y < H; y += cell) {
        for (let x = x0; x < x1; x += cell) {
          const pick = palette[Math.floor(rnd() * palette.length)];
          const bright = 0.55 + rnd() * 0.5;
          ctx.fillStyle = hexToRgba(pick, 1);
          ctx.globalAlpha = 1;
          ctx.fillRect(x, y, cell, cell);
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,1)' : 'rgba(0,0,0,1)';
          ctx.globalAlpha = 0.08 + rnd() * 0.14;
          ctx.fillRect(x, y, cell, cell);
          ctx.globalAlpha = bright;
          // Ромб внутри ячейки
          ctx.fillStyle = hexToRgba(shadeHex(pick, rnd() > 0.5 ? 0.35 : -0.25), 0.55);
          ctx.beginPath();
          ctx.moveTo(x + cell / 2, y + 2);
          ctx.lineTo(x + cell - 2, y + cell / 2);
          ctx.lineTo(x + cell / 2, y + cell - 2);
          ctx.lineTo(x + 2, y + cell / 2);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#070b1c';
      ctx.lineWidth = 3;
      for (let y = topY - 10; y < H; y += cell) {
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
      }
      for (let x = x0; x < x1; x += cell) {
        ctx.beginPath();
        ctx.moveTo(x, topY - 10);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      ctx.restore();
      // Тонкая свинцовая окантовка створки
      ctx.strokeStyle = '#c99a4e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0, H - 14);
      ctx.lineTo(x0, topY + 70);
      ctx.quadraticCurveTo(x0, topY + 26, (x0 + x1) / 2, topY);
      ctx.quadraticCurveTo(x1, topY + 26, x1, topY + 70);
      ctx.lineTo(x1, H - 14);
      ctx.stroke();
    }

    // Центральная роза
    const cx = W / 2;
    const cy = 206;
    const roseR = 96;
    const petalCols = ['#ffd166', '#57c7ff', '#ff7e8a', '#b388ff', '#57e0c0', '#ffcf7a', '#7aa8ff', '#ff9f6e'];
    ctx.fillStyle = '#0d1338';
    ctx.beginPath();
    ctx.arc(cx, cy, roseR + 6, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 12; i += 1) {
      const a0 = (i / 12) * TAU - Math.PI / 2;
      const a1 = a0 + TAU / 12 - 0.06;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a0) * 28, cy + Math.sin(a0) * 28);
      ctx.arc(cx, cy, roseR, a0, a1);
      ctx.lineTo(cx + Math.cos(a1) * 28, cy + Math.sin(a1) * 28);
      ctx.closePath();
      const col = petalCols[i % petalCols.length];
      const pg = ctx.createRadialGradient(cx, cy, 22, cx, cy, roseR);
      pg.addColorStop(0, shadeHex(col, 0.45));
      pg.addColorStop(1, shadeHex(col, -0.2));
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = '#070b1c';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    // Внутренние лепестки
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU + 0.2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36, 22, 12, a, 0, TAU);
      ctx.fillStyle = hexToRgba(i % 2 ? '#ffe3a6' : '#9fe4ff', 0.78);
      ctx.fill();
      ctx.strokeStyle = '#0b1028';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = '#ffe6a8';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#b9873d';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Золотое обрамление розы
    ctx.strokeStyle = '#e2b463';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, roseR + 5, 0, TAU);
    ctx.stroke();

    // Верхнее сияние
    const topGlow = ctx.createRadialGradient(cx, 96, 2, cx, 96, 110);
    topGlow.addColorStop(0, 'rgba(255,230,170,0.55)');
    topGlow.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, 270);

    // Каменные переплёты между створками и розой
    ctx.fillStyle = '#0c1232';
    ctx.fillRect(250, 310, 20, H - 324);
    ctx.fillRect(128, 310, 264, 14);
    ctx.fillRect(128, 710, 264, 12);
    // Глубина витража: приглушаем «пастельность», чтобы стекло играло, а не светилось плакатом
    ctx.fillStyle = 'rgba(4, 8, 30, 0.36)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Каменная окантовка арки
    ctx.strokeStyle = '#caa060';
    ctx.lineWidth = 12;
    ctx.stroke(arch);
    ctx.strokeStyle = 'rgba(255,236,190,0.7)';
    ctx.lineWidth = 3;
    ctx.stroke(arch);
  });
  tex.anisotropy = 8;
  return tex;
}
function paintCrestBackground(ctx) {
  const bg = ctx.createRadialGradient(256, 232, 12, 256, 256, 258);
  bg.addColorStop(0, '#33499c');
  bg.addColorStop(0.55, '#141c48');
  bg.addColorStop(1, '#070b20');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);
  ctx.save();
  ctx.translate(256, 256);
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i += 1) {
    ctx.rotate(TAU / 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(250, -26);
    ctx.lineTo(250, 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function makeCrestTexture(svg) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  paintCrestBackground(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    paintCrestBackground(ctx);
    const scale = Math.min(430 / img.width, 430 / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (512 - w) / 2, (512 - h) / 2 + 6, w, h);
    texture.needsUpdate = true;
  };
  img.onerror = () => console.error('Crest texture failed');
  const source = svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
  return texture;
}

// ============================================================================
//  РАСПИСНЫЕ ФОНЫ ДЛЯ ГЕРБОВ (миниатюрные пейзажи в стиле старинной живописи)
// ============================================================================
function paintSoft(ctx, x, y, rx, ry, color, alpha, rot = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();
  ctx.restore();
}
function paintGlow(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexToRgba(color, alpha));
  g.addColorStop(0.42, hexToRgba(color, alpha * 0.42));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}
function paintSunburst(ctx, cx, cy, r, color, rays, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  for (let i = 0; i < rays; i += 1) {
    ctx.rotate(TAU / rays);
    ctx.globalAlpha = alpha * (i % 2 ? 0.55 : 1);
    ctx.beginPath();
    ctx.moveTo(r * 0.1, 0);
    ctx.lineTo(r * 1.9, -r * 0.09);
    ctx.lineTo(r * 1.9, r * 0.09);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function paintNoise(ctx, W, H, cols, rnd, count, alpha) {
  for (let i = 0; i < count; i += 1) {
    ctx.save();
    ctx.globalAlpha = alpha * (0.35 + rnd() * 0.8);
    ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 12 + rnd() * 52;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.25 + rnd() * 0.5), rnd() * Math.PI, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
function paintVignette(ctx, W, H, color, alpha) {
  const v = ctx.createRadialGradient(W / 2, H / 2, 110, W / 2, H / 2, 360);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, hexToRgba(color, alpha));
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
function paintStars(ctx, rnd, count, x0, y0, x1, y1, cols, maxR = 2.2) {
  for (let i = 0; i < count; i += 1) {
    ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
    ctx.globalAlpha = 0.35 + rnd() * 0.65;
    ctx.beginPath();
    ctx.arc(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 0.6 + rnd() * maxR, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function paintSparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  ctx.stroke();
  ctx.restore();
}
function paintTower(ctx, x, base, w, h, roofH, bodyCol, winCol, rnd) {
  ctx.fillStyle = bodyCol;
  ctx.fillRect(x - w / 2, base - h, w, h);
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 5, base - h);
  ctx.lineTo(x, base - h - roofH);
  ctx.lineTo(x + w / 2 + 5, base - h);
  ctx.closePath();
  ctx.fill();
  // Флажок на шпиле
  ctx.strokeStyle = bodyCol;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, base - h - roofH);
  ctx.lineTo(x, base - h - roofH - roofH * 0.35);
  ctx.stroke();
  ctx.fillStyle = winCol;
  for (let k = 0; k < Math.floor(h / 26); k += 1) {
    if (rnd() > 0.25) ctx.fillRect(x - 3, base - h + 12 + k * 24, 5, 9);
  }
}
function paintTree(ctx, x, base, h, cols, rnd) {
  // Ствол
  ctx.strokeStyle = '#3a2414';
  ctx.lineWidth = Math.max(4, h * 0.055);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x - h * 0.04, base - h * 0.35, x + h * 0.02, base - h * 0.55);
  ctx.stroke();
  // Крона из «мазков»
  for (let i = 0; i < 16; i += 1) {
    const a = rnd() * TAU;
    const rr = rnd() * h * 0.3;
    const cx = x + Math.cos(a) * rr;
    const cy = base - h * 0.68 + Math.sin(a) * rr * 0.72;
    ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.ellipse(cx, cy, h * (0.1 + rnd() * 0.1), h * (0.075 + rnd() * 0.06), rnd() * Math.PI, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function paintCrestScene(ctx, W, H, slug, pal, rnd) {
  ctx.clearRect(0, 0, W, H);
  if (slug === 'vspolokh') {
    // АРДЕНОР — огненный закат над скалами и замком
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#26081f');
    sky.addColorStop(0.32, '#6f1a2a');
    sky.addColorStop(0.6, '#cf5228');
    sky.addColorStop(0.8, '#f39a45');
    sky.addColorStop(1, '#3a0c15');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    paintSunburst(ctx, 256, 300, 180, '#ffd27a', 16, 0.13);
    paintGlow(ctx, 256, 300, 215, '#ffb454', 0.85);
    paintSoft(ctx, 256, 300, 104, 104, '#ffe7a8', 0.85);
    // Облака-мазки
    for (let i = 0; i < 16; i += 1) {
      const x = rnd() * W;
      const y = 34 + rnd() * 190;
      const w = 50 + rnd() * 130;
      paintSoft(ctx, x, y, w, 7 + rnd() * 10, rnd() > 0.5 ? '#ffb478' : '#4a1028', 0.22, rnd() * 0.24 - 0.12);
    }
    // Дальние скалы
    ctx.fillStyle = '#5c1826';
    ctx.beginPath();
    ctx.moveTo(0, 392);
    ctx.lineTo(58, 340);
    ctx.lineTo(120, 364);
    ctx.lineTo(188, 318);
    ctx.lineTo(252, 360);
    ctx.lineTo(330, 322);
    ctx.lineTo(402, 356);
    ctx.lineTo(470, 328);
    ctx.lineTo(512, 352);
    ctx.lineTo(512, 512);
    ctx.lineTo(0, 512);
    ctx.closePath();
    ctx.fill();
    // Замок на скалах
    paintTower(ctx, 62, 448, 36, 138, 48, '#2a0a14', '#ffd27a', rnd);
    paintTower(ctx, 108, 448, 28, 92, 38, '#2a0a14', '#ffd27a', rnd);
    paintTower(ctx, 152, 450, 22, 62, 28, '#2a0a14', '#ffd27a', rnd);
    paintTower(ctx, 456, 448, 32, 118, 44, '#2a0a14', '#ffd27a', rnd);
    paintTower(ctx, 414, 450, 24, 72, 32, '#2a0a14', '#ffd27a', rnd);
    // Ближние уступы
    ctx.fillStyle = '#1f0710';
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 428);
    ctx.lineTo(70, 406);
    ctx.lineTo(152, 448);
    ctx.lineTo(232, 470);
    ctx.lineTo(330, 478);
    ctx.lineTo(512, 466);
    ctx.lineTo(512, 512);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(512, 512);
    ctx.lineTo(512, 420);
    ctx.lineTo(440, 402);
    ctx.lineTo(370, 450);
    ctx.lineTo(300, 474);
    ctx.lineTo(210, 512);
    ctx.closePath();
    ctx.fill();
    // Огненные спирали
    ctx.save();
    ctx.lineCap = 'round';
    for (let s = 0; s < 4; s += 1) {
      ctx.strokeStyle = s % 2 ? 'rgba(255,205,110,0.6)' : 'rgba(255,125,66,0.55)';
      ctx.lineWidth = 4.5 - s * 0.7;
      ctx.shadowColor = '#ff9a4a';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      const baseX = s === 0 ? 34 : s === 1 ? 478 : s === 2 ? 86 : 428;
      const baseY = s < 2 ? 486 : 470;
      for (let i = 0; i <= 22; i += 1) {
        const t = i / 22;
        const x = baseX + Math.sin(t * 7 + s * 1.3) * 22 + (s >= 2 ? Math.sin(t * 3) * 46 : 0);
        const y = baseY - t * 170 - Math.cos(t * 5 + s) * 12;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x + Math.sin(t * 13 + s) * 6, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    // Искры
    for (let i = 0; i < 85; i += 1) {
      ctx.fillStyle = rnd() > 0.4 ? 'rgba(255,214,130,0.9)' : 'rgba(255,150,80,0.75)';
      ctx.beginPath();
      ctx.arc(rnd() * W, rnd() * H * 0.92, 0.8 + rnd() * 2.4, 0, TAU);
      ctx.fill();
    }
    paintNoise(ctx, W, H, ['#ff9a4a', '#ffd27a', '#7a1c2a', '#2a0920'], rnd, 26, 0.075);
    paintVignette(ctx, W, H, '#0c020a', 0.62);
  } else if (slug === 'korney') {
    // ТЕРРАНОР — золотая осень, холмы и янтарные рощи
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1a1207');
    sky.addColorStop(0.36, '#4a3214');
    sky.addColorStop(0.64, '#8a6327');
    sky.addColorStop(0.84, '#bd944e');
    sky.addColorStop(1, '#1e170a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    paintSunburst(ctx, 256, 196, 100, '#ffe2a0', 14, 0.08);
    paintGlow(ctx, 256, 196, 105, '#ffd486', 0.42);
    paintSoft(ctx, 256, 196, 32, 32, '#ffeec0', 0.78);
    for (let i = 0; i < 10; i += 1) {
      paintSoft(ctx, rnd() * W, 60 + rnd() * 140, 60 + rnd() * 90, 8 + rnd() * 9, rnd() > 0.5 ? '#ffe3a8' : '#6e4a1c', 0.2, rnd() * 0.2 - 0.1);
    }
    // Дальние холмы
    ctx.fillStyle = '#6a5020';
    ctx.beginPath();
    ctx.moveTo(0, 372);
    ctx.bezierCurveTo(90, 322, 170, 344, 250, 358);
    ctx.bezierCurveTo(330, 330, 420, 312, 512, 344);
    ctx.lineTo(512, 512);
    ctx.lineTo(0, 512);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#523d18';
    ctx.beginPath();
    ctx.moveTo(0, 404);
    ctx.bezierCurveTo(110, 356, 190, 394, 280, 400);
    ctx.bezierCurveTo(370, 372, 440, 372, 512, 392);
    ctx.lineTo(512, 512);
    ctx.lineTo(0, 512);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#30250f';
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 438);
    ctx.bezierCurveTo(120, 420, 240, 458, 350, 448);
    ctx.bezierCurveTo(420, 438, 470, 446, 512, 432);
    ctx.lineTo(512, 512);
    ctx.closePath();
    ctx.fill();
    // Осенние деревья по краям
    const treeCols = ['#b47726', '#c99238', '#8f4a16', '#696a2a', '#a65d1c', '#d2a04a'];
    paintTree(ctx, 44, 474, 170, treeCols, rnd);
    paintTree(ctx, 96, 486, 128, treeCols, rnd);
    paintTree(ctx, 150, 492, 84, treeCols, rnd);
    paintTree(ctx, 468, 474, 164, treeCols, rnd);
    paintTree(ctx, 416, 488, 122, treeCols, rnd);
    paintTree(ctx, 366, 494, 80, treeCols, rnd);
    // Тропинка
    ctx.fillStyle = 'rgba(240,206,140,0.34)';
    ctx.beginPath();
    ctx.moveTo(196, 512);
    ctx.quadraticCurveTo(248, 468, 256, 430);
    ctx.quadraticCurveTo(266, 468, 322, 512);
    ctx.closePath();
    ctx.fill();
    // Листья
    for (let i = 0; i < 46; i += 1) {
      ctx.save();
      ctx.translate(rnd() * W, rnd() * H);
      ctx.rotate(rnd() * TAU);
      ctx.globalAlpha = 0.55 + rnd() * 0.4;
      ctx.fillStyle = treeCols[Math.floor(rnd() * treeCols.length)];
      ctx.beginPath();
      ctx.ellipse(0, 0, 4 + rnd() * 4, 2 + rnd() * 2, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    paintNoise(ctx, W, H, ['#ffd27a', '#a85a1e', '#e8b45a', '#4a3a18'], rnd, 24, 0.06);
    paintVignette(ctx, W, H, '#0e0903', 0.72);
  } else if (slug === 'zerkala') {
    // АСТРОВИН — звёздная ночь, шпили и ветряные ленты
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#050a26');
    sky.addColorStop(0.4, '#12225f');
    sky.addColorStop(0.72, '#2c56b4');
    sky.addColorStop(1, '#0c183f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    paintStars(ctx, rnd, 150, 0, 0, W, 330, ['#ffffff', '#cfe2ff', '#ffe6ad', '#9fc6ff']);
    for (let i = 0; i < 10; i += 1) paintSparkle(ctx, 40 + rnd() * 430, 30 + rnd() * 250, 4 + rnd() * 5, '#fff4d8');
    // Луна с серпом
    paintGlow(ctx, 138, 138, 130, '#9cc4ff', 0.7);
    paintSoft(ctx, 138, 138, 42, 42, '#eef4ff', 0.96);
    paintSoft(ctx, 155, 131, 37, 37, '#0d1b4c', 0.92);
    // Ветер-облака
    for (let i = 0; i < 12; i += 1) {
      const x = rnd() * W;
      const y = 90 + rnd() * 180;
      paintSoft(ctx, x, y, 70 + rnd() * 110, 5 + rnd() * 8, rnd() > 0.5 ? '#7f9cf0' : '#2d3f8e', 0.22, rnd() * 0.3 - 0.15);
    }
    // Дальние горы
    ctx.fillStyle = '#1a2f70';
    ctx.beginPath();
    ctx.moveTo(0, 392);
    ctx.lineTo(62, 330);
    ctx.lineTo(118, 356);
    ctx.lineTo(186, 300);
    ctx.lineTo(250, 350);
    ctx.lineTo(330, 312);
    ctx.lineTo(398, 350);
    ctx.lineTo(464, 318);
    ctx.lineTo(512, 348);
    ctx.lineTo(512, 512);
    ctx.lineTo(0, 512);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#122252';
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 420);
    ctx.lineTo(84, 388);
    ctx.lineTo(160, 430);
    ctx.lineTo(240, 446);
    ctx.lineTo(512, 446);
    ctx.lineTo(512, 512);
    ctx.closePath();
    ctx.fill();
    // Башни академии
    paintTower(ctx, 58, 470, 34, 150, 62, '#0d1a44', '#ffe08a', rnd);
    paintTower(ctx, 104, 470, 26, 104, 46, '#0d1a44', '#ffe08a', rnd);
    paintTower(ctx, 148, 470, 20, 66, 34, '#0d1a44', '#a9d8ff', rnd);
    paintTower(ctx, 462, 470, 30, 130, 56, '#0d1a44', '#ffe08a', rnd);
    paintTower(ctx, 420, 470, 24, 82, 40, '#0d1a44', '#a9d8ff', rnd);
    // Ветряные ленты
    ctx.save();
    ctx.lineCap = 'round';
    for (let s = 0; s < 5; s += 1) {
      ctx.strokeStyle = s % 2 ? 'rgba(160,205,255,0.5)' : 'rgba(227,196,138,0.5)';
      ctx.lineWidth = 3.5 - (s % 3) * 0.6;
      ctx.shadowColor = '#7fb2ff';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      const y0 = 388 + s * 26;
      ctx.moveTo(20 + (s % 2) * 30, y0);
      ctx.bezierCurveTo(130, y0 - 46, 200, y0 + 34, 300, y0 - 8);
      ctx.bezierCurveTo(380, y0 - 40, 440, y0 + 22, 500 - (s % 2) * 20, y0 - 6);
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 26; i += 1) {
      ctx.fillStyle = 'rgba(210,230,255,0.85)';
      ctx.beginPath();
      ctx.arc(rnd() * W, 280 + rnd() * 210, 0.8 + rnd() * 2, 0, TAU);
      ctx.fill();
    }
    paintNoise(ctx, W, H, ['#4b7fe0', '#9fc6ff', '#e3c48a', '#12225f'], rnd, 26, 0.075);
    paintVignette(ctx, W, H, '#03061a', 0.64);
  } else {
    // МОРВЕЙН — изумрудный туман, лунная вода и тростник
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#031414');
    sky.addColorStop(0.35, '#0a322c');
    sky.addColorStop(0.62, '#1c6250');
    sky.addColorStop(0.8, '#0e3b33');
    sky.addColorStop(1, '#041814');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    paintStars(ctx, rnd, 70, 0, 0, W, 240, ['#d6fff0', '#ffffff', '#b9dccf'], 1.7);
    paintGlow(ctx, 256, 196, 160, '#b9e8d8', 0.62);
    paintSoft(ctx, 256, 196, 70, 70, '#e6f7ee', 0.94);
    paintSoft(ctx, 232, 178, 18, 14, '#bfd8ce', 0.35, 0.4);
    paintSoft(ctx, 278, 216, 22, 16, '#bfd8ce', 0.3, -0.3);
    paintSoft(ctx, 270, 170, 11, 9, '#bfd8ce', 0.28);
    // Туманные полосы
    for (let i = 0; i < 16; i += 1) {
      paintSoft(ctx, rnd() * W, 120 + rnd() * 210, 80 + rnd() * 120, 8 + rnd() * 12, rnd() > 0.45 ? '#8fd8c4' : '#082a26', 0.16, rnd() * 0.16 - 0.08);
    }
    // Скалы и водопад
    ctx.fillStyle = '#072420';
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 300);
    ctx.lineTo(44, 268);
    ctx.lineTo(98, 300);
    ctx.lineTo(134, 352);
    ctx.lineTo(168, 372);
    ctx.lineTo(178, 512);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(512, 512);
    ctx.lineTo(512, 288);
    ctx.lineTo(470, 262);
    ctx.lineTo(420, 304);
    ctx.lineTo(388, 360);
    ctx.lineTo(350, 378);
    ctx.lineTo(338, 512);
    ctx.closePath();
    ctx.fill();
    // Водопад
    const wf = ctx.createLinearGradient(0, 360, 0, 512);
    wf.addColorStop(0, 'rgba(190,240,230,0.75)');
    wf.addColorStop(1, 'rgba(120,210,190,0.25)');
    ctx.fillStyle = wf;
    ctx.beginPath();
    ctx.moveTo(388, 360);
    ctx.lineTo(414, 368);
    ctx.lineTo(422, 512);
    ctx.lineTo(392, 512);
    ctx.closePath();
    ctx.fill();
    paintGlow(ctx, 406, 498, 90, '#9fe8d4', 0.4);
    // Вода
    const water = ctx.createLinearGradient(0, 392, 0, H);
    water.addColorStop(0, '#15564a');
    water.addColorStop(0.5, '#0b3a34');
    water.addColorStop(1, '#031714');
    ctx.fillStyle = water;
    ctx.fillRect(0, 398, W, H - 398);
    // Лунная дорожка
    for (let i = 0; i < 16; i += 1) {
      const y = 404 + i * 7;
      const w = 74 - Math.abs(i - 5) * 3 + Math.sin(i * 1.7) * 14;
      paintSoft(ctx, 256 + Math.sin(i * 2.1) * 8, y, Math.max(18, w), 2.2, i % 2 ? '#d6f5ea' : '#9fe0cf', 0.5 - i * 0.022);
    }
    // Рябь
    for (let i = 0; i < 40; i += 1) {
      const x = rnd() * W;
      const y = 404 + rnd() * 108;
      paintSoft(ctx, x, y, 16 + rnd() * 44, 1.2 + rnd() * 1.4, rnd() > 0.5 ? '#8bd8c4' : '#041c18', 0.32);
    }
    // Тростник и кувшинки
    ctx.strokeStyle = '#04120f';
    ctx.lineCap = 'round';
    for (let s = 0; s < 16; s += 1) {
      const x = s < 8 ? 14 + s * 11 : W - 14 - (s - 8) * 11;
      const baseY = 512;
      const h = 90 + rnd() * 120;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + (s % 2 ? 14 : -14), baseY - h * 0.5, x + (rnd() * 16 - 8), baseY - h);
      ctx.stroke();
      if (rnd() > 0.45) {
        paintSoft(ctx, x + (s % 2 ? 8 : -8), baseY - h * 0.86, 4.5, 15, '#03100d', 0.95, (s % 2 ? 0.18 : -0.18));
      }
    }
    for (const [lx, ly, lr] of [[64, 452, 22], [118, 470, 16], [438, 458, 20], [392, 474, 15]]) {
      ctx.fillStyle = '#0c4037';
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr, lr * 0.4, 0, 0.25, TAU - 0.25);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
      if (lr > 18) paintGlow(ctx, lx, ly - 4, 20, '#d8fff2', 0.55);
    }
    for (let i = 0; i < 40; i += 1) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(190,240,225,0.8)' : 'rgba(130,225,200,0.7)';
      ctx.beginPath();
      ctx.arc(rnd() * W, 160 + rnd() * 300, 0.7 + rnd() * 1.8, 0, TAU);
      ctx.fill();
    }
    paintNoise(ctx, W, H, ['#2e9b74', '#b9dccf', '#0c3a33', '#6fd0b4'], rnd, 26, 0.075);
    paintVignette(ctx, W, H, '#02100d', 0.64);
  }
}

function makeCrestSceneTexture(slug, houseInfo, svg) {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const rnd = rndFactory(slug.length * 977 + slug.charCodeAt(0) * 31 + 13);
  const paintBg = () => {
    paintCrestScene(ctx, W, H, slug, houseInfo.colors, rnd);
    // Затемняем центр под гербом, чтобы эмаль читалась на любом фоне
    const sh = ctx.createRadialGradient(256, 250, 30, 256, 250, 260);
    sh.addColorStop(0, 'rgba(4, 6, 18, 0.38)');
    sh.addColorStop(0.6, 'rgba(4, 6, 18, 0.32)');
    sh.addColorStop(1, 'rgba(4, 6, 18, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, W, H);
  };
  paintBg();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    paintBg();
    // Герб поверх пейзажа: тень, затем эмаль
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 10;
    const scale = Math.min(338 / img.width, 338 / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2 - 4, w, h);
    ctx.restore();
    // Глянцевый блик по эмали
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const gloss = ctx.createLinearGradient(140, 90, 340, 300);
    gloss.addColorStop(0, 'rgba(255,255,255,0.15)');
    gloss.addColorStop(0.4, 'rgba(255,255,255,0.03)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.ellipse(232, 210, 120, 150, -0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
    texture.needsUpdate = true;
  };
  img.onerror = () => console.error('Crest scene failed', slug);
  const source = svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
  return texture;
}

function makeRibbonTexture(name, primary) {
  return srgbTex(512, 128, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    const dark = shadeHex(primary, -0.45);
    const mid = shadeHex(primary, -0.2);
    // Хвосты ленты
    for (const side of [0, 1]) {
      ctx.save();
      if (side === 1) {
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
      }
      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.moveTo(30, 46);
      ctx.lineTo(92, 46);
      ctx.lineTo(92, 102);
      ctx.lineTo(30, 102);
      ctx.lineTo(46, 74);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,200,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(38, 53);
      ctx.lineTo(82, 53);
      ctx.stroke();
      ctx.restore();
    }
    // Основная лента
    const band = ctx.createLinearGradient(0, 34, 0, 96);
    band.addColorStop(0, '#fdeac0');
    band.addColorStop(0.45, '#efcf92');
    band.addColorStop(1, '#c8974d');
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.moveTo(60, 34);
    ctx.lineTo(W - 60, 34);
    ctx.quadraticCurveTo(W - 52, 34, W - 52, 42);
    ctx.lineTo(W - 52, 88);
    ctx.quadraticCurveTo(W - 52, 96, W - 60, 96);
    ctx.lineTo(60, 96);
    ctx.quadraticCurveTo(52, 96, 52, 88);
    ctx.lineTo(52, 42);
    ctx.quadraticCurveTo(52, 34, 60, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a3415';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,220,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(66, 42);
    ctx.lineTo(W - 66, 42);
    ctx.stroke();
    // Гвоздики-самоцветы по краям
    for (const gx of [72, W - 72]) {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(gx, 65, 7, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fff2cf';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // Имя дома
    ctx.font = '700 40px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,248,226,0.7)';
    ctx.fillText(name, 257, 67);
    ctx.fillStyle = '#3b1c10';
    ctx.fillText(name, 256, 65);
  });
}

function makeSweepTexture() {
  const t = srgbTex(256, 256, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.62);
    const g = ctx.createLinearGradient(-150, 0, 150, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.4, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.6)');
    g.addColorStop(0.6, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-160, -160, 320, 320);
    ctx.restore();
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ============================================================================
//  ГЕОМЕТРИЧЕСКИЕ ПОМОЩНИКИ
// ============================================================================
function taperedTubeGeometry(curve, radiusFn, tubular = 36, radial = 12) {
  const frames = curve.computeFrenetFrames(tubular, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= tubular; i += 1) {
    const t = i / tubular;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = typeof radiusFn === 'function' ? radiusFn(t) : radiusFn;
    for (let j = 0; j <= radial; j += 1) {
      const a = (j / radial) * TAU;
      const sin = Math.sin(a);
      const cos = -Math.cos(a);
      positions.push(p.x + r * (cos * N.x + sin * B.x), p.y + r * (cos * N.y + sin * B.y), p.z + r * (cos * N.z + sin * B.z));
      uvs.push(j / radial, t);
    }
  }
  for (let i = 0; i < tubular; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, cast = true, receive = false) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}
function ellipsoid(parent, mat, r, pos, scale = null, rot = null, cast = true) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = cast;
  parent.add(m);
  return m;
}
function curveFrom(points) {
  return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
}
function tubeMesh(parent, points, radiusFn, mat, opts = {}) {
  const { tubular = 36, radial = 12, cast = true, closed = false } = opts;
  const curve = closed ? new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), true) : curveFrom(points);
  const geo = taperedTubeGeometry(curve, radiusFn, tubular, radial);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = cast;
  parent.add(mesh);
  return mesh;
}
function goldTorus(parent, radius, tube, mat, pos, rot = [Math.PI / 2, 0, 0], cast = false) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 56), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = cast;
  parent.add(m);
  return m;
}
function orientBetween(mesh, from, to) {
  const a = new THREE.Vector3(from[0], from[1], from[2]);
  const b = new THREE.Vector3(to[0], to[1], to[2]);
  const dir = b.clone().sub(a);
  const len = dir.length();
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.scale.set(1, len, 1);
  return mesh;
}

// ============================================================================
//  СИМУЛЯЦИЯ ТКАНИ (Verlet + ограничения длин + коллизии)
// ============================================================================
const _pinTmp = [0, 0, 0];
const _colTmp = [0, 0, 0];

class ClothPanel {
  constructor(opts) {
    const {
      cols, rows, restFn, anchorFn, collide = null, material, parent,
      gravity = -6.8, damping = 0.984, windScale = 1, turb = 1.1, iterations = 4,
      stiffness = 1, phase = 0,
    } = opts;
    this.cols = cols;
    this.rows = rows;
    this.count = cols * rows;
    this.restFn = restFn;
    this.anchorFn = anchorFn;
    this.collide = collide;
    this.gravity = gravity;
    this.damping = damping;
    this.windScale = windScale;
    this.turb = turb;
    this.iterations = iterations;
    this.phase = phase;

    const n = this.count;
    this.pos = new Float32Array(n * 3);
    this.prev = new Float32Array(n * 3);
    this.pin = new Uint8Array(n);
    this.us = new Float32Array(n);
    this.vs = new Float32Array(n);
    const positions = new Float32Array(n * 3);
    const uvs = new Float32Array(n * 2);
    const indices = [];

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const i = r * cols + c;
        const u = c / (cols - 1);
        const v = r / (rows - 1);
        this.us[i] = u;
        this.vs[i] = v;
        const p = restFn(u, v);
        this.pos[i * 3] = p[0];
        this.pos[i * 3 + 1] = p[1];
        this.pos[i * 3 + 2] = p[2];
        positions[i * 3] = p[0];
        positions[i * 3 + 1] = p[1];
        positions[i * 3 + 2] = p[2];
        uvs[i * 2] = u;
        uvs[i * 2 + 1] = 1 - v;
        if (r === 0) this.pin[i] = 1;
      }
    }
    for (let r = 0; r < rows - 1; r += 1) {
      for (let c = 0; c < cols - 1; c += 1) {
        const a = r * cols + c;
        const b = a + cols;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }

    // Ограничения: структурные, диагональные (сдвиг), изгиб
    const link = (a, b, factor = 1) => {
      const dx = this.pos[b * 3] - this.pos[a * 3];
      const dy = this.pos[b * 3 + 1] - this.pos[a * 3 + 1];
      const dz = this.pos[b * 3 + 2] - this.pos[a * 3 + 2];
      return [a, b, Math.sqrt(dx * dx + dy * dy + dz * dz) * factor];
    };
    const cons = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const i = r * cols + c;
        if (c + 1 < cols) cons.push(link(i, i + 1));
        if (r + 1 < rows) cons.push(link(i, i + cols));
        if (c + 1 < cols && r + 1 < rows) {
          cons.push(link(i, i + cols + 1, stiffness));
          cons.push(link(i + 1, i + cols, stiffness));
        }
        if (c + 2 < cols) cons.push(link(i, i + 2));
        if (r + 2 < rows) cons.push(link(i, i + 2 * cols));
      }
    }
    this.constraints = new Float32Array(cons.length * 3);
    cons.forEach((entry, idx) => {
      this.constraints[idx * 3] = entry[0];
      this.constraints[idx * 3 + 1] = entry[1];
      this.constraints[idx * 3 + 2] = entry[2];
    });

    // Начальная релаксация, чтобы ткань стартовала в равновесии
    for (let k = 0; k < 24; k += 1) this.solveConstraints();

    for (let i = 0; i < n; i += 1) {
      positions[i * 3] = this.pos[i * 3];
      positions[i * 3 + 1] = this.pos[i * 3 + 1];
      positions[i * 3 + 2] = this.pos[i * 3 + 2];
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.geometry.setIndex(indices);
    this.geometry.computeVertexNormals();
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    parent.add(this.mesh);

    // Пин-точки сразу ставим по якорям
    for (let i = 0; i < n; i += 1) {
      if (!this.pin[i]) continue;
      this.anchorFn(this.us[i], 0, _pinTmp);
      this.pos[i * 3] = _pinTmp[0];
      this.pos[i * 3 + 1] = _pinTmp[1];
      this.pos[i * 3 + 2] = _pinTmp[2];
    }
  }

  solveConstraints() {
    const pos = this.pos;
    const pin = this.pin;
    const C = this.constraints;
    for (let n = 0; n < C.length; n += 3) {
      const a = C[n];
      const b = C[n + 1];
      const rest = C[n + 2];
      const a3 = a * 3;
      const b3 = b * 3;
      const dx = pos[b3] - pos[a3];
      const dy = pos[b3 + 1] - pos[a3 + 1];
      const dz = pos[b3 + 2] - pos[a3 + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      const pa = pin[a];
      const pb = pin[b];
      if (pa && pb) continue;
      const diff = (d - rest) / d;
      if (!pa && !pb) {
        const m = diff * 0.5;
        pos[a3] += dx * m;
        pos[a3 + 1] += dy * m;
        pos[a3 + 2] += dz * m;
        pos[b3] -= dx * m;
        pos[b3 + 1] -= dy * m;
        pos[b3 + 2] -= dz * m;
      } else if (!pa) {
        pos[a3] += dx * diff;
        pos[a3 + 1] += dy * diff;
        pos[a3 + 2] += dz * diff;
      } else {
        pos[b3] -= dx * diff;
        pos[b3 + 1] -= dy * diff;
        pos[b3 + 2] -= dz * diff;
      }
    }
  }

  step(dt, time, wind) {
    const sub = 2;
    const h = dt / sub;
    const h2 = h * h;
    const pos = this.pos;
    const prev = this.prev;
    const n = this.count;
    for (let s = 0; s < sub; s += 1) {
      const tt = time + s * h;
      for (let i = 0; i < n; i += 1) {
        const i3 = i * 3;
        if (this.pin[i]) {
          this.anchorFn(this.us[i], tt, _pinTmp);
          pos[i3] = _pinTmp[0];
          pos[i3 + 1] = _pinTmp[1];
          pos[i3 + 2] = _pinTmp[2];
          prev[i3] = _pinTmp[0];
          prev[i3 + 1] = _pinTmp[1];
          prev[i3 + 2] = _pinTmp[2];
          continue;
        }
        const u = this.us[i];
        const v = this.vs[i];
        const gust = 1 + 0.3 * Math.sin(tt * 1.25 + this.phase) + 0.22 * Math.sin(tt * 2.6 + u * 5.2 + this.phase * 1.7);
        const ax = wind[0] * this.windScale * gust + Math.sin(tt * 2.2 + v * 5.0 + u * 6.0 + this.phase) * this.turb;
        const ay = this.gravity + wind[1] * this.windScale * gust + Math.sin(tt * 1.7 + u * 8.0 + v * 4.0 + this.phase) * this.turb * 0.8;
        const az = wind[2] * this.windScale * gust + Math.cos(tt * 1.9 + u * 5.0 + v * 6.0 + this.phase) * this.turb;
        const x = pos[i3];
        const y = pos[i3 + 1];
        const z = pos[i3 + 2];
        const vx = (x - prev[i3]) * this.damping;
        const vy = (y - prev[i3 + 1]) * this.damping;
        const vz = (z - prev[i3 + 2]) * this.damping;
        prev[i3] = x;
        prev[i3 + 1] = y;
        prev[i3 + 2] = z;
        pos[i3] = x + vx + ax * h2;
        pos[i3 + 1] = y + vy + ay * h2;
        pos[i3 + 2] = z + vz + az * h2;
      }
      for (let k = 0; k < this.iterations; k += 1) {
        this.solveConstraints();
        if (this.collide) {
          for (let i = 0; i < n; i += 1) {
            if (this.pin[i]) continue;
            const i3 = i * 3;
            this.collide(pos[i3], pos[i3 + 1], pos[i3 + 2], _colTmp);
            pos[i3] = _colTmp[0];
            pos[i3 + 1] = _colTmp[1];
            pos[i3 + 2] = _colTmp[2];
          }
        }
      }
    }
    // Перенос в геометрию
    const attr = this.geometry.getAttribute('position');
    const arr = attr.array;
    for (let i = 0; i < n * 3; i += 1) arr[i] = pos[i];
    attr.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}

// ============================================================================
//  СЦЕНА
// ============================================================================
function buildDeluxe(container) {
  const house = DATA.house;
  const character = DATA.character;
  const primaryHex = house.colors.primary;
  const softHex = house.colors.soft;
  const deepHex = house.colors.deep;
  const primary = new THREE.Color(primaryHex);
  const soft = new THREE.Color(softHex);
  const deep = new THREE.Color(deepHex);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#030712');
  scene.fog = new THREE.FogExp2('#050b1e', 0.02);

  const camera = new THREE.PerspectiveCamera(31, RENDER_W / RENDER_H, 0.1, 80);
  const VIEWS = {
    wide: { pos: [0.0, 1.86, 10.55], look: [0, 1.86, 0] },
    bust: { pos: [0.42, 3.14, 5.15], look: [0, 3.06, 0.05] },
    wand: { pos: [-1.55, 3.72, 4.15], look: [-0.92, 3.5, 0.3] },
    cloth: { pos: [1.5, 2.05, 9.1], look: [0.03, 1.96, 0] },
    'crest-vspolokh': { pos: [-2.32, 3.1, 2.75], look: [-2.32, 2.98, -0.55] },
    'crest-korney': { pos: [-2.8, 1.86, 2.75], look: [-2.8, 1.74, -0.78] },
    'crest-zerkala': { pos: [2.32, 3.1, 2.75], look: [2.32, 2.98, -0.55] },
    'crest-tumana': { pos: [2.8, 1.86, 2.75], look: [2.8, 1.74, -0.78] },
  };
  camera.position.set(...VIEWS.wide.pos);
  camera.lookAt(new THREE.Vector3(...VIEWS.wide.look));

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(RENDER_W, RENDER_H, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.97;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const glowCache = new Map();
  const getGlow = (color) => {
    if (!glowCache.has(color)) glowCache.set(color, makeGlowTex(color));
    return glowCache.get(color);
  };
  const addGlow = (color, x, y, z, scale, opacity, parent = scene) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: getGlow(color), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(scale, scale, 1);
    parent.add(sprite);
    return sprite;
  };

  // ---------- Свет ----------
  scene.add(new THREE.HemisphereLight('#7f9dff', '#2a1224', 0.36));

  const key = new THREE.DirectionalLight('#ffe6cc', 1.82);
  key.position.set(3.6, 6.4, 6.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 24;
  key.shadow.camera.left = -4.2;
  key.shadow.camera.right = 4.2;
  key.shadow.camera.top = 6.6;
  key.shadow.camera.bottom = -2;
  key.shadow.bias = -0.0012;
  key.shadow.normalBias = 0.015;
  scene.add(key);

  const rimCool = new THREE.DirectionalLight('#5fb8ff', 3.5);
  rimCool.position.set(-4.8, 4.3, -4.2);
  scene.add(rimCool);

  const rimWarm = new THREE.DirectionalLight('#d06bff', 1.35);
  rimWarm.position.set(4.7, 3.6, -3.6);
  scene.add(rimWarm);

  const fillFront = new THREE.PointLight('#ffd2b8', 5.2, 16, 2);
  fillFront.position.set(0.8, 2.7, 4.8);
  scene.add(fillFront);

  // ---------- Витраж и дальний план ----------
  const windowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 7.5),
    new THREE.MeshBasicMaterial({ map: makeWindowTexture(), transparent: true, toneMapped: false, fog: false, depthWrite: false, opacity: 0.78 }),
  );
  windowMesh.position.set(0, 3.95, -6.4);
  scene.add(windowMesh);
  addGlow('#3a66ff', 0, 4.1, -6.2, 10.5, 0.18);
  addGlow('#ffc36b', 0, 4.9, -6.0, 6.0, 0.1);

  // Колонны
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#101a3e', metalness: 0.35, roughness: 0.52 });
  const darkGoldMat = new THREE.MeshStandardMaterial({ color: '#8a6a3a', metalness: 0.9, roughness: 0.42 });
  for (const side of [-1, 1]) {
    const pillar = addMesh(scene, new THREE.CylinderGeometry(0.28, 0.34, 9.5, 24), stoneMat, side * 3.85, 3.4, -3.6, false, false);
    pillar.castShadow = false;
    goldTorus(scene, 0.36, 0.05, darkGoldMat, [side * 3.85, 1.4, -3.6]);
    goldTorus(scene, 0.36, 0.05, darkGoldMat, [side * 3.85, 5.4, -3.6]);
    const glowStrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 5.6, 8),
      new THREE.MeshBasicMaterial({ color: side < 0 ? '#5fb8ff' : '#d77cff', transparent: true, opacity: 0.75, toneMapped: false }),
    );
    glowStrip.position.set(side * 3.85 - side * 0.3, 3.3, -3.3);
    scene.add(glowStrip);
  }

  // Плавающие свечи
  const candleWaxMat = new THREE.MeshStandardMaterial({ color: '#f2e3c2', roughness: 0.6, emissive: '#4a3a22', emissiveIntensity: 0.25 });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false });
  const candleDefs = [
    [-3.15, 4.35, -1.5, 1.0], [-2.45, 4.62, -2.2, 0.85], [-1.55, 4.35, -2.7, 0.75],
    [3.05, 4.32, -1.55, 0.95], [2.3, 4.6, -2.25, 0.85], [1.4, 4.25, -2.75, 0.75],
    [-3.3, 3.05, -2.8, 0.8], [3.25, 2.95, -2.75, 0.8], [-2.55, 3.95, -3.1, 0.7], [2.6, 3.9, -3.1, 0.7],
  ];
  const candles = candleDefs.map(([x, y, z, s], i) => {
    const g = new THREE.Group();
    addMesh(g, new THREE.CylinderGeometry(0.036, 0.042, 0.25, 12), candleWaxMat, 0, 0, 0, false, false);
    addMesh(g, new THREE.ConeGeometry(0.026, 0.11, 10), flameMat, 0, 0.19, 0, false, false);
    addGlow('#ffbf66', 0, 0.2, 0, 0.5, 0.75, g);
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    g.userData = { baseY: y, phase: i * 1.7, x, z };
    scene.add(g);
    return g;
  });

  // ---------- Звёзды и угольки ----------
  const starCount = 300;
  const starPositions = new Float32Array(starCount * 3);
  const srnd = rndFactory(301);
  for (let i = 0; i < starCount; i += 1) {
    starPositions[i * 3] = (srnd() - 0.5) * 15;
    starPositions[i * 3 + 1] = srnd() * 7.2 - 0.4;
    starPositions[i * 3 + 2] = -1.4 - srnd() * 4.8;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ size: 0.055, map: makeSparkTex('#cfe2ff'), color: '#cfe2ff', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    ),
  );

  // ---------- Пол, пьедестал, магический круг ----------
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(11, 72),
    new THREE.MeshStandardMaterial({ color: '#070c22', roughness: 0.28, metalness: 0.72 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.152;
  floor.receiveShadow = true;
  scene.add(floor);

  // Блик на полу под героем
  addGlow('#2fb7ff', 0, -0.13, 0.3, 8.5, 0.2);

  const magicGroup = new THREE.Group();
  magicGroup.position.y = -0.147;
  const magicMat = new THREE.MeshBasicMaterial({
    map: makeMagicTexture('#69e0ff'), transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
  });
  const magic = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 6.0), magicMat);
  magic.rotation.x = -Math.PI / 2;
  magicGroup.add(magic);
  scene.add(magicGroup);

  // Нижняя ступень пьедестала
  const lowerDais = addMesh(
    scene,
    new THREE.CylinderGeometry(1.36, 1.42, 0.13, 72),
    new THREE.MeshPhysicalMaterial({ color: '#0b1436', roughness: 0.26, metalness: 0.6, clearcoat: 0.8, clearcoatRoughness: 0.25 }),
    0, -0.08, 0, false, true,
  );
  lowerDais.receiveShadow = true;
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e2ac56', metalness: 1, roughness: 0.27, emissive: '#5a3208', emissiveIntensity: 0.3 });
  const brightGoldMat = new THREE.MeshStandardMaterial({ color: '#ffd78e', metalness: 1, roughness: 0.22, emissive: '#7a4708', emissiveIntensity: 0.42 });
  goldTorus(scene, 1.36, 0.028, brightGoldMat, [0, -0.015, 0]);

  // Верхняя ступень
  const dais = addMesh(
    scene,
    new THREE.CylinderGeometry(1.02, 1.06, 0.2, 72),
    new THREE.MeshPhysicalMaterial({ color: '#111b48', roughness: 0.22, metalness: 0.58, clearcoat: 0.95, clearcoatRoughness: 0.18 }),
    0, -0.01, 0, true, true,
  );
  dais.receiveShadow = true;
  goldTorus(scene, 1.02, 0.032, brightGoldMat, [0, 0.09, 0]);

  // Руническое кольцо на пьедестале
  const daisRuneMat = new THREE.MeshBasicMaterial({
    map: makeDaisRuneTexture('#ffe08a'), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
  });
  const daisRune = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), daisRuneMat);
  daisRune.rotation.x = -Math.PI / 2;
  daisRune.position.y = 0.093;
  scene.add(daisRune);

  // ---------- Материалы персонажа ----------
  const weaveBump = makeWeaveBump();
  const leatherBump = makeLeatherBump();
  const woodBump = makeWoodBump();

  const fabricTileCoat = makeFabricTile(primaryHex, { pattern: 'twill' });
  fabricTileCoat.repeat.set(3, 2);
  const fabricTileVest = makeFabricTile('#1a2138', { accent: softHex, pattern: 'damask' });
  fabricTileVest.repeat.set(2, 2.4);

  const coatBodyMat = new THREE.MeshPhysicalMaterial({
    map: fabricTileCoat, color: '#ffffff', roughness: 0.58, metalness: 0.02, clearcoat: 0.2, clearcoatRoughness: 0.5,
    sheen: 0.55, sheenRoughness: 0.45, sheenColor: soft, bumpMap: weaveBump, bumpScale: 0.02, side: THREE.DoubleSide,
  });
  const vestMat = new THREE.MeshPhysicalMaterial({
    map: fabricTileVest, color: '#ffffff', roughness: 0.5, metalness: 0.05, clearcoat: 0.3, clearcoatRoughness: 0.42,
    sheen: 0.6, sheenRoughness: 0.5, sheenColor: soft, bumpMap: weaveBump, bumpScale: 0.018, side: THREE.DoubleSide,
  });
  const clothPanelBase = new THREE.MeshPhysicalMaterial({
    map: makePanelTexture({ base: primaryHex, trim: softHex, mode: 'panel', sides: true, bottom: true }),
    color: '#ffffff', roughness: 0.62, metalness: 0, sheen: 0.65, sheenRoughness: 0.42, sheenColor: soft,
    bumpMap: weaveBump, bumpScale: 0.026, side: THREE.DoubleSide, emissive: new THREE.Color(primaryHex), emissiveIntensity: 0.03,
  });
  const mantleMat = new THREE.MeshPhysicalMaterial({
    map: makePanelTexture({ base: shadeHex(primaryHex, -0.1), trim: softHex, mode: 'panel', sides: true, bottom: true }),
    color: '#ffffff', roughness: 0.64, metalness: 0, sheen: 0.7, sheenRoughness: 0.4, sheenColor: soft,
    bumpMap: weaveBump, bumpScale: 0.028, side: THREE.DoubleSide, emissive: new THREE.Color(primaryHex), emissiveIntensity: 0.03,
  });
  const scarfWrapMat = new THREE.MeshPhysicalMaterial({
    map: makePanelTexture({ base: primaryHex, trim: softHex, mode: 'stripe' }),
    color: '#ffffff', roughness: 0.68, metalness: 0, sheen: 0.65, sheenRoughness: 0.5, sheenColor: soft,
    bumpMap: weaveBump, bumpScale: 0.03, side: THREE.DoubleSide,
  });
  const scarfKnotMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(primaryHex).multiplyScalar(0.92), roughness: 0.66, sheen: 0.6, sheenRoughness: 0.5, sheenColor: soft,
    bumpMap: weaveBump, bumpScale: 0.028,
  });
  const scarfMat = new THREE.MeshPhysicalMaterial({
    map: makePanelTexture({ base: shadeHex(primaryHex, 0.02), trim: softHex, mode: 'stripe' }),
    color: '#ffffff', roughness: 0.68, metalness: 0, sheen: 0.9, sheenRoughness: 0.5, sheenColor: soft,
    bumpMap: weaveBump, bumpScale: 0.03, side: THREE.DoubleSide,
  });

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(character.skin).lerp(new THREE.Color('#ffffff'), 0.06), roughness: 0.5, clearcoat: 0.1, clearcoatRoughness: 0.55, sheen: 0.25, sheenColor: new THREE.Color('#ffd2b8'),
  });
  const skinShadeMat = skinMat.clone();
  skinShadeMat.color = new THREE.Color(character.skin).multiplyScalar(0.83);
  const lipMat = new THREE.MeshPhysicalMaterial({ color: '#b5635d', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.35 });
  const lipLineMat = new THREE.MeshStandardMaterial({ color: '#55231f', roughness: 0.65 });
  const lashMat = new THREE.MeshStandardMaterial({ color: '#1c100d', roughness: 0.6 });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(character.hair).multiplyScalar(1.05), roughness: 0.52, clearcoat: 0.28, clearcoatRoughness: 0.4,
    sheen: 0.4, sheenColor: new THREE.Color('#b07a52'), bumpMap: weaveBump, bumpScale: 0.02,
  });
  const hairLightMat = hairMat.clone();
  hairLightMat.color = new THREE.Color(character.hair).multiplyScalar(1.22);

  const leatherDarkMat = new THREE.MeshPhysicalMaterial({ color: '#281712', roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.4, bumpMap: leatherBump, bumpScale: 0.03 });
  const leatherLightMat = new THREE.MeshPhysicalMaterial({ color: '#4b2b1d', roughness: 0.42, clearcoat: 0.62, clearcoatRoughness: 0.42, bumpMap: leatherBump, bumpScale: 0.028 });
  const trouserMat = new THREE.MeshPhysicalMaterial({ color: '#171d33', roughness: 0.7, sheen: 0.4, sheenColor: new THREE.Color('#4b5f9a'), bumpMap: weaveBump, bumpScale: 0.014 });
  const creamMat = new THREE.MeshPhysicalMaterial({ color: '#f0e2c8', roughness: 0.62, clearcoat: 0.12, bumpMap: weaveBump, bumpScale: 0.016 });
  const eyeWhiteMat = new THREE.MeshPhysicalMaterial({ color: '#f8f1e6', roughness: 0.18, clearcoat: 0.85, clearcoatRoughness: 0.1 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0b0910' });
  const highlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(character.hair).multiplyScalar(1.02), roughness: 0.62 });
  const irisMat = new THREE.MeshPhysicalMaterial({
    map: makeIrisTexture(character.eyes), roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08,
    emissive: new THREE.Color(character.eyes), emissiveIntensity: 0.12,
  });
  const darkNostrilMat = new THREE.MeshStandardMaterial({ color: '#5e352c', roughness: 0.7 });

  // ======================================================================
  //  ПЕРСОНАЖ
  // ======================================================================
  const hero = new THREE.Group();
  hero.position.y = 0.075;
  scene.add(hero);

  // --- Сапоги и брюки ---
  for (const side of [-1, 1]) {
    const x = side * 0.19;
    addMesh(hero, new THREE.CylinderGeometry(0.128, 0.116, 0.74, 24), trouserMat, x, 1.32, 0.0, true);
    addMesh(hero, new THREE.SphereGeometry(0.135, 22, 16), trouserMat, x, 1.6, 0.0, false);
    // Голенище сапога
    addMesh(hero, new THREE.CylinderGeometry(0.146, 0.164, 0.82, 28), leatherDarkMat, x, 0.52, 0.02, true);
    // Отворот
    addMesh(hero, new THREE.CylinderGeometry(0.185, 0.174, 0.14, 30), leatherLightMat, x, 0.93, 0.02, true);
    goldTorus(hero, 0.185, 0.015, goldMat, [x, 1.0, 0.02]);
    // Стопа и носок
    const foot = addMesh(hero, new THREE.SphereGeometry(0.15, 28, 20), leatherDarkMat, x, 0.118, 0.14, true);
    foot.scale.set(1.12, 0.68, 1.96);
    const toe = addMesh(hero, new THREE.SphereGeometry(0.118, 24, 18), leatherLightMat, x, 0.102, 0.355, true);
    toe.scale.set(1.1, 0.62, 1.12);
    const sole = addMesh(hero, new THREE.BoxGeometry(0.255, 0.035, 0.5), leatherDarkMat, x, 0.022, 0.145, false);
    sole.receiveShadow = false;
    // Ремешки с пряжками
    for (const [yy, rr] of [[0.67, 0.158], [0.82, 0.161]]) {
      goldTorus(hero, rr, 0.018, leatherLightMat, [x, yy, 0.02], [Math.PI / 2, 0, 0], true);
      const buckle = addMesh(hero, new THREE.BoxGeometry(0.07, 0.06, 0.032), brightGoldMat, x + side * 0.138, yy, 0.108, false);
      buckle.rotation.y = side * 0.6;
    }
    // Малый ремешок на подъёме
    const instep = addMesh(hero, new THREE.BoxGeometry(0.205, 0.03, 0.045), leatherLightMat, x, 0.178, 0.205, false);
    instep.rotation.x = -0.35;
  }

  // --- Внутренняя туника (видна в разрезе пол) ---
  const tunicPts = [[0.43, 1.68], [0.47, 1.55], [0.505, 1.4], [0.52, 1.36]].map(([r, y]) => new THREE.Vector2(r, y));
  const tunic = addMesh(hero, new THREE.LatheGeometry(tunicPts, 48), vestMat, 0, 0, 0, true, true);
  tunic.receiveShadow = true;
  goldTorus(hero, 0.522, 0.016, goldMat, [0, 1.365, 0]);

  // --- Верх камзола (торс) ---
  const torsoPts = [
    [0.42, 1.63], [0.428, 1.84], [0.458, 2.1], [0.498, 2.36], [0.54, 2.62], [0.558, 2.72], [0.528, 2.85], [0.388, 2.95], [0.205, 3.0],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const torso = addMesh(hero, new THREE.LatheGeometry(torsoPts, 64), coatBodyMat, 0, 0, 0, true, true);
  torso.receiveShadow = true;

  // Жилет спереди
  const vestPts = torsoPts.map((p) => new THREE.Vector2(p.x + 0.014, p.y));
  const vest = addMesh(hero, new THREE.LatheGeometry(vestPts, 30, -Math.PI * 0.19, Math.PI * 0.38), vestMat, 0, 0, 0, true, true);
  vest.receiveShadow = true;

  // Золотая окантовка жилета
  for (const side of [-1, 1]) {
    tubeMesh(
      hero,
      [
        [side * 0.2, 2.9, 0.418], [side * 0.255, 2.72, 0.492], [side * 0.245, 2.44, 0.478],
        [side * 0.225, 2.16, 0.44], [side * 0.213, 1.88, 0.405], [side * 0.205, 1.7, 0.392],
      ],
      () => 0.018, brightGoldMat, { tubular: 40, radial: 9, cast: false },
    );
  }
  // Пуговицы
  for (const [yy, zz] of [[2.6, 0.565], [2.38, 0.532], [2.16, 0.498], [1.95, 0.468], [1.76, 0.442]]) {
    ellipsoid(hero, brightGoldMat, 0.029, [0.012, yy, zz], [1, 1, 0.62]);
    goldTorus(hero, 0.038, 0.007, goldMat, [0.012, yy, zz - 0.008], [0, 0, 0], false);
  }

  // Аскот и брошь
  ellipsoid(hero, creamMat, 0.128, [0, 2.875, 0.34], [1.15, 0.82, 0.62]);
  ellipsoid(hero, creamMat, 0.062, [0, 2.86, 0.425], [1.0, 0.8, 0.62]);
  const broochGem = ellipsoid(hero, new THREE.MeshPhysicalMaterial({ color: softHex, emissive: soft, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.15, clearcoat: 1 }), 0.038, [0, 2.865, 0.47], [1, 1.2, 0.6]);
  broochGem.castShadow = false;

  // Воротник-стойка
  const collar = addMesh(hero, new THREE.CylinderGeometry(0.33, 0.355, 0.2, 44, 1, true, Math.PI * 0.3, Math.PI * 1.4), coatBodyMat, 0, 3.0, 0, false);
  collar.material = coatBodyMat;
  const collarTrim = goldTorus(hero, 0.334, 0.015, brightGoldMat, [0, 3.095, 0], [Math.PI / 2, 0, 0], false);
  collarTrim.rotation.z = -Math.PI * 0.3;
  // Внутренняя тёмная подкладка воротника
  const collarInner = addMesh(hero, new THREE.CylinderGeometry(0.322, 0.342, 0.19, 40, 1, true, Math.PI * 0.32, Math.PI * 1.36), vestMat, 0, 3.0, 0, false);
  collarInner.material.side = THREE.BackSide;

  // --- Пояс, пряжка, сумка, склянки ---
  addMesh(hero, new THREE.CylinderGeometry(0.446, 0.446, 0.15, 64, 1, true), leatherDarkMat, 0, 1.7, 0, true);
  goldTorus(hero, 0.447, 0.015, brightGoldMat, [0, 1.772, 0]);
  goldTorus(hero, 0.447, 0.015, brightGoldMat, [0, 1.628, 0]);
  // Пряжка
  addMesh(hero, new THREE.BoxGeometry(0.175, 0.16, 0.05), brightGoldMat, 0, 1.7, 0.452, false);
  addMesh(hero, new THREE.BoxGeometry(0.12, 0.105, 0.065), leatherDarkMat, 0, 1.7, 0.455, false);
  const buckleGem = ellipsoid(hero, new THREE.MeshPhysicalMaterial({ color: softHex, emissive: soft, emissiveIntensity: 0.75, metalness: 0.55, roughness: 0.16, clearcoat: 1 }), 0.045, [0, 1.7, 0.494], [1, 1, 0.55]);
  buckleGem.castShadow = false;
  // Сумка на поясе (справа)
  const pouch = new THREE.Group();
  pouch.position.set(0.35, 1.52, 0.21);
  pouch.rotation.set(0, 0.62, -0.08);
  hero.add(pouch);
  addMesh(pouch, new THREE.BoxGeometry(0.165, 0.19, 0.095), leatherDarkMat, 0, -0.05, 0, true);
  const flap = addMesh(pouch, new THREE.BoxGeometry(0.175, 0.085, 0.105), leatherLightMat, 0, 0.025, 0.0, true);
  ellipsoid(pouch, brightGoldMat, 0.023, [0, 0.0, 0.058], [1, 1, 0.7]);
  const strapLoop = addMesh(pouch, new THREE.BoxGeometry(0.03, 0.2, 0.02), leatherLightMat, 0, 0.09, 0.052, false);
  strapLoop.castShadow = false;
  // Склянки с зельями (слева)
  const makeVial = (pos, liquidColor, tilt) => {
    const g = new THREE.Group();
    g.position.set(...pos);
    g.rotation.set(0.08, -0.6, tilt);
    hero.add(g);
    const glassMat = new THREE.MeshPhysicalMaterial({ color: '#cfeaff', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.42, clearcoat: 1, clearcoatRoughness: 0.05 });
    addMesh(g, new THREE.CylinderGeometry(0.036, 0.04, 0.135, 16), glassMat, 0, 0, 0, false);
    ellipsoid(g, new THREE.MeshStandardMaterial({ color: liquidColor, emissive: new THREE.Color(liquidColor), emissiveIntensity: 1.5, roughness: 0.25 }), 0.03, [0, -0.025, 0], [1, 1.3, 1], null, false);
    addMesh(g, new THREE.CylinderGeometry(0.024, 0.026, 0.05, 14), glassMat, 0, 0.09, 0, false);
    addMesh(g, new THREE.CylinderGeometry(0.027, 0.025, 0.03, 14), leatherLightMat, 0, 0.122, 0, false);
    goldTorus(g, 0.032, 0.008, brightGoldMat, [0, 0.06, 0]);
    return g;
  };
  makeVial([-0.37, 1.52, 0.22], '#ff7a3d', 0.12);
  makeVial([-0.3, 1.5, 0.3], '#54d7ff', -0.08);

  // --- Рукава и руки (группы с точкой вращения в плече) ---
  // Левая для зрителя рука (с палочкой)
  const wandArm = new THREE.Group();
  wandArm.position.set(-0.5, 2.78, 0.0);
  hero.add(wandArm);
  const wandSleeveCurve = curveFrom([[0, 0, 0], [-0.16, -0.24, 0.04], [-0.3, -0.42, 0.12], [-0.4, -0.25, 0.3], [-0.455, 0.0, 0.43]]);
  const sleeveRadius = (t) => 0.145 - 0.031 * t + 0.026 * Math.pow(Math.max(0, t - 0.74) / 0.26, 2) + 0.005 * Math.sin(t * 20);
  const wandSleeve = addMesh(wandArm, taperedTubeGeometry(wandSleeveCurve, sleeveRadius, 44, 16), coatBodyMat, 0, 0, 0, true);
  wandSleeve.receiveShadow = true;
  ellipsoid(wandArm, coatBodyMat, 0.143, [0, 0, 0], [1.02, 0.88, 1.0]);
  // Манжета и наруч
  const wandCuff = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 12, 40), brightGoldMat);
  wandCuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.055, 0.25, 0.13).normalize());
  wandCuff.position.set(-0.443, 0.02, 0.42);
  wandArm.add(wandCuff);
  const wandBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.102, 1, 26), leatherLightMat);
  wandBracer.castShadow = true;
  orientBetween(wandBracer, [-0.36, -0.17, 0.235], [-0.458, 0.015, 0.435]);
  wandArm.add(wandBracer);
  for (const tt of [0.16, 0.5, 0.84]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.113, 0.012, 8, 28), goldMat);
    ring.rotation.x = Math.PI / 2;
    const from = new THREE.Vector3(-0.36, -0.17, 0.235);
    const to = new THREE.Vector3(-0.458, 0.015, 0.435);
    ring.position.copy(from).lerp(to, tt);
    const holder = new THREE.Group();
    holder.position.copy(ring.position);
    holder.quaternion.copy(wandBracer.quaternion);
    holder.add(ring);
    ring.position.set(0, (tt - 0.5) * from.distanceTo(to), 0);
    wandArm.add(holder);
  }

  // Правая для зрителя рука (на поясе)
  const hipArm = new THREE.Group();
  hipArm.position.set(0.5, 2.78, 0.0);
  hero.add(hipArm);
  const hipSleeveCurve = curveFrom([[0, 0, 0], [0.18, -0.16, 0.02], [0.32, -0.42, 0.07], [0.25, -0.66, 0.22], [0.075, -0.83, 0.35], [-0.01, -0.9, 0.41]]);
  const hipSleeve = addMesh(hipArm, taperedTubeGeometry(hipSleeveCurve, sleeveRadius, 48, 16), coatBodyMat, 0, 0, 0, true);
  hipSleeve.receiveShadow = true;
  ellipsoid(hipArm, coatBodyMat, 0.143, [0, 0, 0], [1.02, 0.88, 1.0]);
  const hipCuff = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.022, 12, 40), brightGoldMat);
  hipCuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.17, 0.14, -0.12).normalize());
  hipCuff.position.set(0.06, -0.845, 0.36);
  hipArm.add(hipCuff);
  const hipBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.102, 1, 26), leatherLightMat);
  hipBracer.castShadow = true;
  orientBetween(hipBracer, [0.27, -0.63, 0.2], [0.045, -0.865, 0.375]);
  hipArm.add(hipBracer);
  for (const tt of [0.16, 0.5, 0.84]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.113, 0.012, 8, 28), goldMat);
    ring.rotation.x = Math.PI / 2;
    const from = new THREE.Vector3(0.27, -0.63, 0.2);
    const to = new THREE.Vector3(0.045, -0.865, 0.375);
    const holder = new THREE.Group();
    holder.position.copy(from).lerp(to, tt);
    holder.quaternion.copy(hipBracer.quaternion);
    ring.position.set(0, (tt - 0.5) * from.distanceTo(to), 0);
    holder.add(ring);
    hipArm.add(holder);
  }
  // Кисть на поясе (герой-локальные координаты: 0.5-0.04, 2.78-0.92, 0.42)
  const hipHand = new THREE.Group();
  hipHand.position.set(0.455, 1.86, 0.43);
  hipHand.rotation.set(0.22, 0.72, -0.42);
  hero.add(hipHand);
  ellipsoid(hipHand, skinMat, 0.076, [0, 0, 0], [1.0, 1.12, 0.62]);
  const fingerRot = [[-0.06, 0.4, -0.1], [-0.021, 0.48, -0.03], [0.02, 0.54, 0.03], [0.062, 0.6, 0.1]];
  for (const [fx, bend, tilt] of fingerRot) {
    const prox = addMesh(hipHand, new THREE.CapsuleGeometry(0.02, 0.064, 4, 8), skinMat, fx, -0.088, 0.012, true);
    prox.rotation.set(bend, 0, tilt);
    const dist = addMesh(hipHand, new THREE.CapsuleGeometry(0.018, 0.056, 4, 8), skinMat, fx + 0.004, -0.152, 0.042, true);
    dist.rotation.set(bend + 0.6, 0, tilt);
  }
  const hipThumb = addMesh(hipHand, new THREE.CapsuleGeometry(0.022, 0.064, 4, 8), skinMat, 0.07, -0.024, 0.046, true);
  hipThumb.rotation.set(0.35, 0, 0.8);

  // --- Палочка (в руке, движется вместе с wandArm) ---
  const wandGroup = new THREE.Group();
  wandGroup.position.set(-0.49, 0.11, 0.48);
  const wandDir = new THREE.Vector3(-0.34, 0.9, 0.24).normalize();
  wandGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wandDir);
  wandGroup.scale.setScalar(1.14);
  wandArm.add(wandGroup);

  const wandLeatherMat = new THREE.MeshPhysicalMaterial({ color: '#241521', roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.35, bumpMap: leatherBump, bumpScale: 0.035 });
  const wandWoodMat = new THREE.MeshPhysicalMaterial({ color: '#4d2a19', roughness: 0.4, clearcoat: 0.62, clearcoatRoughness: 0.32, bumpMap: woodBump, bumpScale: 0.055 });
  const wandWoodLightMat = new THREE.MeshPhysicalMaterial({ color: '#8f5a33', roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.28, bumpMap: woodBump, bumpScale: 0.045 });

  // Рукоять
  const grip = addMesh(wandGroup, new THREE.CylinderGeometry(0.05, 0.057, 0.27, 24), wandLeatherMat, 0, 0.02, 0, true);
  grip.receiveShadow = false;
  // Витой кожаный шнур на рукояти
  const wrapPts = [];
  for (let i = 0; i <= 46; i += 1) {
    const t = i / 46;
    const a = t * TAU * 2.35;
    const rr = 0.056 + 0.004 * Math.sin(t * Math.PI);
    wrapPts.push([Math.cos(a) * rr, -0.115 + t * 0.265, Math.sin(a) * rr]);
  }
  tubeMesh(wandGroup, wrapPts, () => 0.0085, wandLeatherMat, { tubular: 70, radial: 8, cast: false });
  for (const yy of [-0.125, 0.16]) goldTorus(wandGroup, 0.059, 0.012, brightGoldMat, [0, yy, 0], [Math.PI / 2, 0, 0], true);
  // Навершие
  const pommel = addMesh(wandGroup, new THREE.OctahedronGeometry(0.052, 0), brightGoldMat, 0, -0.178, 0, true);
  pommel.scale.set(1, 1.35, 1);
  ellipsoid(wandGroup, new THREE.MeshPhysicalMaterial({ color: softHex, emissive: soft, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.15, clearcoat: 1 }), 0.024, [0, -0.178, 0.035], [1, 1, 0.7], null, false);

  // Ствол с живым изгибом
  const shaftCurve = curveFrom([[0, -0.09, 0], [0.013, 0.03, 0.005], [0.0, 0.17, 0], [-0.021, 0.32, 0.006], [0.01, 0.47, 0], [-0.014, 0.61, 0.006], [0.004, 0.73, 0]]);
  const shaft = addMesh(wandGroup, taperedTubeGeometry(shaftCurve, (t) => 0.054 * (1 - t * 0.6) + 0.004 * Math.sin(t * 15), 48, 14), wandWoodMat, 0, 0, 0, true);
  // Витой побег вокруг ствола
  const vinePts = [];
  for (let i = 0; i <= 46; i += 1) {
    const t = i / 46;
    const a = t * TAU * 1.75 + 0.4;
    const rr = 0.049 * (1 - t * 0.56) + 0.004;
    vinePts.push([Math.cos(a) * rr, -0.02 + t * 0.68, Math.sin(a) * rr]);
  }
  tubeMesh(wandGroup, vinePts, (t) => 0.0115 * (1 - t * 0.4), wandWoodLightMat, { tubular: 72, radial: 8, cast: false });
  // Золотая филигрань у гарды
  const filigreePts = [];
  for (let i = 0; i <= 30; i += 1) {
    const t = i / 30;
    const a = -t * TAU * 1.45;
    const rr = 0.036 - t * 0.012;
    filigreePts.push([Math.cos(a) * rr, 0.42 + t * 0.3, Math.sin(a) * rr]);
  }
  tubeMesh(wandGroup, filigreePts, () => 0.0075, brightGoldMat, { tubular: 52, radial: 8, cast: false });
  goldTorus(wandGroup, 0.035, 0.01, brightGoldMat, [0, 0.725, 0], [Math.PI / 2, 0, 0]);

  // Гарда с лапами-держателями
  const guardY = 0.74;
  goldTorus(wandGroup, 0.072, 0.015, brightGoldMat, [0, guardY, 0], [Math.PI / 2, 0, 0], true);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pts = [
      [ca * 0.065, guardY, sa * 0.065], [ca * 0.125, guardY + 0.105, sa * 0.125],
      [ca * 0.12, guardY + 0.225, sa * 0.12], [ca * 0.062, guardY + 0.3, sa * 0.062],
    ];
    tubeMesh(wandGroup, pts, (t) => 0.014 - t * 0.006, brightGoldMat, { tubular: 26, radial: 8, cast: true });
    ellipsoid(wandGroup, brightGoldMat, 0.02, pts[3], [1, 1.25, 1]);
  }

  // Кристалл и осколки
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: '#ffd9a0', emissive: new THREE.Color('#ff6a22'), emissiveIntensity: 1.1, roughness: 0.1, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, flatShading: true,
  });
  const coreGroup = new THREE.Group();
  coreGroup.position.y = guardY + 0.24;
  wandGroup.add(coreGroup);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.076, 0), crystalMat);
  crystal.scale.set(0.8, 1.8, 0.8);
  crystal.castShadow = false;
  coreGroup.add(crystal);
  const coreInner = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.04, 0),
    new THREE.MeshBasicMaterial({ color: '#fff3d8', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  coreInner.scale.set(0.8, 1.7, 0.8);
  coreGroup.add(coreInner);
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.004, 8, 64), goldMat);
  orbitRing.rotation.x = 1.15;
  orbitRing.castShadow = false;
  coreGroup.add(orbitRing);
  const orbitRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.004, 8, 64), new THREE.MeshStandardMaterial({ color: '#e2ac56', emissive: '#c27a2a', emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.3 }));
  orbitRing2.rotation.set(-0.9, 0.5, 0.3);
  coreGroup.add(orbitRing2);
  const shards = [];
  for (let i = 0; i < 4; i += 1) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), crystalMat);
    shard.userData = { phase: (i / 4) * TAU, radius: 0.125, y: (i - 1.5) * 0.05, speed: 1.4 };
    shard.scale.set(0.7, 1.5, 0.7);
    coreGroup.add(shard);
    shards.push(shard);
  }
  const tipGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlow('#ff9a4a'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.5 }));
  tipGlow.position.y = guardY + 0.25;
  tipGlow.scale.set(0.62, 0.62, 1);
  wandGroup.add(tipGlow);
  const tipCoreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlow('#ffe2b0'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.42 }));
  tipCoreGlow.position.y = 0;
  tipCoreGlow.scale.set(0.2, 0.2, 1);
  coreGroup.add(tipCoreGlow);
  // Тёплый «свет заклинания» рядом с героем (не вплотную к кристаллу, чтобы не выжигать палочку)
  const wandLight = new THREE.PointLight('#ff9a55', 5.2, 9.5, 2);
  wandLight.position.set(-0.55, 3.15, 1.35);
  hero.add(wandLight);

  // Кисть, обхватывающая рукоять (в координатах палочки)
  const palmGrip = ellipsoid(wandGroup, skinMat, 0.062, [-0.052, 0.015, 0.012], [0.82, 1.22, 0.95]);
  palmGrip.rotation.z = 0.1;
  const gripFingers = [-0.065, -0.012, 0.041, 0.092];
  gripFingers.forEach((yy, i) => {
    const r = i === 3 ? 0.02 : 0.0225;
    const arc = new THREE.TorusGeometry(0.066 + (i === 0 ? 0.002 : 0), r, 10, 18, Math.PI * 1.12);
    arc.rotateX(Math.PI / 2);
    arc.rotateY(-Math.PI * 0.56);
    const finger = addMesh(wandGroup, arc, skinMat, 0.0, yy, 0.0, true);
    finger.rotation.y = 0.06 * i;
  });
  tubeMesh(wandGroup, [[-0.07, 0.07, 0.035], [-0.03, 0.12, 0.07], [0.02, 0.105, 0.062]], (t) => 0.024 - t * 0.004, skinMat, { tubular: 16, radial: 10, cast: true });

  // Искры вокруг кристалла
  const tipSparks = [];
  for (let i = 0; i < 9; i += 1) {
    const spark = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: makeSparkTex(i % 2 ? '#ffd27a' : '#ff9d5c'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.9 }),
    );
    spark.userData = { phase: Math.random() * TAU, radius: 0.12 + Math.random() * 0.16, speed: 0.7 + Math.random() * 1.2, y: guardY + 0.05 + Math.random() * 0.42 };
    spark.scale.setScalar(0.13);
    wandGroup.add(spark);
    tipSparks.push(spark);
  }

  // ---------- Голова ----------
  // Пропорции ближе к человеческим: голова чуть меньше (≈6,2 головы в росте), шея естественной толщины
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 3.44, 0);
  headGroup.scale.setScalar(0.93);
  hero.add(headGroup);

  // Шея
  addMesh(hero, new THREE.CylinderGeometry(0.108, 0.132, 0.44, 28), skinMat, 0, 3.04, -0.01, true);

  // Точёное лицо: более мягкая линия челюсти и менее вытянутый подбородок
  const headProfile = [
    [0.0, -0.33], [0.052, -0.318], [0.104, -0.268], [0.16, -0.196], [0.205, -0.11], [0.238, -0.03],
    [0.252, 0.048], [0.248, 0.132], [0.222, 0.212], [0.168, 0.288], [0.085, 0.342], [0.0, 0.36],
  ];
  const headMesh = addMesh(
    headGroup,
    new THREE.LatheGeometry(headProfile.map(([r, y]) => new THREE.Vector2(r, y)), 64),
    skinMat, 0, 0, 0, true, true,
  );
  headMesh.scale.set(1, 1, 0.93);
  // Уши (компактнее и ближе к голове)
  for (const side of [-1, 1]) {
    ellipsoid(headGroup, skinMat, 0.074, [side * 0.246, -0.03, 0.0], [0.36, 1.0, 0.66]);
    ellipsoid(headGroup, skinShadeMat, 0.042, [side * 0.26, -0.03, 0.018], [0.28, 0.86, 0.52]);
  }
  // Нос: переносица от уровня бровей, мягкий кончик, естественные крылья
  const noseBridge = addMesh(headGroup, new THREE.CapsuleGeometry(0.02, 0.105, 6, 12), skinMat, 0, -0.012, 0.229, true);
  noseBridge.rotation.x = -0.42;
  ellipsoid(headGroup, skinMat, 0.03, [0, -0.09, 0.264], [1, 0.86, 1.02]);
  ellipsoid(headGroup, skinMat, 0.017, [-0.025, -0.1, 0.248], [0.9, 0.72, 0.8]);
  ellipsoid(headGroup, skinMat, 0.017, [0.025, -0.1, 0.248], [0.9, 0.72, 0.8]);
  ellipsoid(headGroup, darkNostrilMat, 0.006, [-0.019, -0.111, 0.261], [1, 0.8, 0.6], null, false);
  ellipsoid(headGroup, darkNostrilMat, 0.006, [0.019, -0.111, 0.261], [1, 0.8, 0.6], null, false);

  // Глаза: выразительные, но человеческого размера; посажены глубже, с мягким веком
  const gazes = [];
  const blinkLids = [];
  for (const side of [-1, 1]) {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * 0.1, 0.04, 0.196);
    headGroup.add(eyeRoot);
    const sclera = addMesh(eyeRoot, new THREE.SphereGeometry(0.088, 34, 24), eyeWhiteMat, 0, 0, 0, false);
    sclera.scale.set(1.08, 0.58, 0.4);

    const gaze = new THREE.Group();
    eyeRoot.add(gaze);
    gazes.push(gaze);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.042, 32), irisMat);
    iris.position.z = 0.0342;
    gaze.add(iris);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.019, 24), pupilMat);
    pupil.position.z = 0.0352;
    gaze.add(pupil);
    const c1 = new THREE.Mesh(new THREE.CircleGeometry(0.0095, 16), highlightMat);
    c1.position.set(0.016, 0.017, 0.0362);
    gaze.add(c1);
    const c2 = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 12), highlightMat);
    c2.position.set(-0.013, -0.013, 0.0362);
    gaze.add(c2);

    // Верхнее веко
    const lid = addMesh(eyeRoot, new THREE.SphereGeometry(0.088, 32, 20, 0, TAU, 0, Math.PI * 0.3), skinMat, 0, 0, 0, false);
    lid.scale.set(1.12, 0.62, 0.46);
    // Складка над веком
    tubeMesh(
      eyeRoot,
      [[side * -0.092, 0.046, 0.024], [side * 0.0, 0.062, 0.036], [side * 0.095, 0.048, 0.022]],
      () => 0.0028, skinShadeMat, { tubular: 16, radial: 6, cast: false },
    );
    // Ресничная линия по краю века
    tubeMesh(
      eyeRoot,
      [
        [side * -0.096, 0.028, 0.014], [side * -0.05, 0.044, 0.03], [side * 0.0, 0.052, 0.037],
        [side * 0.05, 0.045, 0.031], [side * 0.098, 0.033, 0.013],
      ],
      (t) => 0.007 * (0.55 + 0.45 * Math.sin(t * Math.PI)) + 0.0008,
      lashMat, { tubular: 22, radial: 8, cast: false },
    );
    // Нижнее веко (тонкая линия)
    tubeMesh(
      eyeRoot,
      [[side * 0.078, -0.04, 0.02], [side * 0.02, -0.054, 0.031], [side * -0.05, -0.049, 0.026], [side * -0.088, -0.032, 0.013]],
      () => 0.0026, skinShadeMat, { tubular: 18, radial: 6, cast: false },
    );

    // Веко для моргания
    const blinkLid = new THREE.Mesh(new THREE.SphereGeometry(0.088, 28, 18), skinMat);
    blinkLid.position.set(0, 0, 0.003);
    blinkLid.scale.set(1.1, 0.001, 0.44);
    blinkLid.visible = false;
    eyeRoot.add(blinkLid);
    blinkLids.push(blinkLid);

    // Брови: мягкая дуга чуть выше глаз
    tubeMesh(
      headGroup,
      [
        [side * 0.038, 0.118, 0.226], [side * 0.084, 0.14, 0.212], [side * 0.132, 0.144, 0.195], [side * 0.174, 0.126, 0.172],
      ],
      (t) => 0.0095 * (1 - t * 0.55) + 0.0014,
      browMat, { tubular: 22, radial: 8, cast: false },
    );
  }

  // Лёгкий тёплый румянец на щеках (полупрозрачные пятна по поверхности)
  const blushMat = new THREE.MeshBasicMaterial({ color: '#e57a68', transparent: true, opacity: 0.1, depthWrite: false });
  for (const side of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 12), blushMat);
    blush.position.set(side * 0.125, -0.075, 0.158);
    blush.scale.set(1.05, 0.62, 0.22);
    blush.castShadow = false;
    headGroup.add(blush);
  }

  // Губы: мягкая улыбка, естественная полнота
  tubeMesh(
    headGroup,
    [[-0.072, -0.143, 0.166], [-0.035, -0.131, 0.186], [0.0, -0.138, 0.193], [0.035, -0.131, 0.186], [0.072, -0.141, 0.166]],
    (t) => 0.0075 * (0.5 + 0.5 * Math.sin(t * Math.PI)) + 0.0024, lipMat, { tubular: 28, radial: 8, cast: false },
  );
  tubeMesh(
    headGroup,
    [[-0.076, -0.146, 0.168], [-0.036, -0.143, 0.188], [0.003, -0.147, 0.194], [0.04, -0.142, 0.187], [0.076, -0.144, 0.166]],
    () => 0.0026, lipLineMat, { tubular: 28, radial: 6, cast: false },
  );
  tubeMesh(
    headGroup,
    [[-0.052, -0.154, 0.174], [-0.02, -0.167, 0.188], [0.012, -0.17, 0.19], [0.052, -0.154, 0.174]],
    (t) => 0.0105 * (0.45 + 0.55 * Math.sin(t * Math.PI)) + 0.0018, lipMat, { tubular: 22, radial: 8, cast: false },
  );

  // Волосы: шапка + крупные мягкие пряди + тонкие акценты
  const hairCap = addMesh(
    headGroup,
    new THREE.SphereGeometry(0.325, 48, 32, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.56),
    hairMat, 0, 0.04, -0.02, true,
  );
  hairCap.scale.set(0.88, 1.03, 0.99);
  const hairBlobs = [
    { p: [0.03, 0.345, -0.035], s: [1.44, 0.55, 1.1], r: [0.05, 0.02, 0.05], light: false },
    { p: [0.07, 0.32, -0.185], s: [1.3, 0.68, 1.0], r: [-0.2, 0.05, -0.05], light: true },
    { p: [-0.15, 0.295, -0.16], s: [0.92, 0.7, 0.94], r: [-0.15, 0, 0.26], light: false },
    { p: [0.17, 0.27, -0.15], s: [0.92, 0.68, 0.92], r: [-0.15, 0, -0.3], light: true },
    { p: [0.0, 0.115, -0.24], s: [1.42, 1.16, 0.64], r: [0.02, 0, 0], light: false },
    { p: [-0.13, 0.295, 0.172], s: [1.1, 0.46, 0.76], r: [0.3, -0.25, 0.34], light: true },
    { p: [0.03, 0.318, 0.208], s: [1.22, 0.48, 0.72], r: [0.3, 0.1, 0.14], light: false },
    { p: [0.185, 0.265, 0.146], s: [0.84, 0.46, 0.7], r: [0.25, 0.55, -0.5], light: true },
    { p: [-0.225, 0.21, 0.105], s: [0.56, 0.66, 0.62], r: [0.15, -0.6, 0.3], light: false },
    { p: [-0.256, 0.075, 0.05], s: [0.36, 0.82, 0.62], r: [0, 0, 0.08], light: false },
    { p: [0.256, 0.075, 0.05], s: [0.36, 0.82, 0.62], r: [0, 0, -0.08], light: false },
    { p: [-0.2, 0.185, -0.07], s: [0.5, 0.8, 0.78], r: [0, 0, 0.15], light: true },
    { p: [0.2, 0.185, -0.07], s: [0.5, 0.8, 0.78], r: [0, 0, -0.15], light: false },
    { p: [-0.13, -0.05, -0.2], s: [0.6, 0.74, 0.54], r: [0.2, 0, 0.25], light: false },
    { p: [0.13, -0.05, -0.2], s: [0.6, 0.74, 0.54], r: [0.2, 0, -0.25], light: true },
    { p: [-0.075, 0.378, 0.12], s: [0.9, 0.36, 0.7], r: [0.35, -0.1, 0.3], light: true },
    { p: [0.12, 0.352, 0.1], s: [0.78, 0.35, 0.68], r: [0.3, 0.2, -0.3], light: false },
    { p: [-0.19, 0.33, -0.02], s: [0.58, 0.52, 0.82], r: [0, 0, 0.42], light: false },
    { p: [0.22, 0.312, -0.03], s: [0.52, 0.5, 0.8], r: [0, 0, -0.46], light: true },
  ];
  for (const blob of hairBlobs) {
    ellipsoid(headGroup, blob.light ? hairLightMat : hairMat, 0.16, blob.p, blob.s, blob.r);
  }
  // Тонкие пряди-акценты
  tubeMesh(headGroup, [[-0.21, 0.26, 0.195], [-0.08, 0.33, 0.282], [0.07, 0.322, 0.292], [0.21, 0.258, 0.2]], (t) => 0.024 * (0.5 + 0.5 * Math.sin(t * Math.PI)) + 0.005, hairLightMat, { tubular: 26, radial: 8, cast: false });
  tubeMesh(headGroup, [[-0.25, 0.19, 0.125], [-0.14, 0.258, 0.242], [0.0, 0.264, 0.286], [0.15, 0.21, 0.228]], (t) => 0.019 * (0.5 + 0.5 * Math.sin(t * Math.PI)) + 0.004, hairMat, { tubular: 26, radial: 8, cast: false });
  tubeMesh(headGroup, [[0.28, 0.22, 0.02], [0.325, 0.08, 0.035], [0.3, -0.07, 0.06], [0.245, -0.17, 0.07]], (t) => 0.02 * (0.45 + 0.55 * Math.sin(t * Math.PI)) + 0.004, hairLightMat, { tubular: 22, radial: 8, cast: false });
  // Пробор и выбившаяся прядь у виска — меньше «шлема», больше живой укладки
  tubeMesh(headGroup, [[-0.115, 0.35, 0.19], [-0.045, 0.376, 0.112], [0.0, 0.358, -0.02], [0.03, 0.31, -0.15]], (t) => 0.014 * (0.4 + 0.6 * Math.sin(t * Math.PI)) + 0.003, hairMat, { tubular: 26, radial: 8, cast: false });
  tubeMesh(headGroup, [[0.245, 0.205, 0.075], [0.278, 0.115, 0.1], [0.268, 0.01, 0.13], [0.235, -0.07, 0.12]], (t) => 0.014 * (0.4 + 0.6 * Math.sin(t * Math.PI)) + 0.003, hairLightMat, { tubular: 22, radial: 8, cast: false });

  // ======================================================================
  //  ЖИВАЯ ТКАНЬ: мантия, полы камфзола, шарф
  // ======================================================================
  // --- Мантия на плечах (обнимает спину и бока) ---
  const MANTLE_ARC = 1.72; // ~98.5° в каждую сторону от центра спины
  const MANTLE_COLS = 23;
  const MANTLE_ROWS = 12;
  const MANTLE_R0 = 0.538;
  const MANTLE_LEN = 1.3;
  const mantleAnchor = (u, t, out) => {
    const a = (u * 2 - 1) * MANTLE_ARC;
    const R = MANTLE_R0;
    out[0] = R * Math.sin(a);
    out[1] = 2.855 - 0.045 * Math.pow(Math.abs(Math.sin(a)), 1.6) + 0.004 * Math.sin(t * 1.45);
    out[2] = -R * Math.cos(a);
  };
  const mantleRest = (u, v) => {
    const a = (u * 2 - 1) * MANTLE_ARC;
    const R = MANTLE_R0 + v * (0.25 + 0.03 * Math.sin(a * 4.5 + 0.3) * (0.4 + v));
    return [
      R * Math.sin(a),
      2.855 - 0.045 * Math.pow(Math.abs(Math.sin(a)), 1.6) - v * MANTLE_LEN + 0.012 * Math.cos(a * 5.0) * v,
      -R * Math.cos(a),
    ];
  };
  const mantleCollide = (x, y, z, out) => {
    if (y > 1.0 && y < 2.95) {
      const r = Math.hypot(x, z);
      if (r < 0.548 && r > 1e-4) {
        const k = 0.548 / r;
        x *= k;
        z *= k;
      }
    }
    for (const sx of [-0.6, 0.6]) {
      const dx = x - sx;
      const dy = y - 2.64;
      const dz = z - 0.02;
      const d = Math.hypot(dx, dy, dz);
      if (d < 0.228 && d > 1e-4) {
        const k = 0.228 / d;
        x = sx + dx * k;
        y = 2.64 + dy * k;
        z = 0.02 + dz * k;
      }
    }
    out[0] = x;
    out[1] = y;
    out[2] = z;
  };
  const mantle = new ClothPanel({
    cols: MANTLE_COLS, rows: MANTLE_ROWS, restFn: mantleRest, anchorFn: mantleAnchor, collide: mantleCollide,
    material: mantleMat, parent: hero, gravity: -7.8, damping: 0.983, windScale: 0.8, turb: 0.8, iterations: 4, phase: 0.7,
  });

  // Капюшон / складка у ворота сзади
  ellipsoid(hero, clothPanelBase ? mantleMat : mantleMat, 0.17, [0.0, 2.98, -0.47], [1.7, 0.55, 0.8], [0.35, 0, 0.05]);
  ellipsoid(hero, mantleMat, 0.13, [-0.26, 2.95, -0.4], [1.1, 0.6, 0.75], [0.3, 0.4, 0.25]);
  ellipsoid(hero, mantleMat, 0.13, [0.26, 2.95, -0.4], [1.1, 0.6, 0.75], [0.3, -0.4, -0.25]);
  // Застёжка-цепь мантии на груди
  tubeMesh(
    hero,
    [[-0.5, 2.86, 0.13], [-0.36, 2.78, 0.34], [-0.16, 2.7, 0.46], [0, 2.67, 0.5], [0.16, 2.7, 0.46], [0.36, 2.78, 0.34], [0.5, 2.86, 0.13]],
    () => 0.017, brightGoldMat, { tubular: 48, radial: 9, cast: false },
  );
  const mantleClasp = ellipsoid(hero, brightGoldMat, 0.052, [0, 2.66, 0.512], [1, 1, 0.55]);

  // --- Полы камзола (две панели, обнимающие ноги) ---
  const coatCollide = (x, y, z, out) => {
    if (y > 0.1 && y < 1.69) {
      const r = Math.hypot(x, z);
      const R = 0.405;
      if (r < R) {
        if (r < 1e-4) {
          x = R;
          z = 0;
        } else {
          const k = R / r;
          x *= k;
          z *= k;
        }
      }
    }
    if (y < 0.2) y = 0.2;
    out[0] = x;
    out[1] = y;
    out[2] = z;
  };
  const makeCoatPanel = (sign, phase) => {
    const a0 = 0.15;
    const a1 = 2.42;
    const anchor = (u, t, out) => {
      const th = sign * lerp(a0, a1, u);
      out[0] = 0.45 * Math.sin(th);
      out[1] = 1.655 + 0.004 * Math.sin(t * 1.45 + (sign > 0 ? 0 : 0.7));
      out[2] = 0.45 * Math.cos(th) * 0.96;
    };
    const rest = (u, v) => {
      const th = sign * lerp(a0, a1, u);
      const R = 0.45 + v * (0.29 + 0.028 * Math.sin(u * Math.PI * 3 + (sign > 0 ? 0.4 : 2.1)) * (0.35 + 0.65 * v));
      return [R * Math.sin(th), 1.655 - v * 1.36 + 0.012 * Math.sin(u * Math.PI * 2 + v * 4) * v, R * Math.cos(th) * 0.96];
    };
    return new ClothPanel({
      cols: 12, rows: 16, restFn: rest, anchorFn: anchor, collide: coatCollide, material: clothPanelBase, parent: hero,
      gravity: -8.2, damping: 0.982, windScale: 0.85, turb: 0.8, iterations: 5, phase,
    });
  };
  const coatLeft = makeCoatPanel(1, 1.9);
  const coatRight = makeCoatPanel(-1, 3.4);

  // --- Шарф: витая обмотка поверх воротника, узел и два живых конца ---
  const scarfProfile = [
    [0.44, 2.925], [0.458, 2.95], [0.432, 2.985], [0.376, 3.01], [0.3, 3.02],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const scarfWrap = addMesh(hero, new THREE.LatheGeometry(scarfProfile, 48), scarfWrapMat, 0, 0, 0, true, false);
  scarfWrap.scale.set(1, 1, 0.94);
  // Дополнительная складка-валик, чтобы обмотка не выглядела конусом
  const scarfFold = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.034, 12, 48), scarfKnotMat);
  scarfFold.position.set(0, 2.962, 0);
  scarfFold.rotation.set(Math.PI / 2, 0, 0.05);
  scarfFold.scale.set(1, 0.94, 1);
  scarfFold.castShadow = false;
  hero.add(scarfFold);
  // Узел на груди слева (небольшие складки, прикрытые концами шарфа)
  ellipsoid(hero, scarfKnotMat, 0.072, [-0.205, 2.88, 0.385], [1.05, 0.78, 0.95], [0.15, 0.25, 0.2]);
  ellipsoid(hero, scarfKnotMat, 0.05, [-0.235, 2.84, 0.44], [0.95, 0.8, 0.88], [0.2, 0.3, 0.35]);

  const scarfCollide = (x, y, z, out) => {
    // Концы шарфа не поднимаются выше узла (не летят в лицо)
    if (y > 2.8) y = 2.8;
    if (y > 1.45 && y < 2.9) {
      const r = Math.hypot(x, z);
      if (r < 0.545 && r > 1e-4) {
        const k = 0.545 / r;
        x *= k;
        z *= k;
      }
    }
    out[0] = x;
    out[1] = y;
    out[2] = z;
  };
  const makeScarfTail = (x0, z0, width, length, phase) => {
    const anchor = (u, t, out) => {
      out[0] = x0 + (u - 0.5) * width;
      out[1] = 2.79 + 0.005 * Math.sin(t * 1.5 + phase);
      out[2] = z0 + 0.012 * Math.cos(u * Math.PI + phase);
    };
    const rest = (u, v) => [
      x0 + (u - 0.5) * width,
      2.79 - v * length + 0.01 * Math.sin(u * Math.PI * 2) * v,
      z0 + 0.045 * Math.sin(v * Math.PI * 0.85 + 0.25) + 0.018 * Math.sin(u * Math.PI * 2 + phase) * v,
    ];
    return new ClothPanel({
      cols: 6, rows: 14, restFn: rest, anchorFn: anchor, collide: scarfCollide, material: scarfMat, parent: hero,
      gravity: -6.8, damping: 0.98, windScale: 0.95, turb: 0.85, iterations: 4, phase,
    });
  };
  const scarfTailA = makeScarfTail(-0.215, 0.53, 0.19, 0.82, 0.3);
  const scarfTailB = makeScarfTail(-0.04, 0.545, 0.165, 0.6, 2.2);

  // ======================================================================
  //  ОКРУЖЕНИЕ: МЕДАЛЬОНЫ-ГЕРБЫ, УГОЛЬКИ, ВИТРАЖНЫЕ БЛИКИ
  // ======================================================================
  const crestLayout = [
    { slug: 'vspolokh', position: [-2.32, 3.24, -0.55], scale: 1.0, tilt: 0.26 },
    { slug: 'korney', position: [-2.8, 2.0, -0.78], scale: 0.86, tilt: 0.33 },
    { slug: 'zerkala', position: [2.32, 3.24, -0.55], scale: 1.0, tilt: -0.26 },
    { slug: 'tumana', position: [2.8, 2.0, -0.78], scale: 0.86, tilt: -0.33 },
  ];
  const sweepTexBase = makeSweepTexture();
  const medallionSparkTex = makeSparkTex('#ffe6b0');
  const medallions = crestLayout.map((layout, index) => {
    const group = new THREE.Group();
    const houseInfo = DATA.houses.find((entry) => entry.slug === layout.slug);
    const tint = houseInfo ? houseInfo.colors.primary : '#e8b86a';
    const softTint = houseInfo ? houseInfo.colors.soft : '#f4c15d';

    // Корпус медальона: тёмный металл с гравировкой
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.47, 0.47, 0.1, 72),
      new THREE.MeshStandardMaterial({ color: '#0a1028', metalness: 0.72, roughness: 0.28 }),
    );
    body.rotation.x = Math.PI / 2;
    group.add(body);
    // Задняя «расписная» тарелка с лучами (видна с боков)
    const backPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.035, 72),
      new THREE.MeshStandardMaterial({ color: '#1a1730', metalness: 0.7, roughness: 0.35 }),
    );
    backPlate.rotation.x = Math.PI / 2;
    backPlate.position.z = -0.06;
    group.add(backPlate);

    // Расписное лицо: пейзаж дома + герб
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.454, 72),
      new THREE.MeshBasicMaterial({ map: makeCrestSceneTexture(layout.slug, houseInfo, DATA.crests[layout.slug]), toneMapped: false }),
    );
    face.position.z = 0.056;
    group.add(face);

    // Золотой кант с рельефом
    group.add(new THREE.Mesh(new THREE.TorusGeometry(0.468, 0.044, 20, 120), goldMat));
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.432, 0.012, 12, 110), brightGoldMat);
    innerRim.position.z = 0.062;
    group.add(innerRim);
    group.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(0.522, 0.014, 12, 110),
        new THREE.MeshStandardMaterial({ color: tint, emissive: new THREE.Color(tint), emissiveIntensity: 0.75, metalness: 0.5, roughness: 0.3 }),
      ),
    );

    // Самоцветы по ободу
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const gemCol = i % 2 === 0 ? softTint : tint;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.03, 0),
        new THREE.MeshPhysicalMaterial({ color: gemCol, emissive: new THREE.Color(gemCol), emissiveIntensity: 0.16, metalness: 0.35, roughness: 0.14, clearcoat: 1 }),
      );
      gem.position.set(Math.cos(a) * 0.468, Math.sin(a) * 0.468, 0.085);
      gem.scale.set(1, 1.25, 0.62);
      gem.rotation.z = a;
      group.add(gem);
    }

    // Бегущий блик по эмали
    const sweepTex = sweepTexBase.clone();
    sweepTex.needsUpdate = true;
    const sweep = new THREE.Mesh(
      new THREE.CircleGeometry(0.454, 72),
      new THREE.MeshBasicMaterial({ map: sweepTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.08, toneMapped: false }),
    );
    sweep.position.z = 0.06;
    group.add(sweep);

    // Лента с именем дома
    const ribbon = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.29),
      new THREE.MeshBasicMaterial({ map: makeRibbonTexture(houseInfo.name, houseInfo.colors.primary), transparent: true, fog: false, depthWrite: false }),
    );
    ribbon.position.set(0, -0.655, 0.085);
    group.add(ribbon);

    // Ореол и парящие искры
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: getGlow(tint), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.32 }),
    );
    halo.position.z = -0.12;
    halo.scale.set(2.15, 2.15, 1);
    group.add(halo);
    const sparkles = [];
    for (let s = 0; s < 3; s += 1) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: medallionSparkTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.8 }),
      );
      sp.scale.setScalar(0.11);
      group.add(sp);
      sparkles.push(sp);
    }

    group.position.set(...layout.position);
    group.scale.setScalar(layout.scale);
    group.rotation.y = layout.tilt;
    group.userData = { baseY: layout.position[1], phase: index * 1.9 + 0.6, tilt: layout.tilt, sweep, sweepTex, sparkles, halo, index };
    scene.add(group);
    return group;
  });

  // Угольки / светлячки
  const emberCount = 110;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberData = [];
  const ernd = rndFactory(557);
  for (let i = 0; i < emberCount; i += 1) {
    const angle = ernd() * TAU;
    const radius = 0.5 + ernd() * 2.9;
    emberData.push({ angle, radius, y: ernd() * 4.8, speed: 0.12 + ernd() * 0.34, wobble: ernd() * TAU });
    emberPositions[i * 3] = Math.cos(angle) * radius;
    emberPositions[i * 3 + 1] = ernd() * 4.8;
    emberPositions[i * 3 + 2] = Math.sin(angle) * radius * 0.5 - 0.4;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  scene.add(
    new THREE.Points(
      emberGeo,
      new THREE.PointsMaterial({ size: 0.075, map: makeSparkTex('#ffbf70'), color: '#ffbf70', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    ),
  );

  // Взрыв искр при заклинании
  const burstPool = [];
  for (let i = 0; i < 26; i += 1) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeSparkTex(i % 3 === 0 ? '#bff0ff' : i % 3 === 1 ? '#ffd27a' : '#ff9a55'),
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0,
      }),
    );
    sprite.visible = false;
    scene.add(sprite);
    burstPool.push({ sprite, vel: new THREE.Vector3(), life: 0, maxLife: 1 });
  }
  const fireBurst = () => {
    const origin = new THREE.Vector3();
    crystal.getWorldPosition(origin);
    for (const p of burstPool) {
      p.sprite.position.copy(origin);
      const a = Math.random() * TAU;
      const up = 0.15 + Math.random() * 0.95;
      const sp = 1.2 + Math.random() * 2.3;
      p.vel.set(Math.cos(a) * sp, up * sp, Math.sin(a) * sp * 0.7 + 0.4);
      p.life = 0.65 + Math.random() * 0.55;
      p.maxLife = p.life;
      p.sprite.visible = true;
    }
  };

  // ---------- Постобработка ----------
  const composer = new EffectComposer(renderer);
  composer.setSize(RENDER_W, RENDER_H);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(RENDER_W, RENDER_H), 0.33, 0.5, 0.88);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ======================================================================
  //  АНИМАЦИЯ
  // ======================================================================
  const clock = new THREE.Clock();
  let elapsed = 0;
  let castStart = -1;
  let burstFired = false;
  let viewName = 'wide';
  const camPos = new THREE.Vector3(...VIEWS.wide.pos);
  const camLook = new THREE.Vector3(...VIEWS.wide.look);
  const targetPos = camPos.clone();
  const targetLook = camLook.clone();
  const windVec = [2.7, 0.15, 0.6];

  let nextBlink = 2.2 + Math.random() * 2.0;
  let blinkT = 0;
  const autoCast = !new URLSearchParams(window.location.search).has('noauto');
  let nextAutoCast = autoCast ? 12.0 : 1e9;

  const setView = (name) => {
    const v = VIEWS[name] || VIEWS.wide;
    viewName = name in VIEWS ? name : 'wide';
    targetPos.set(...v.pos);
    targetLook.set(...v.look);
  };
  const triggerCast = () => {
    castStart = elapsed;
    burstFired = false;
  };

  function frame() {
    const delta = Math.min(clock.getDelta(), 0.04);
    const dt = Math.min(delta, 0.033);
    elapsed += delta;
    const t = elapsed;

    // Авто-заклинание для демонстрации
    if (t > nextAutoCast) {
      triggerCast();
      nextAutoCast = t + 10.5;
    }
    // Энергия заклинания
    let energy = 0;
    if (castStart >= 0) {
      const u = t - castStart;
      if (u > 3.3) castStart = -1;
      else energy = smooth(u, 0.0, 0.45) * (1 - smooth(u, 1.9, 3.2));
    }
    if (energy > 0.35 && !burstFired) {
      burstFired = true;
      fireBurst();
    }

    // Дыхание и лёгкое покачивание героя
    const breath = 1 + Math.sin(t * 1.45) * 0.0035;
    hero.scale.set(1 / Math.sqrt(breath), breath, 1 / Math.sqrt(breath));
    hero.rotation.y = Math.sin(t * 0.42) * 0.045 - energy * 0.05;
    hero.position.y = 0.075 + Math.sin(t * 1.45) * 0.002;

    // Голова: живой взгляд, наклон к палочке при заклинании
    headGroup.rotation.z = Math.sin(t * 0.8) * 0.02 + energy * 0.025;
    headGroup.rotation.y = Math.sin(t * 0.5) * 0.06 - energy * 0.07;
    headGroup.rotation.x = Math.sin(t * 0.65) * 0.014 - energy * 0.035;

    // Рука с палочкой: подъём при заклинании
    wandArm.rotation.z = 0.16 - 0.5 * energy + Math.sin(t * 1.15) * 0.014;
    wandArm.rotation.x = -0.1 * energy + Math.sin(t * 0.9) * 0.01;
    wandArm.rotation.y = 0.06 * energy;

    // Кристалл, свечение, искры
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.0);
    crystalMat.emissiveIntensity = 0.85 + pulse * 0.55 + energy * 2.6;
    crystal.scale.set(0.8 + energy * 0.12, 1.8 + energy * 0.25, 0.8 + energy * 0.12);
    coreInner.scale.set(0.8 + energy * 0.25, 1.7 + energy * 0.4, 0.8 + energy * 0.25);
    tipGlow.material.opacity = 0.36 + pulse * 0.16 + energy * 0.3;
    tipGlow.scale.setScalar(0.55 + pulse * 0.12 + energy * 0.8);
    tipCoreGlow.scale.setScalar(0.16 + pulse * 0.05 + energy * 0.22);
    wandLight.intensity = 5.2 * (0.8 + pulse * 0.25) + energy * 7.5;
    coreGroup.rotation.y = t * 0.85;
    orbitRing.rotation.z = t * 0.7;
    orbitRing2.rotation.z = -t * 0.9;
    for (const shard of shards) {
      const d = shard.userData;
      const a = d.phase + t * d.speed * (1 + energy * 1.5);
      const rad = d.radius * (1 + energy * 0.45);
      shard.position.set(Math.cos(a) * rad, d.y + Math.sin(a * 1.3) * 0.04, Math.sin(a) * rad);
      shard.rotation.y = t * 2.4;
    }
    for (const spark of tipSparks) {
      const d = spark.userData;
      const a = d.phase + t * d.speed * (1 + energy * 1.8);
      const rr = d.radius * (1 + energy * 0.7);
      spark.position.set(Math.cos(a) * rr, d.y + Math.sin(a * 1.7) * 0.12, Math.sin(a) * rr * 0.65);
      const tw = 0.55 + 0.45 * Math.sin(t * 4 + d.phase);
      spark.material.opacity = 0.45 + tw * 0.45 + energy * 0.2;
      spark.scale.setScalar(0.085 + tw * 0.08 + energy * 0.08);
    }

    // Взрыв искр
    for (const p of burstPool) {
      if (!p.sprite.visible) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.visible = false;
        continue;
      }
      p.vel.y -= 0.8 * dt;
      p.vel.multiplyScalar(1 - 1.4 * dt);
      p.sprite.position.addScaledVector(p.vel, dt);
      const k = p.life / p.maxLife;
      p.sprite.material.opacity = Math.min(1, k * 1.6);
      const sc = 0.1 + 0.22 * (1 - k) + 0.05 * k;
      p.sprite.scale.set(sc, sc, 1);
    }

    // Ветер: спокойные порывы + импульс от заклинания
    const gust = 1 + 0.38 * Math.sin(t * 0.55) + 0.24 * Math.sin(t * 1.17 + 1.3) + energy * 2.1;
    windVec[0] = 1.55 * gust + Math.sin(t * 2.1) * 0.4;
    windVec[1] = 0.12 * Math.sin(t * 1.6) * gust + energy * 0.25;
    windVec[2] = 0.38 * Math.cos(t * 0.7) * gust + 0.3;

    // Симуляция ткани
    mantle.step(dt, t, windVec);
    coatLeft.step(dt, t, windVec);
    coatRight.step(dt, t, windVec);
    scarfTailA.step(dt, t, windVec);
    scarfTailB.step(dt, t, windVec);

    // Магический круг и руны пьедестала
    magicGroup.rotation.y = t * 0.15;
    magicMat.opacity = 0.8 + 0.1 * Math.sin(t * 1.7) + energy * 0.15;
    daisRune.rotation.z = -t * 0.22;
    daisRuneMat.opacity = 0.72 + 0.14 * Math.sin(t * 1.9) + energy * 0.25;

    // Медальоны: парение, блик по эмали, искры и пульс ореола
    for (const m of medallions) {
      const d = m.userData;
      m.position.y = d.baseY + Math.sin(t * 1.05 + d.phase) * 0.085;
      m.rotation.y = d.tilt + Math.sin(t * 0.85 + d.phase) * 0.1;
      m.rotation.z = Math.sin(t * 0.75 + d.phase) * 0.032;
      d.sweepTex.offset.x = ((t * 0.11 + d.index * 0.27) % 1) * 1.0 - 0.5;
      d.sweep.material.opacity = 0.065 + 0.03 * Math.sin(t * 1.4 + d.phase);
      d.halo.material.opacity = 0.27 + 0.08 * Math.sin(t * 1.3 + d.phase) + energy * 0.1;
      for (let s = 0; s < d.sparkles.length; s += 1) {
        const sp = d.sparkles[s];
        const a = t * (0.55 + s * 0.18) + d.phase + s * 2.1;
        const rx = 0.62 + s * 0.07;
        sp.position.set(Math.cos(a) * rx, Math.sin(a * 1.3) * 0.52 + 0.08, 0.16 + Math.sin(a * 0.7) * 0.12);
        const tw = 0.5 + 0.5 * Math.sin(t * 3.2 + s * 2.4 + d.phase);
        sp.material.opacity = 0.25 + tw * 0.6;
        sp.scale.setScalar(0.07 + tw * 0.09);
      }
    }

    // Свечи
    for (const c of candles) {
      const d = c.userData;
      c.position.y = d.baseY + Math.sin(t * 0.9 + d.phase) * 0.06;
      c.rotation.y = t * 0.2 + d.phase;
    }

    // Угольки
    const posAttr = emberGeo.getAttribute('position');
    for (let i = 0; i < emberCount; i += 1) {
      const d = emberData[i];
      d.y += delta * d.speed * (1 + energy * 1.5);
      if (d.y > 5.0) d.y = -0.1;
      const a = d.angle + Math.sin(t * 0.4 + d.wobble) * 0.14 + energy * 0.2;
      posAttr.setXYZ(i, Math.cos(a) * d.radius, d.y, Math.sin(a) * d.radius * 0.5 - 0.4);
    }
    posAttr.needsUpdate = true;

    // Моргание и направление взгляда
    if (t > nextBlink) {
      blinkT = 0.001;
      nextBlink = t + 2.6 + Math.random() * 2.8;
    }
    let blink = 0;
    if (blinkT > 0) {
      blinkT += delta;
      const u = blinkT / 0.16;
      if (u >= 1) {
        blinkT = 0;
      } else {
        blink = Math.sin(u * Math.PI);
      }
    }
    for (const lidMesh of blinkLids) {
      lidMesh.visible = blink > 0.03;
      lidMesh.scale.y = 0.001 + 0.64 * blink;
    }
    for (const gaze of gazes) {
      gaze.position.x = lerp(gaze.position.x, -0.006 * energy, 1 - Math.exp(-dt * 8));
      gaze.position.y = lerp(gaze.position.y, 0.006 * energy + Math.sin(t * 0.6) * 0.0012, 1 - Math.exp(-dt * 8));
    }

    // Камера
    const drift = viewName === 'wide'
      ? [Math.sin(t * 0.23) * 0.11, Math.sin(t * 0.31) * 0.025, Math.cos(t * 0.19) * 0.06]
      : viewName === 'cloth'
        ? [Math.sin(t * 0.42) * 0.3, Math.sin(t * 0.33) * 0.06, 0]
        : [0, 0, 0];
    const desired = new THREE.Vector3(targetPos.x + drift[0], targetPos.y + drift[1], targetPos.z + drift[2]);
    const k = 1 - Math.exp(-dt * 3.2);
    camPos.lerp(desired, k);
    camLook.lerp(targetLook, k);
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    composer.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    setView,
    cast: triggerCast,
    camera,
    hero,
    renderer,
    scene,
  };
}

const container = document.querySelector('[data-deluxe]');
let api = null;
if (container) {
  try {
    api = buildDeluxe(container);
    window.__deluxe = api;
    window.__deluxeSetView = (name) => api.setView(name);
    window.__deluxeCast = () => api.cast();
  } catch (error) {
    console.error('Deluxe 3D failed', error);
    container.innerHTML = '<div style="padding:24px;color:#ffb4b4;font:14px sans-serif">Не удалось запустить 3D-сцену: ' + String(error) + '</div>';
  }
}
