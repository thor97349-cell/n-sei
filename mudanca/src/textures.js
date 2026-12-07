// Texturas feitas em código (canvas): reboco, concreto, asfalto, calçada, telhado.
// E caixas com UV na escala do mundo, pra textura não esticar em parede grande.
import * as THREE from 'three';

const cache = new Map();

function canvasTex(key, size, draw, { repeat = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function shade(color, f) {
  const c = new THREE.Color(color);
  c.multiplyScalar(f);
  return '#' + c.getHexString();
}

function speckle(g, size, r, n, colors, alpha = 0.15) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + r() * 0.6);
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    const s = 1 + r() * 3;
    g.fillRect(r() * size, r() * size, s, s);
  }
  g.globalAlpha = 1;
}

// Parede rebocada e pintada, com manchas e um pedaço de tijolo aparecendo.
export function plaster(color) {
  return canvasTex('plaster' + color, 256, (g, S) => {
    const r = rng(color);
    g.fillStyle = hex(color);
    g.fillRect(0, 0, S, S);
    speckle(g, S, r, 2500, [shade(color, 0.85), shade(color, 1.12), '#ffffff'], 0.18);
    // manchas de umidade
    for (let i = 0; i < 6; i++) {
      const grd = g.createRadialGradient(r() * S, r() * S, 2, r() * S, r() * S, 20 + r() * 40);
      grd.addColorStop(0, 'rgba(60,40,20,0.10)');
      grd.addColorStop(1, 'rgba(60,40,20,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, S, S);
    }
    // reboco caído mostrando tijolo
    if (r() < 0.8) {
      const x0 = r() * S * 0.7;
      const y0 = r() * S * 0.7;
      g.fillStyle = '#b8643c';
      g.beginPath();
      g.ellipse(x0 + 30, y0 + 20, 34, 22, r(), 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#e8d7c0';
      g.lineWidth = 2;
      for (let y = y0; y < y0 + 44; y += 9) {
        g.beginPath();
        g.moveTo(x0 - 4, y);
        g.lineTo(x0 + 64, y);
        g.stroke();
        for (let x = x0 + ((y / 9) % 2) * 9; x < x0 + 64; x += 18) {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x, y + 9);
          g.stroke();
        }
      }
    }
  });
}

export function concrete() {
  return canvasTex('concrete', 256, (g, S) => {
    const r = rng(3);
    g.fillStyle = '#d6cfc0';
    g.fillRect(0, 0, S, S);
    speckle(g, S, r, 4000, ['#bdb5a5', '#e6e0d3', '#a59d8e'], 0.25);
    g.strokeStyle = 'rgba(90,80,70,0.35)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      let x = r() * S;
      let y = r() * S;
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (r() - 0.5) * 40;
        y += (r() - 0.5) * 40;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.strokeStyle = 'rgba(120,110,95,0.5)';
    g.lineWidth = 2;
    g.strokeRect(0, 0, S, S);
  });
}

export function cobble() {
  return canvasTex('cobble', 256, (g, S) => {
    const r = rng(9);
    g.fillStyle = '#6f6a62';
    g.fillRect(0, 0, S, S);
    const n = 8;
    const w = S / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const off = (y % 2) * w * 0.5;
        const v = 0.75 + r() * 0.3;
        g.fillStyle = shade(0x9d968a, v);
        g.beginPath();
        g.roundRect?.(x * w + off + 2, y * w + 2, w - 4, w - 4, 6);
        if (!g.roundRect) g.rect(x * w + off + 2, y * w + 2, w - 4, w - 4);
        g.fill();
      }
    }
    speckle(g, S, r, 1500, ['#000000', '#ffffff'], 0.08);
  });
}

export function asphalt() {
  return canvasTex('asphalt', 256, (g, S) => {
    const r = rng(5);
    g.fillStyle = '#5d636b';
    g.fillRect(0, 0, S, S);
    speckle(g, S, r, 6000, ['#4a4f56', '#727a83', '#3c4046'], 0.35);
  });
}

// Calçada de pedrinhas com ondas pretas e brancas.
export function waves() {
  return canvasTex('waves', 256, (g, S) => {
    g.fillStyle = '#f1ede4';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#2b2b2b';
    for (let band = 0; band < 2; band++) {
      g.beginPath();
      const y0 = band * S * 0.5;
      g.moveTo(0, y0 + S * 0.25);
      for (let x = 0; x <= S; x += 4) g.lineTo(x, y0 + S * 0.25 + Math.sin((x / S) * Math.PI * 2) * S * 0.12 - S * 0.06);
      for (let x = S; x >= 0; x -= 4) g.lineTo(x, y0 + S * 0.25 + Math.sin((x / S) * Math.PI * 2) * S * 0.12 + S * 0.06);
      g.closePath();
      g.fill();
    }
    const r = rng(1);
    speckle(g, S, r, 3000, ['#888888', '#ffffff'], 0.25);
  });
}

