import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// 3D-концепт для выбора стиля: более «человечный» персонаж в духе стилизованного
// анимационного фэнтези (вытянутые пропорции, портновский камзол, плащ, резная палочка).
// Оригинальная процедурная модель, без чужих ассетов.

const DATA = window.__PREVIEW3D__;
if (!DATA) throw new Error('Нет данных предпросмотра');

const TAU = Math.PI * 2;
const RENDER_W = 960;
const RENDER_H = 764;

function hexToRgba(hex, alpha) {
  const clean = String(hex).replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function makeGlowTexture(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, hexToRgba(color, 0.95));
  g.addColorStop(0.28, hexToRgba(color, 0.45));
  g.addColorStop(0.65, hexToRgba(color, 0.12));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDotTexture(color = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, hexToRgba(color, 1));
  g.addColorStop(0.35, hexToRgba(color, 0.85));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Процедурная текстура рельефа: ткань, кожа или дерево. */
function makeBumpTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 192, 192);
  const rand = (seed) => {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s & 0xffff) / 0xffff;
    };
  };
  const rnd = rand(kind === 'weave' ? 17 : kind === 'leather' ? 29 : 43);
  if (kind === 'weave') {
    for (let i = 0; i < 192; i += 3) {
      ctx.strokeStyle = `rgba(255,255,255,${0.07 + rnd() * 0.05})`;
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(192, i);
      ctx.stroke();
      ctx.strokeStyle = `rgba(0,0,0,${0.07 + rnd() * 0.05})`;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 192);
      ctx.stroke();
    }
    for (let i = 0; i < 900; i += 1) {
      const v = rnd() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${v},${v},${v},0.07)`;
      ctx.fillRect(rnd() * 192, rnd() * 192, 2, 2);
    }
  } else if (kind === 'leather') {
    for (let i = 0; i < 2600; i += 1) {
      const v = rnd() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.1})`;
      const r = 1 + rnd() * 2.2;
      ctx.beginPath();
      ctx.arc(rnd() * 192, rnd() * 192, r, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 12 + i * 16 + rnd() * 5);
      ctx.bezierCurveTo(64, 8 + i * 16 + rnd() * 10, 128, 18 + i * 16 - rnd() * 10, 192, 10 + i * 16 + rnd() * 4);
      ctx.stroke();
    }
  } else {
    // Дерево: продольные волокна
    for (let i = 0; i < 70; i += 1) {
      const x = rnd() * 192;
      ctx.strokeStyle = rnd() > 0.5 ? `rgba(255,255,255,${0.08 + rnd() * 0.14})` : `rgba(0,0,0,${0.08 + rnd() * 0.16})`;
      ctx.lineWidth = 0.8 + rnd() * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rnd() - 0.5) * 26, 64, x + (rnd() - 0.5) * 26, 128, x + (rnd() - 0.5) * 10, 192);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'weave' ? 5 : 3, kind === 'weave' ? 6 : 3);
  return tex;
}

