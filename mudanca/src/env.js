// Clima: céu, neblina e luz de dia, de noite e com chuva (com os pingos e os trovões).
import * as THREE from 'three';

const skies = new Map();
function skyTexture(name, stops, stars = 0) {
  if (skies.has(name)) return skies.get(name);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < stars; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 150;
    const r = Math.random() < 0.15 ? 1.4 : 0.8;
    g.fillStyle = `rgba(255, 255, 255, ${0.4 + Math.random() * 0.6})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  if (stars) {
    // Lua
    g.fillStyle = 'rgba(255, 250, 225, 0.95)';
    g.beginPath();
    g.arc(410, 48, 16, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255, 250, 225, 0.12)';
    g.beginPath();
    g.arc(410, 48, 30, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  skies.set(name, tex);
  return tex;
}

const PRESETS = {
  day: {
    sky: [[0, '#3fa7ff'], [0.55, '#9fd8ff'], [1, '#ffe7c2']],
    fog: [0xcfe9ff, 70, 160],
    hemi: [0xdff1ff, 0x8a6a4a, 1.6],
    sun: [0xffe2b8, 3.2],
  },
  night: {
    sky: [[0, '#060a20'], [0.6, '#18204d'], [1, '#3a3264']],
    stars: 260,
    fog: [0x161c40, 45, 140],
    hemi: [0x8ea6ff, 0x2a2238, 0.7],
    sun: [0xb8c8ff, 0.85],
  },
  rain: {
    sky: [[0, '#56636f'], [0.6, '#8a96a2'], [1, '#b6bdc3']],
    fog: [0x97a2ad, 32, 115],
    hemi: [0xc8d4e0, 0x5a5048, 1.3],
    sun: [0xdfe6ee, 1.3],
  },
  nightRain: {
    sky: [[0, '#0a0e1a'], [0.6, '#1b2131'], [1, '#2b2f3f']],
    fog: [0x1b2130, 28, 105],
    hemi: [0x9aaad0, 0x262230, 0.6],
    sun: [0xb0bedd, 0.6],
  },
};

export function createEnvironment(scene, hemi, sun, sfx) {
  let rain = null;
  let preset = PRESETS.day;
  let thunderT = 8;
  let flash = 0;
  const env = {
    kind: 'day',
    apply({ night = false, rainy = false } = {}) {
      const kind = night && rainy ? 'nightRain' : night ? 'night' : rainy ? 'rain' : 'day';
      env.kind = kind;
      preset = PRESETS[kind];
      scene.background = skyTexture(kind, preset.sky, preset.stars || 0);
      scene.fog.color.setHex(preset.fog[0]);
      scene.fog.near = preset.fog[1];
      scene.fog.far = preset.fog[2];
      hemi.color.setHex(preset.hemi[0]);
      hemi.groundColor.setHex(preset.hemi[1]);
      hemi.intensity = preset.hemi[2];
      sun.color.setHex(preset.sun[0]);
      sun.intensity = preset.sun[1];
      if (rainy && !rain) rain = createRain(scene);
      if (!rainy && rain) {
        rain.dispose();
        rain = null;
      }
      thunderT = 6 + Math.random() * 8;
      flash = 0;
    },
    update(dt, center, active) {
      if (rain) rain.update(dt, center);
      if (rain && active) {
        thunderT -= dt;
        if (thunderT <= 0) {
          thunderT = 12 + Math.random() * 14;
          flash = 0.35;
          const far = Math.random();
          setTimeout(() => sfx.thunder(far), 250 + far * 900);
        }
      }
      if (flash > 0) {
        flash -= dt;
        // Dois clarões rapidinhos
        const on = flash > 0.25 || (flash > 0.08 && flash < 0.16);
        hemi.intensity = preset.hemi[2] * (on ? 3.2 : 1);
      } else {
        hemi.intensity = preset.hemi[2];
      }
    },
  };
  return env;
}

// Pingos de chuva: riscos que caem em volta da câmera.
function createRain(scene, count = 1100, area = 36, height = 24) {
  const pos = new Float32Array(count * 6);
  const drops = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    drops[i * 3] = (Math.random() - 0.5) * area;
    drops[i * 3 + 1] = (Math.random() - 0.5) * height;
    drops[i * 3 + 2] = (Math.random() - 0.5) * area;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mesh = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc4d6e8, transparent: true, opacity: 0.5, depthWrite: false }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    update(dt, c) {
      for (let i = 0; i < count; i++) {
        let y = drops[i * 3 + 1] - 26 * dt;
        let x = drops[i * 3] + 3 * dt;
        if (y < -height / 2) {
          y += height;
          x = (Math.random() - 0.5) * area;
          drops[i * 3 + 2] = (Math.random() - 0.5) * area;
        }
        if (x > area / 2) x -= area;
        drops[i * 3] = x;
        drops[i * 3 + 1] = y;
        const wx = c.x + x;
        const wy = c.y + y;
        const wz = c.z + drops[i * 3 + 2];
        pos.set([wx, wy, wz, wx - 0.07, wy + 0.65, wz], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mesh.material.dispose();
    },
  };
}