export function roofTiles() {
  return canvasTex('roof', 128, (g, S) => {
    g.fillStyle = '#c4532d';
    g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 16) {
      for (let x = (y / 16) % 2 ? 8 : 0; x < S + 16; x += 16) {
        const grd = g.createLinearGradient(x - 8, 0, x + 8, 0);
        grd.addColorStop(0, '#9e3c1e');
        grd.addColorStop(0.5, '#de6a3c');
        grd.addColorStop(1, '#9e3c1e');
        g.fillStyle = grd;
        g.fillRect(x - 8, y, 16, 15);
      }
    }
  });
}

export function wood() {
  return canvasTex('wood', 128, (g, S) => {
    const r = rng(4);
    g.fillStyle = '#c98a4b';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(110,60,20,${0.1 + r() * 0.2})`;
      g.beginPath();
      const y = r() * S;
      g.moveTo(0, y);
      g.bezierCurveTo(S * 0.3, y + (r() - 0.5) * 8, S * 0.6, y + (r() - 0.5) * 8, S, y);
      g.stroke();
    }
    g.fillStyle = 'rgba(80,40,10,0.5)';
    for (let x = 0; x < S; x += 32) g.fillRect(x, 0, 2, S);
  });
}

// Caixa com UV proporcional ao tamanho (1 repetição a cada `scale` metros).
export function boxGeo(w, h, d, scale = 2) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  // Ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z (4 vértices cada)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / scale, (uv.getY(i) * dims[f][1]) / scale);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

const texMats = new Map();
export function texMat(key, map, opts = {}) {
  const k = key + JSON.stringify(opts);
  if (!texMats.has(k)) texMats.set(k, new THREE.MeshStandardMaterial({ map, roughness: 0.9, ...opts }));
  return texMats.get(k);
}

// Estampas de camiseta (lojinha): listrada, florida (camisa havaiana) e xadrez.
export function patternTexture(kind, color) {
  return canvasTex('shirt' + kind + color, 128, (g, S) => {
    const base = hex(color);
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
    if (kind === 'listrada') {
      g.fillStyle = '#fffdf5';
      for (let y = 0; y < S; y += 32) g.fillRect(0, y, S, 14);
    } else if (kind === 'florida') {
      const r = rng(color);
      const petals = ['#fffdf5', '#ffd23f', '#ff5a8a', '#7ed957'];
      for (let i = 0; i < 22; i++) {
        const x = r() * S;
        const y = r() * S;
        const s = 5 + r() * 6;
        g.fillStyle = petals[i % petals.length];
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          g.beginPath();
          g.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.75, s * 0.45, a, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = '#ff8c42';
        g.beginPath();
        g.arc(x, y, s * 0.45, 0, Math.PI * 2);
        g.fill();
      }
    } else if (kind === 'xadrez') {
      g.fillStyle = 'rgba(20,20,40,0.35)';
      for (let x = 0; x < S; x += 32) g.fillRect(x, 0, 14, S);
      for (let y = 0; y < S; y += 32) g.fillRect(0, y, S, 14);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      for (let x = 22; x < S; x += 32) g.fillRect(x, 0, 2, S);
      for (let y = 22; y < S; y += 32) g.fillRect(0, y, S, 2);
    }
  });
}

// Tecido do colchão: branco com listra azul e botõezinhos.
export function mattressFabric() {
  return canvasTex('mattress', 128, (g, S) => {
    g.fillStyle = '#f7f4ec';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#9ad4ff';
    for (let x = 0; x < S; x += 32) g.fillRect(x + 10, 0, 6, S);
    g.fillStyle = 'rgba(80,120,160,0.45)';
    for (let y = 16; y < S; y += 32) {
      for (let x = 16; x < S; x += 32) {
        g.beginPath();
        g.arc(x, y, 3, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

// Papelão com fita e "FRÁGIL" pintado.
export function cardboard() {
  return canvasTex('cardboard', 256, (g, S) => {
    const r = rng(21);
    g.fillStyle = '#c99a5f';
    g.fillRect(0, 0, S, S);
    speckle(g, S, r, 2500, ['#b4834a', '#dcae73', '#8f6334'], 0.2);
    g.fillStyle = 'rgba(230,215,170,0.85)';
    g.fillRect(0, S * 0.44, S, S * 0.12);
    g.save();
    g.translate(S / 2, S * 0.27);
    g.rotate(-0.06);
    g.fillStyle = '#d6323a';
    g.font = `900 ${S * 0.16}px "Trebuchet MS", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('FRÁGIL', 0, 0);
    g.restore();
    g.fillStyle = '#3b2a1a';
    g.font = `800 ${S * 0.08}px "Trebuchet MS", sans-serif`;
    g.textAlign = 'center';
    g.fillText('LOUÇA DA VÓ', S / 2, S * 0.75);
    g.fillText('↑ ↑ ↑', S / 2, S * 0.88);
  }, { repeat: false });
}