function makeMagicTexture(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.translate(512, 512);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.lineCap = 'round';

  [470, 442, 300, 288, 150].forEach((r, index) => {
    ctx.lineWidth = index === 0 ? 7 : index === 1 ? 3 : 2.5;
    ctx.globalAlpha = index > 1 ? 0.8 : 0.95;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
  });

  ctx.setLineDash([12, 18]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 402, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  for (let i = 0; i <= 7; i += 1) {
    const a = (((i * 3) % 7) / 7) * TAU - Math.PI / 2;
    const x = Math.cos(a) * 442;
    const y = Math.sin(a) * 442;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  for (let i = 0; i <= 7; i += 1) {
    const a = (i / 7) * TAU - Math.PI / 2;
    const x = Math.cos(a) * 288;
    const y = Math.sin(a) * 288;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.globalAlpha = 0.92;
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * TAU;
    ctx.save();
    ctx.rotate(a);
    ctx.translate(0, -458);
    ctx.rotate(Math.PI);
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (i % 4 === 0) {
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
    } else if (i % 4 === 1) {
      ctx.arc(0, 0, 6, 0, TAU);
    } else if (i % 4 === 2) {
      ctx.moveTo(-8, -6);
      ctx.lineTo(8, 0);
      ctx.lineTo(-8, 6);
    } else {
      ctx.moveTo(0, -9);
      ctx.lineTo(0, 9);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.globalAlpha = 0.95;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 402, Math.sin(a) * 402, 7, 0, TAU);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
  img.onerror = () => console.error('Crest texture failed', svg.slice(0, 80));
  const source = svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
  return texture;
}

const MOODS = {
  epic: {
    bg: '#030812',
    fog: '#061020',
    exposure: 0.98,
    hemiSky: '#5f8cff',
    hemiGround: '#1d0d18',
    hemiIntensity: 0.44,
    keyColor: '#ffe7cc',
    keyIntensity: 2.15,
    rimColor: '#55b8ff',
    rimIntensity: 3.7,
    fillColor: '#ffb488',
    fillIntensity: 7.5,
    wandLight: 10,
    floor: '#06101f',
    dais: '#0c1636',
    rune: '#6fe6ff',
    glow1: '#2468ff',
    glow2: '#8f3dff',
    glow3: '#10c2b6',
    glow4: '#ff7a3c',
    ember: '#ffb25e',
    bloomStrength: 0.5,
    bloomRadius: 0.55,
    bloomThreshold: 0.84,
    coatClearcoat: 0.28,
    coatRoughness: 0.58,
    leatherClearcoat: 0.65,
    leatherRoughness: 0.4,
    metalRoughness: 0.28,
    starColor: '#cfe2ff',
  },
  vibrant: {
    bg: '#131c66',
    fog: '#1a2678',
    exposure: 1.07,
    hemiSky: '#cfe0ff',
    hemiGround: '#53207c',
    hemiIntensity: 0.78,
    keyColor: '#fff8f0',
    keyIntensity: 2.55,
    rimColor: '#66e6ff',
    rimIntensity: 2.3,
    fillColor: '#ffb4e8',
    fillIntensity: 9.5,
    wandLight: 9,
    floor: '#1a2588',
    dais: '#24329c',
    rune: '#ffe27a',
    glow1: '#48c9ff',
    glow2: '#ff5cc8',
    glow3: '#7d6bff',
    glow4: '#ffb347',
    ember: '#ffd36e',
    bloomStrength: 0.36,
    bloomRadius: 0.48,
    bloomThreshold: 0.88,
    coatClearcoat: 0.55,
    coatRoughness: 0.4,
    leatherClearcoat: 0.8,
    leatherRoughness: 0.3,
    metalRoughness: 0.22,
    starColor: '#fff1c9',
  },
};

function buildShowcase(container, mode) {
  const m = MOODS[mode];
  const house = DATA.house;
  const character = DATA.character;
  const primary = new THREE.Color(house.colors.primary);
  const soft = new THREE.Color(house.colors.soft);
  const deep = new THREE.Color(house.colors.deep);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(m.bg);
  scene.fog = new THREE.FogExp2(m.fog, 0.026);

  const camera = new THREE.PerspectiveCamera(31, RENDER_W / RENDER_H, 0.1, 60);
  camera.position.set(0, 1.72, 10.2);
  camera.lookAt(0, 1.72, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(RENDER_W, RENDER_H, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = m.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // ---------- Свет ----------
  scene.add(new THREE.HemisphereLight(m.hemiSky, m.hemiGround, m.hemiIntensity));

  const key = new THREE.DirectionalLight(m.keyColor, m.keyIntensity);
  key.position.set(3.6, 6.4, 6.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 24;
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 6.4;
  key.shadow.camera.bottom = -2;
  key.shadow.bias = -0.0015;
  scene.add(key);

  const rim = new THREE.DirectionalLight(m.rimColor, m.rimIntensity);
  rim.position.set(-4.8, 4.2, -4.4);
  scene.add(rim);

  const rim2 = new THREE.DirectionalLight('#ff8a5c', m.rimIntensity * 0.45);
  rim2.position.set(4.2, 2.4, -3.6);
  scene.add(rim2);

  const fill = new THREE.PointLight(m.fillColor, m.fillIntensity, 14, 2);
  fill.position.set(0.6, 2.5, 4.6);
  scene.add(fill);

  // ---------- Свечения ----------
  const glowCache = new Map();
  const getGlow = (color) => {
    if (!glowCache.has(color)) glowCache.set(color, makeGlowTexture(color));
    return glowCache.get(color);
  };
  const addGlow = (color, x, y, z, scale, opacity) => {
    const material = new THREE.SpriteMaterial({
      map: getGlow(color),
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.set(scale, scale, 1);
    scene.add(sprite);
    return sprite;
  };

  addGlow(m.glow1, -3.0, 3.2, -2.6, 8.6, 0.56);
  addGlow(m.glow2, 3.2, 2.6, -2.8, 7.6, 0.5);
  addGlow(m.glow3, 0.2, 0.0, -2.0, 7.2, 0.48);
  addGlow(m.glow4, -1.2, 1.1, 1.0, 3.8, 0.3);
  addGlow(m.ember, 0.2, 2.4, -1.4, 5.2, 0.22);

  // ---------- Звёзды ----------
  const starCount = 260;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    starPositions[i * 3] = (Math.random() - 0.5) * 14;
    starPositions[i * 3 + 1] = Math.random() * 6.8 - 0.4;
    starPositions[i * 3 + 2] = -1.2 - Math.random() * 4.5;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.055,
    map: makeDotTexture(m.starColor),
    color: m.starColor,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // ---------- Пол и пьедестал ----------
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(9, 72),
    new THREE.MeshStandardMaterial({ color: m.floor, roughness: 0.32, metalness: 0.65 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  scene.add(floor);

  const magicGroup = new THREE.Group();
  magicGroup.position.y = -0.106;
  const magicMat = new THREE.MeshBasicMaterial({
    map: makeMagicTexture(m.rune),
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const magic = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), magicMat);
  magic.rotation.x = -Math.PI / 2;
  magicGroup.add(magic);
  scene.add(magicGroup);

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#e8b25c',
    metalness: 1,
    roughness: m.metalRoughness,
    emissive: '#5a3006',
    emissiveIntensity: 0.3,
  });
  const brightGoldMat = new THREE.MeshStandardMaterial({
    color: '#ffd58a',
    metalness: 1,
    roughness: m.metalRoughness * 0.8,
    emissive: '#7a4608',
    emissiveIntensity: 0.42,
  });

  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(1.04, 1.18, 0.23, 72),
    new THREE.MeshPhysicalMaterial({ color: m.dais, roughness: 0.24, metalness: 0.55, clearcoat: 0.9, clearcoatRoughness: 0.2 }),
  );
  dais.position.y = -0.005;
  dais.castShadow = true;
  dais.receiveShadow = true;
  scene.add(dais);
  const daisRim = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.036, 16, 120), brightGoldMat);
  daisRim.rotation.x = Math.PI / 2;
  daisRim.position.y = 0.108;
  scene.add(daisRim);
  const daisGlow = addGlow(m.glow3, 0, 0.02, 0.2, 3.7, 0.5);

  // ======================================================================
  //  ПЕРСОНАЖ (стилизованный «человечный» герой, ~5.5 голов)
  // ======================================================================
  const hero = new THREE.Group();
  hero.position.y = 0.11;
  scene.add(hero);
  const add = (mesh, cast = true, parent = hero) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  };
  const tube = (points, radius, material, parent = hero, tubular = 40, radial = 14, cast = true) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    return add(new THREE.Mesh(new THREE.TubeGeometry(curve, tubular, radius, radial, false), material), cast, parent);
  };
  const place = (mesh, x, y, z) => {
    mesh.position.set(x, y, z);
    return mesh;
  };
  const orientTube = (mesh, from, to) => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const dir = end.clone().sub(start);
    const len = dir.length();
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.scale.set(1, len, 1);
    return mesh;
  };

  const weaveBump = makeBumpTexture('weave');
  const leatherBump = makeBumpTexture('leather');

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: character.skin,
    roughness: 0.5,
    clearcoat: 0.16,
    clearcoatRoughness: 0.55,
    sheen: 0.35,
    sheenColor: new THREE.Color('#ffd6bd'),
  });
  const skinShadeMat = skinMat.clone();
  skinShadeMat.color = new THREE.Color(character.skin).multiplyScalar(0.86);

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(character.hair).multiplyScalar(0.82),
    roughness: 0.34,
    clearcoat: 0.55,
    clearcoatRoughness: 0.3,
    sheen: 0.6,
    sheenColor: new THREE.Color('#c9936b'),
    bumpMap: weaveBump,
    bumpScale: 0.03,
  });
  const hairLightMat = hairMat.clone();
  hairLightMat.color = new THREE.Color(character.hair).multiplyScalar(1.18);

  const coatMat = new THREE.MeshPhysicalMaterial({
    color: primary.clone().multiplyScalar(0.86),
    roughness: m.coatRoughness,
    metalness: 0.02,
    clearcoat: m.coatClearcoat,
    clearcoatRoughness: 0.4,
    sheen: 0.75,
    sheenRoughness: 0.5,
    sheenColor: soft,
    bumpMap: weaveBump,
    bumpScale: 0.018,
    side: THREE.DoubleSide,
  });
  const capeMat = new THREE.MeshPhysicalMaterial({
    color: deep.clone().lerp(primary, 0.34),
    roughness: m.coatRoughness + 0.06,
    metalness: 0.02,
    clearcoat: m.coatClearcoat * 0.7,
    clearcoatRoughness: 0.45,
    sheen: 0.65,
    sheenRoughness: 0.55,
    sheenColor: soft,
    bumpMap: weaveBump,
    bumpScale: 0.022,
    side: THREE.DoubleSide,
  });
  const vestMat = new THREE.MeshPhysicalMaterial({
    color: '#1d2a3e',
    roughness: m.leatherRoughness + 0.05,
    metalness: 0.08,
    clearcoat: m.leatherClearcoat * 0.5,
    clearcoatRoughness: 0.45,
    bumpMap: leatherBump,
    bumpScale: 0.02,
  });
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: '#2c1c18',
    roughness: m.leatherRoughness,
    metalness: 0.04,
    clearcoat: m.leatherClearcoat,
    clearcoatRoughness: 0.42,
    bumpMap: leatherBump,
    bumpScale: 0.025,
  });
  const leatherLightMat = leatherMat.clone();
  leatherLightMat.color = new THREE.Color('#4a2d22');
  const trouserMat = new THREE.MeshPhysicalMaterial({
    color: '#141a2c',
    roughness: 0.62,
    sheen: 0.4,
    sheenColor: new THREE.Color('#4b5f9a'),
    bumpMap: weaveBump,
    bumpScale: 0.012,
  });
  const creamMat = new THREE.MeshPhysicalMaterial({ color: '#efe1c6', roughness: 0.66, clearcoat: 0.1, bumpMap: weaveBump, bumpScale: 0.015 });
  const eyeWhiteMat = new THREE.MeshPhysicalMaterial({ color: '#f8f1e6', roughness: 0.2, clearcoat: 0.8 });
  const irisMat = new THREE.MeshPhysicalMaterial({ color: character.eyes, roughness: 0.16, clearcoat: 1 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#110e18' });
  const highlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const mouthMat = new THREE.MeshStandardMaterial({ color: '#7d4336', roughness: 0.6 });
  const browMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(character.hair).multiplyScalar(0.65), roughness: 0.6 });

  // --- Сапоги и брюки ---
  for (const side of [-1, 1]) {
    const x = side * 0.2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.115, 0.68, 22), trouserMat)).position.set(x, 1.3, 0.01);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.162, 0.86, 30), leatherMat)).position.set(x, 0.53, 0.02);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.176, 0.172, 0.13, 30), leatherLightMat)).position.set(x, 0.94, 0.02);
    const cuffTrim = add(new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.018, 12, 44), goldMat));
    cuffTrim.rotation.x = Math.PI / 2;
    cuffTrim.position.set(x, 1.008, 0.02);
    const bootFoot = add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), leatherLightMat));
    bootFoot.scale.set(1.12, 0.72, 1.95);
    bootFoot.position.set(x, 0.105, 0.15);
    const toeCap = add(new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 16), leatherMat));
    toeCap.scale.set(1.12, 0.62, 1.12);
    toeCap.position.set(x, 0.085, 0.37);
    // Ремешки и пряжки
    for (const [yy, rr] of [
      [0.68, 0.158],
      [0.8, 0.158],
    ]) {
      const strap = add(new THREE.Mesh(new THREE.TorusGeometry(rr, 0.019, 10, 40), leatherLightMat));
      strap.rotation.x = Math.PI / 2;
      strap.position.set(x, yy, 0.02);
      const buckle = add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.035), brightGoldMat));
      buckle.position.set(x + side * 0.135, yy, 0.11);
      buckle.rotation.y = side * 0.55;
    }
  }

  // --- Нижняя часть платья-пальто (с разрезом спереди) ---
  const skirtPts = [
    new THREE.Vector2(0.405, 1.68),
    new THREE.Vector2(0.46, 1.48),
    new THREE.Vector2(0.55, 1.12),
    new THREE.Vector2(0.65, 0.76),
    new THREE.Vector2(0.73, 0.46),
  ];
  const skirt = add(new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 64, Math.PI * 0.13, Math.PI * 1.74), coatMat));
  skirt.receiveShadow = true;

  // Золотая кайма по подолу
  const hemPoints = [];
  for (let i = 0; i <= 40; i += 1) {
    const phi = Math.PI * (0.13 + 1.74 * (i / 40));
    hemPoints.push([Math.sin(phi) * 0.735, 0.468, Math.cos(phi) * 0.735]);
  }
  tube(hemPoints, 0.023, brightGoldMat, hero, 90, 10, false);

  // --- Торс ---
  const torsoPts = [
    new THREE.Vector2(0.4, 1.62),
    new THREE.Vector2(0.405, 1.86),
    new THREE.Vector2(0.44, 2.16),
    new THREE.Vector2(0.485, 2.46),
    new THREE.Vector2(0.53, 2.72),
    new THREE.Vector2(0.48, 2.88),
    new THREE.Vector2(0.34, 2.98),
    new THREE.Vector2(0.2, 3.02),
  ];
  const torso = add(new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 56), coatMat));
  torso.receiveShadow = true;

  // Тёмный жилет спереди
  const vestPts = [
    new THREE.Vector2(0.417, 1.64),
    new THREE.Vector2(0.422, 1.86),
    new THREE.Vector2(0.457, 2.16),
    new THREE.Vector2(0.502, 2.46),
    new THREE.Vector2(0.547, 2.72),
    new THREE.Vector2(0.5, 2.87),
    new THREE.Vector2(0.35, 2.95),
  ];
  const vest = add(new THREE.Mesh(new THREE.LatheGeometry(vestPts, 28, -Math.PI * 0.17, Math.PI * 0.34), vestMat));
  vest.receiveShadow = true;

  // Золотая окантовка борта
  for (const side of [-1, 1]) {
    tube(
      [
        [side * 0.205, 2.92, 0.3],
        [side * 0.275, 2.72, 0.455],
        [side * 0.255, 2.46, 0.435],
        [side * 0.232, 2.16, 0.405],
        [side * 0.21, 1.86, 0.372],
        [side * 0.2, 1.66, 0.36],
      ],
      0.02,
      brightGoldMat,
      hero,
      40,
      10,
      false,
    );
  }

  // Пуговицы
  for (const [yy, zz] of [
    [2.58, 0.512],
    [2.35, 0.482],
    [2.1, 0.455],
    [1.86, 0.423],
    [1.72, 0.415],
  ]) {
    add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 18, 14), brightGoldMat)).position.set(0.025, yy, zz);
  }

  // Аскот у воротника
  const ascot = add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 26, 20), creamMat));
  ascot.scale.set(1.15, 0.9, 0.62);
  ascot.position.set(0, 2.87, 0.3);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), brightGoldMat)).position.set(0, 2.87, 0.39);

  // Невысокий воротник-стойка (не перекрывает лицо)
  const collar = add(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.2, 44, 1, true, Math.PI * 0.3, Math.PI * 1.4), coatMat));
  collar.position.y = 3.0;
  const collarTrim = add(new THREE.Mesh(new THREE.TorusGeometry(0.332, 0.015, 10, 72, Math.PI * 1.4), brightGoldMat), false);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.rotation.z = -Math.PI * 0.3;
  collarTrim.position.y = 3.095;

  // --- Пояс ---
  const belt = add(new THREE.Mesh(new THREE.CylinderGeometry(0.418, 0.418, 0.14, 56, 1, true), leatherMat));
  belt.position.y = 1.7;
  const beltTop = add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 10, 72), brightGoldMat));
  beltTop.rotation.x = Math.PI / 2;
  beltTop.position.y = 1.77;
  const beltBottom = beltTop.clone();
  beltBottom.position.y = 1.63;
  hero.add(beltBottom);
  const buckleFrame = add(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.05), brightGoldMat));
  buckleFrame.position.set(0, 1.7, 0.42);
  const buckleGem = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshPhysicalMaterial({ color: soft, emissive: soft, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.2, clearcoat: 1 })));
  buckleGem.position.set(0, 1.7, 0.455);
  // Сумка на поясе
  const pouch = new THREE.Group();
  pouch.position.set(0.36, 1.55, 0.18);
  pouch.rotation.y = 0.55;
  pouch.rotation.z = -0.08;
  hero.add(pouch);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.19, 0.09), leatherMat), true, pouch).position.y = -0.04;
  add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.1), leatherLightMat), true, pouch).position.y = 0.035;
  add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), brightGoldMat), true, pouch).position.set(0, 0.01, 0.056);

  // --- Плащ-мантия на плечах ---
  const capePts = [
    new THREE.Vector2(0.55, 2.98),
    new THREE.Vector2(0.59, 2.76),
    new THREE.Vector2(0.67, 2.34),
    new THREE.Vector2(0.75, 1.86),
    new THREE.Vector2(0.82, 1.44),
  ];
  const cape = add(new THREE.Mesh(new THREE.LatheGeometry(capePts, 60, Math.PI * 0.36, Math.PI * 1.28), capeMat));
  cape.receiveShadow = true;
  const capeHem = [];
  for (let i = 0; i <= 40; i += 1) {
    const phi = Math.PI * (0.36 + 1.28 * (i / 40));
    capeHem.push([Math.sin(phi) * 0.824, 1.448, Math.cos(phi) * 0.824]);
  }
  tube(capeHem, 0.024, brightGoldMat, hero, 90, 10, false);

  // Наплечники
  for (const side of [-1, 1]) {
    const cap = add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 20), capeMat));
    cap.scale.set(1.12, 0.62, 1.05);
    cap.position.set(side * 0.53, 2.82, 0);
    const trim = add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 10, 36), brightGoldMat));
    trim.rotation.x = Math.PI / 2;
    trim.position.set(side * 0.555, 2.72, 0);
    trim.scale.set(1, 1, 0.8);
  }

  // Цепь с медальоном на груди
  tube(
    [
      [-0.5, 2.9, 0.16],
      [-0.34, 2.78, 0.34],
      [-0.15, 2.68, 0.43],
      [0, 2.64, 0.46],
      [0.15, 2.68, 0.43],
      [0.34, 2.78, 0.34],
      [0.5, 2.9, 0.16],
    ],
    0.019,
    brightGoldMat,
    hero,
    48,
    10,
    false,
  );
  const medallionRing = add(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 12, 40), brightGoldMat));
  medallionRing.position.set(0, 2.6, 0.47);
  const medallionGem = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), new THREE.MeshPhysicalMaterial({ color: primary, emissive: primary, emissiveIntensity: 1.1, metalness: 0.5, roughness: 0.18, clearcoat: 1 })));
  medallionGem.position.set(0, 2.6, 0.5);
  const medallionGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlow(house.colors.primary), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.32 }),
  );
  medallionGlow.position.set(0, 2.6, 0.55);
  medallionGlow.scale.set(0.7, 0.7, 1);
  hero.add(medallionGlow);

  // --- Рукава ---
  // Правая рука (слева на экране): локоть отведён, кисть у бедра — живая поза
  tube(
    [
      [0.5, 2.8, 0.0],
      [0.68, 2.62, 0.02],
      [0.82, 2.36, 0.07],
      [0.75, 2.12, 0.22],
      [0.56, 1.95, 0.35],
      [0.48, 1.88, 0.4],
    ],
    0.112,
    coatMat,
  );
  // Левая рука (справа на экране): поднята с палочкой
  tube(
    [
      [-0.5, 2.8, 0.0],
      [-0.68, 2.6, 0.05],
      [-0.8, 2.34, 0.14],
      [-0.92, 2.52, 0.32],
      [-0.98, 2.78, 0.45],
    ],
    0.112,
    coatMat,
  );
  // Манжеты (кольцо ориентируем по оси предплечья)
  const addCuff = (pos, axis, radius = 0.118) => {
    const cuff = add(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 12, 36), brightGoldMat), false);
    cuff.position.set(...pos);
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...axis).normalize());
  };
  addCuff([0.57, 1.96, 0.35], [0.19, 0.17, -0.13]);
  addCuff([-0.975, 2.74, 0.44], [-0.06, 0.26, 0.14]);

  // Наручи (кожа с золотыми кольцами)
  const makeBracer = (from, to, radius) => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const dir = end.clone().sub(start);
    const len = dir.length();
    const group = new THREE.Group();
    group.position.copy(start).add(end).multiplyScalar(0.5);
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    hero.add(group);
    add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.86, len, 26), leatherLightMat), true, group);
    for (const yy of [-len * 0.42, len * 0.12, len * 0.42]) {
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, 0.014, 10, 36), brightGoldMat), false, group);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = yy;
    }
  };
  makeBracer([0.71, 2.13, 0.19], [0.52, 1.92, 0.37], 0.118);
  makeBracer([-0.91, 2.5, 0.31], [-0.985, 2.78, 0.45], 0.118);

  // Кисти рук
  const buildHand = (x, y, z, rotation, holding) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.set(rotation[0], rotation[1], rotation[2]);
    hero.add(group);
    const palm = add(new THREE.Mesh(new THREE.SphereGeometry(0.078, 24, 18), skinMat), true, group);
    palm.scale.set(1.0, 1.15, 0.62);
    if (holding) {
      for (let i = 0; i < 3; i += 1) {
        const finger = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.085, 4, 8), skinMat), true, group);
        finger.rotation.z = Math.PI / 2;
        finger.position.set(-0.02 + i * 0.025, 0.02 - i * 0.055, 0.055);
      }
      const thumb = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.027, 0.075, 4, 8), skinMat), true, group);
      thumb.rotation.set(0.3, 0, -1.0);
      thumb.position.set(0.06, 0.06, 0.065);
    } else {
      // Расслабленная кисть: пальцы слегка подогнуты и собраны вместе
      for (let i = 0; i < 4; i += 1) {
        const finger = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.075, 4, 8), skinMat), true, group);
        finger.rotation.set(0.55 + i * 0.05, 0, 0.08);
        finger.position.set(-0.04 + i * 0.028, -0.088 - Math.abs(i - 1.5) * 0.008, 0.022 + Math.abs(i - 1.5) * 0.006);
      }
      const thumb = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.06, 4, 8), skinMat), true, group);
      thumb.rotation.set(0.2, 0, 0.75);
      thumb.position.set(0.064, -0.012, 0.045);
    }
    return group;
  };
  buildHand(0.45, 1.83, 0.43, [0.25, 0.75, -0.35], false);
  buildHand(-1.0, 2.87, 0.48, [-0.2, 0, -0.6], true);

  // --- Резная палочка ---
  const woodBump = makeBumpTexture('wood');
  const wandGroup = new THREE.Group();
  wandGroup.position.set(-1.01, 2.9, 0.5);
  const wandDir = new THREE.Vector3(-0.36, 0.9, 0.22).normalize();
  wandGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wandDir);
  wandGroup.scale.setScalar(1.12);
  hero.add(wandGroup);

  const wandWoodMat = new THREE.MeshPhysicalMaterial({
    color: '#4b2a1a',
    roughness: 0.44,
    clearcoat: 0.55,
    clearcoatRoughness: 0.35,
    bumpMap: woodBump,
    bumpScale: 0.05,
  });
  const wandWoodLightMat = new THREE.MeshPhysicalMaterial({
    color: '#8a5630',
    roughness: 0.4,
    clearcoat: 0.65,
    clearcoatRoughness: 0.3,
    bumpMap: woodBump,
    bumpScale: 0.045,
  });
  const wandLeatherMat = new THREE.MeshPhysicalMaterial({ color: '#22151d', roughness: m.leatherRoughness, clearcoat: m.leatherClearcoat, bumpMap: leatherBump, bumpScale: 0.03 });

  // Основной ствол с изгибом
  tube(
    [
      [0, -0.28, 0],
      [0.012, -0.12, 0.008],
      [0, 0.06, 0],
      [-0.018, 0.26, 0.006],
      [0.012, 0.46, 0],
      [-0.006, 0.66, 0.008],
      [0.02, 0.86, 0],
    ],
    0.03,
    wandWoodMat,
    wandGroup,
    48,
    12,
  );
  // Витой побег вокруг ствола
  const vinePoints = [];
  for (let i = 0; i <= 20; i += 1) {
    const t = i / 20;
    const yy = -0.14 + t * 0.96;
    const a = t * TAU * 1.55;
    const rr = 0.042 * (1 - t * 0.38);
    vinePoints.push([Math.cos(a) * rr, yy, Math.sin(a) * rr]);
  }
  tube(vinePoints, 0.014, wandWoodLightMat, wandGroup, 64, 8);
  // Золотая филигрань у гарды
  const filigreePoints = [];
  for (let i = 0; i <= 18; i += 1) {
    const t = i / 18;
    const yy = 0.62 + t * 0.26;
    const a = -t * TAU * 1.25;
    const rr = 0.055 - t * 0.016;
    filigreePoints.push([Math.cos(a) * rr, yy, Math.sin(a) * rr]);
  }
  tube(filigreePoints, 0.009, brightGoldMat, wandGroup, 50, 8, false);

  // Рукоять: обмотка и кольца
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.32, 24), wandLeatherMat);
  grip.position.y = 0.0;
  grip.castShadow = true;
  wandGroup.add(grip);
  for (let i = 0; i < 5; i += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.011, 8, 30), wandLeatherMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.12 + i * 0.06;
    wandGroup.add(ring);
  }
  for (const yy of [-0.155, 0.155]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.013, 10, 34), brightGoldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = yy;
    wandGroup.add(band);
  }
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), brightGoldMat);
  pommel.scale.set(1, 1.25, 1);
  pommel.position.y = -0.31;
  wandGroup.add(pommel);

  // Гарда: кольцо и лапы-держатели кристалла
  const guard = new THREE.Group();
  guard.position.y = 0.85;
  wandGroup.add(guard);
  const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 12, 40), brightGoldMat);
  guardRing.rotation.x = Math.PI / 2;
  guard.add(guardRing);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const prongPts = [
      [ca * 0.07, 0.0, sa * 0.07],
      [ca * 0.12, 0.1, sa * 0.12],
      [ca * 0.105, 0.22, sa * 0.105],
      [ca * 0.058, 0.31, sa * 0.058],
    ].map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(prongPts);
    const prong = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.014, 8, false), brightGoldMat);
    guard.add(prong);
  }

  // Кристалл и парящие осколки
  const wandTipMat = new THREE.MeshPhysicalMaterial({
    color: '#ffe9c4',
    emissive: new THREE.Color('#ff7f3a'),
    emissiveIntensity: 2.3,
    roughness: 0.1,
    clearcoat: 1,
    transparent: true,
    opacity: 0.96,
  });
  const coreGroup = new THREE.Group();
  coreGroup.position.y = 1.08;
  wandGroup.add(coreGroup);
  const wandTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), wandTipMat);
  wandTip.scale.set(0.8, 1.7, 0.8);
  coreGroup.add(wandTip);
  const coreInner = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.045, 0),
    new THREE.MeshBasicMaterial({ color: '#fff4dc', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  coreInner.scale.set(0.8, 1.6, 0.8);
  coreGroup.add(coreInner);
  const shards = [];
  for (let i = 0; i < 3; i += 1) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), wandTipMat);
    shard.userData = { phase: (i / 3) * TAU, radius: 0.135, y: (i - 1) * 0.07 };
    shard.scale.set(0.7, 1.5, 0.7);
    coreGroup.add(shard);
    shards.push(shard);
  }
  const tipGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlow('#ffb36a'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.9 }),
  );
  tipGlow.position.y = 1.1;
  tipGlow.scale.set(0.85, 0.85, 1);
  wandGroup.add(tipGlow);
  const tipCoreGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlow('#fff0cf'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.75 }),
  );
  tipCoreGlow.position.y = 1.08;
  tipCoreGlow.scale.set(0.3, 0.3, 1);
  coreGroup.add(tipCoreGlow);
  const wandLight = new THREE.PointLight('#ff9a55', m.wandLight, 6.5, 2);
  wandLight.position.y = 1.1;
  wandGroup.add(wandLight);

  const tipSparks = [];
  for (let i = 0; i < 8; i += 1) {
    const spark = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getGlow(i % 2 ? '#ffd27a' : '#ff9d5c'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        fog: false,
        opacity: 0.9,
      }),
    );
    spark.userData = { phase: Math.random() * TAU, radius: 0.14 + Math.random() * 0.2, speed: 0.8 + Math.random() * 1.4, y: 0.86 + Math.random() * 0.5 };
    spark.scale.setScalar(0.16);
    wandGroup.add(spark);
    tipSparks.push(spark);
  }

  // --- Голова ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 3.45, 0);
  hero.add(headGroup);
  const addHead = (mesh) => {
    mesh.castShadow = true;
    headGroup.add(mesh);
    return mesh;
  };
  // Шея
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.125, 0.38, 28), skinMat)).position.set(0, 3.05, -0.01);

  const lipMat = new THREE.MeshPhysicalMaterial({ color: '#b56c62', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const lipLineMat = new THREE.MeshStandardMaterial({ color: '#5a2b28', roughness: 0.6 });
  const lashMat = new THREE.MeshStandardMaterial({ color: '#24130f', roughness: 0.55 });

  // Цельное точёное лицо: плавный овал с сужением к подбородку (без «шаров» на щеках)
  const headProfile = [
    [0.0, -0.345],
    [0.062, -0.33],
    [0.12, -0.275],
    [0.178, -0.2],
    [0.222, -0.11],
    [0.248, -0.03],
    [0.256, 0.05],
    [0.246, 0.14],
    [0.218, 0.22],
    [0.16, 0.295],
    [0.075, 0.345],
    [0.0, 0.36],
  ];
  const headMesh = addHead(
    new THREE.Mesh(
      new THREE.LatheGeometry(
        headProfile.map(([r, y]) => new THREE.Vector2(r, y)),
        64,
      ),
      skinMat,
    ),
  );
  headMesh.scale.set(1, 1, 0.93);

  // Уши
  for (const side of [-1, 1]) {
    const ear = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.078, 22, 18), skinMat));
    ear.scale.set(0.4, 1.05, 0.7);
    ear.position.set(side * 0.252, -0.03, 0.0);
    const earInner = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), skinShadeMat));
    earInner.scale.set(0.3, 0.9, 0.58);
    earInner.position.set(side * 0.268, -0.03, 0.018);
  }

  // Нос: переносица, кончик, крылья
  const noseBridge = addHead(new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.115, 6, 12), skinMat));
  noseBridge.position.set(0, -0.005, 0.238);
  noseBridge.rotation.x = -0.46;
  const noseTip = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.04, 24, 18), skinMat));
  noseTip.scale.set(1, 0.85, 1.05);
  noseTip.position.set(0, -0.086, 0.282);
  for (const side of [-1, 1]) {
    const nostril = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.023, 18, 12), skinShadeMat));
    nostril.scale.set(0.9, 0.62, 0.7);
    nostril.position.set(side * 0.031, -0.097, 0.25);
  }

  // Глаза: миндалевидные, с верхним веком, ресничной линией и решительными бровями
  for (const side of [-1, 1]) {
    const eyeX = side * 0.113;
    const sclera = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.106, 34, 24), eyeWhiteMat));
    sclera.scale.set(1.0, 0.6, 0.36);
    sclera.position.set(eyeX, 0.042, 0.214);

    const iris = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.057, 28, 22), irisMat));
    iris.scale.set(1, 1, 0.36);
    iris.position.set(side * 0.11, 0.034, 0.24);
    const pupil = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.0295, 22, 16), pupilMat));
    pupil.scale.set(1, 1, 0.32);
    pupil.position.set(side * 0.11, 0.034, 0.255);
    const catchlight = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.0145, 14, 10), highlightMat));
    catchlight.position.set(side * 0.11 + 0.022, 0.055, 0.266);
    const catchlight2 = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), highlightMat));
    catchlight2.position.set(side * 0.11 - 0.019, 0.017, 0.267);

    // Верхнее веко (купол из кожи поверх верхней части глаза)
    const lid = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.106, 32, 20, 0, TAU, 0, Math.PI * 0.3), skinMat));
    lid.scale.set(1.05, 0.66, 0.44);
    lid.position.set(eyeX, 0.042, 0.214);

    // Ресничная линия по краю века
    const lash = addHead(new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.134, 4, 8), lashMat));
    lash.rotation.z = Math.PI / 2 + side * 0.08;
    lash.position.set(eyeX + side * 0.01, 0.081, 0.249);
    lash.scale.set(1, 1, 0.7);

    // Брови: внутренний край чуть ниже, взгляд уверенный
    const brow = addHead(new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.113, 5, 10), browMat));
    brow.rotation.z = Math.PI / 2 + side * 0.15;
    brow.position.set(side * 0.115, 0.148, 0.212);
    brow.scale.set(1, 1, 0.75);
  }

  // Губы: уверенная полуулыбка
  tube(
    [
      [-0.076, -0.158, 0.168],
      [-0.038, -0.175, 0.188],
      [0.004, -0.18, 0.193],
      [0.048, -0.173, 0.186],
      [0.082, -0.155, 0.163],
    ],
    0.009,
    lipLineMat,
    headGroup,
    32,
    8,
    false,
  );
  const lowerLip = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14), lipMat));
  lowerLip.scale.set(1.5, 0.48, 0.58);
  lowerLip.position.set(0.004, -0.19, 0.182);
  for (const side of [-1, 1]) {
    const upperLip = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.025, 18, 12), lipMat));
    upperLip.scale.set(1.15, 0.42, 0.52);
    upperLip.position.set(side * 0.022, -0.162, 0.181);
  }

  // Волосы: объёмная укладка из крупных мягких прядей (без «сосисок»)
  const hairCap = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.325, 48, 32, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.56), hairMat));
  hairCap.scale.set(0.9, 1.06, 1.0);
  hairCap.position.set(0, 0.05, -0.02);

  const hairBlobs = [
    // объём сверху и сзади
    { p: [0.0, 0.37, -0.03], s: [1.55, 0.7, 1.15], r: [0.05, 0, 0.06], light: false },
    { p: [0.06, 0.34, -0.18], s: [1.4, 0.78, 1.0], r: [-0.2, 0, -0.05], light: true },
    { p: [-0.14, 0.3, -0.16], s: [0.95, 0.75, 0.95], r: [-0.15, 0, 0.25], light: false },
    { p: [0.17, 0.27, -0.15], s: [0.95, 0.75, 0.95], r: [-0.15, 0, -0.3], light: true },
    { p: [0.0, 0.12, -0.245], s: [1.45, 1.2, 0.65], r: [0, 0, 0], light: false },
    // зачёсанная набок чёлка
    { p: [-0.13, 0.3, 0.175], s: [1.1, 0.5, 0.78], r: [0.3, -0.25, 0.38], light: true },
    { p: [0.03, 0.32, 0.21], s: [1.25, 0.52, 0.74], r: [0.3, 0.1, 0.16], light: false },
    { p: [0.18, 0.27, 0.15], s: [0.85, 0.5, 0.72], r: [0.25, 0.55, -0.5], light: true },
    { p: [-0.22, 0.21, 0.11], s: [0.6, 0.7, 0.64], r: [0.15, -0.6, 0.32], light: false },
    // виски и бакенбарды
    { p: [-0.258, 0.085, 0.05], s: [0.4, 0.9, 0.66], r: [0, 0, 0.08], light: false },
    { p: [0.258, 0.085, 0.05], s: [0.4, 0.9, 0.66], r: [0, 0, -0.08], light: false },
    { p: [-0.2, 0.19, -0.07], s: [0.5, 0.85, 0.8], r: [0, 0, 0.15], light: true },
    { p: [0.2, 0.19, -0.07], s: [0.5, 0.85, 0.8], r: [0, 0, -0.15], light: false },
    // короткие пряди на затылке
    { p: [-0.13, -0.06, -0.2], s: [0.62, 0.8, 0.55], r: [0.2, 0, 0.25], light: false },
    { p: [0.13, -0.06, -0.2], s: [0.62, 0.8, 0.55], r: [0.2, 0, -0.25], light: true },
  ];
  for (const blob of hairBlobs) {
    const tuft = addHead(new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 22), blob.light ? hairLightMat : hairMat));
    tuft.position.set(...blob.p);
    tuft.scale.set(...blob.s);
    tuft.rotation.set(...blob.r);
  }

  // ---------- Плавающие медальоны-гербы ----------
  const crestLayout = [
    { slug: 'vspolokh', position: [-2.28, 3.25, -0.5], scale: 1.0, tilt: 0.24 },
    { slug: 'korney', position: [-2.74, 2.12, -0.72], scale: 0.88, tilt: 0.3 },
    { slug: 'zerkala', position: [2.28, 3.25, -0.5], scale: 1.0, tilt: -0.24 },
    { slug: 'tumana', position: [2.74, 2.12, -0.72], scale: 0.88, tilt: -0.3 },
  ];
  const medallions = crestLayout.map((layout) => {
    const group = new THREE.Group();
    const houseInfo = DATA.houses.find((entry) => entry.slug === layout.slug);
    const tint = houseInfo ? houseInfo.colors.primary : '#e8b86a';

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.1, 72),
      new THREE.MeshStandardMaterial({ color: '#0d1434', metalness: 0.55, roughness: 0.32 }),
    );
    body.rotation.x = Math.PI / 2;
    group.add(body);

    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.452, 72),
      new THREE.MeshBasicMaterial({ map: makeCrestTexture(DATA.crests[layout.slug]), toneMapped: false }),
    );
    face.position.z = 0.056;
    group.add(face);

    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.046, 18, 110), goldMat);
    group.add(rimMesh);

    const glowRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.515, 0.015, 12, 110),
      new THREE.MeshStandardMaterial({ color: tint, emissive: new THREE.Color(tint), emissiveIntensity: 1.7, metalness: 0.5, roughness: 0.3 }),
    );
    group.add(glowRim);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getGlow(tint),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        fog: false,
        opacity: 0.42,
      }),
    );
    halo.position.z = -0.1;
    halo.scale.set(1.9, 1.9, 1);
    group.add(halo);

    group.position.set(...layout.position);
    group.scale.setScalar(layout.scale);
    group.rotation.y = layout.tilt;
    group.userData = { baseY: layout.position[1], phase: Math.random() * TAU, tilt: layout.tilt };
    scene.add(group);
    return group;
  });

  // ---------- Угольки ----------
  const emberCount = 90;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberData = [];
  for (let i = 0; i < emberCount; i += 1) {
    const angle = Math.random() * TAU;
    const radius = 0.5 + Math.random() * 2.7;
    emberData.push({ angle, radius, y: Math.random() * 4.6, speed: 0.15 + Math.random() * 0.4, wobble: Math.random() * TAU });
    emberPositions[i * 3] = Math.cos(angle) * radius;
    emberPositions[i * 3 + 1] = Math.random() * 4.6;
    emberPositions[i * 3 + 2] = Math.sin(angle) * radius * 0.5 - 0.4;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const emberMat = new THREE.PointsMaterial({
    size: 0.085,
    map: makeDotTexture(m.ember),
    color: m.ember,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  scene.add(new THREE.Points(emberGeo, emberMat));

  // ---------- Постобработка ----------
  const composer = new EffectComposer(renderer);
  composer.setSize(RENDER_W, RENDER_H);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(RENDER_W, RENDER_H), m.bloomStrength, m.bloomRadius, m.bloomThreshold);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- Анимация ----------
  const clock = new THREE.Clock();
  let elapsed = 0;
  function frame() {
    const delta = Math.min(clock.getDelta(), 0.05);
    elapsed += delta;

    const breath = 1 + Math.sin(elapsed * 1.5) * 0.006;
    hero.scale.set(1 / Math.sqrt(breath), breath, 1 / Math.sqrt(breath));
    hero.rotation.y = Math.sin(elapsed * 0.6) * 0.05;
    headGroup.rotation.z = Math.sin(elapsed * 0.85) * 0.02;
    headGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.055;
    headGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.015;

    wandGroup.rotation.z = Math.sin(elapsed * 1.25) * 0.03;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.0);
    wandTipMat.emissiveIntensity = 1.9 + pulse * 1.4;
    tipGlow.material.opacity = 0.62 + pulse * 0.24;
    tipGlow.scale.setScalar(0.84 + pulse * 0.18);
    tipCoreGlow.scale.setScalar(0.26 + pulse * 0.08);
    wandLight.intensity = m.wandLight * (0.78 + pulse * 0.34);
    coreGroup.rotation.y = elapsed * 0.9;
    for (const shard of shards) {
      const data = shard.userData;
      const a = data.phase + elapsed * 1.5;
      shard.position.set(Math.cos(a) * data.radius, data.y + Math.sin(a * 1.3) * 0.04, Math.sin(a) * data.radius);
      shard.rotation.y = elapsed * 2.2;
    }
    for (const spark of tipSparks) {
      const data = spark.userData;
      const a = data.phase + elapsed * data.speed;
      spark.position.set(Math.cos(a) * data.radius, data.y + Math.sin(a * 1.7) * 0.14, Math.sin(a) * data.radius * 0.6);
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 4 + data.phase);
      spark.material.opacity = 0.55 + twinkle * 0.4;
      spark.scale.setScalar(0.1 + twinkle * 0.09);
    }

    magicGroup.rotation.y = elapsed * 0.16;
    magicMat.opacity = 0.82 + 0.12 * Math.sin(elapsed * 1.8);

    for (const medallion of medallions) {
      const u = medallion.userData;
      medallion.position.y = u.baseY + Math.sin(elapsed * 1.1 + u.phase) * 0.085;
      medallion.rotation.y = u.tilt + Math.sin(elapsed * 0.9 + u.phase) * 0.1;
      medallion.rotation.z = Math.sin(elapsed * 0.8 + u.phase) * 0.035;
    }

    const posAttr = emberGeo.getAttribute('position');
    for (let i = 0; i < emberCount; i += 1) {
      const data = emberData[i];
      data.y += delta * data.speed;
      if (data.y > 4.8) data.y = -0.1;
      const a = data.angle + Math.sin(elapsed * 0.4 + data.wobble) * 0.12;
      posAttr.setXYZ(i, Math.cos(a) * data.radius, data.y, Math.sin(a) * data.radius * 0.5 - 0.4);
    }
    posAttr.needsUpdate = true;

    daisGlow.material.opacity = 0.42 + 0.1 * Math.sin(elapsed * 1.5);

    composer.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const canvases = document.querySelectorAll('[data-showcase]');
canvases.forEach((container) => {
  const mode = container.getAttribute('data-showcase') || 'epic';
  try {
    buildShowcase(container, mode);
  } catch (error) {
    console.error('3D showcase failed', error);
    container.innerHTML = '<div style="padding:24px;color:#ffb4b4">Не удалось запустить 3D-сцену: ' + String(error) + '</div>';
  }
});
