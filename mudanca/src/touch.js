// Controles de toque (celular): analógico que aparece onde o dedão encosta na metade
// esquerda da tela, e botões PULA / AGARRA na direita.

export const touch = { enabled: false, x: 0, z: 0, jump: false, grab: false };

const RADIUS = 56;

export function initTouch({ onPause, onEnable }) {
  const layer = document.getElementById('touch');
  const base = document.getElementById('stick');
  const knob = document.getElementById('stick-knob');
  let stickId = null;
  let ox = 0;
  let oy = 0;

  const enable = () => {
    if (touch.enabled) return;
    touch.enabled = true;
    document.body.classList.add('touch');
    onEnable?.();
  };
  window.addEventListener('touchstart', enable, { passive: true });

  const setStick = (x, y) => {
    let dx = x - ox;
    let dy = y - oy;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    // Direção do dedo, com zona morta no meio e força pela distância
    const l = Math.min(len, RADIUS);
    const m = l / RADIUS;
    const mag = m < 0.15 ? 0 : (m - 0.15) / 0.85;
    touch.x = l > 0 ? (dx / l) * mag : 0;
    touch.z = l > 0 ? (dy / l) * mag : 0;
  };

  layer.addEventListener(
    'touchstart',
    (e) => {
      for (const t of e.changedTouches) {
        const btn = t.target.closest?.('[data-touch]');
        if (btn) {
          const kind = btn.dataset.touch;
          if (kind === 'jump') touch.jump = true;
          else if (kind === 'grab') touch.grab = true;
          else if (kind === 'pause') onPause?.();
          btn.classList.add('down');
          continue;
        }
        if (stickId === null && t.clientX < window.innerWidth * 0.55) {
          stickId = t.identifier;
          ox = t.clientX;
          oy = t.clientY;
          base.style.left = ox + 'px';
          base.style.top = oy + 'px';
          base.classList.add('on');
          setStick(ox, oy);
        }
      }
      e.preventDefault();
    },
    { passive: false },
  );
  layer.addEventListener(
    'touchmove',
    (e) => {
      for (const t of e.changedTouches) if (t.identifier === stickId) setStick(t.clientX, t.clientY);
      e.preventDefault();
    },
    { passive: false },
  );
  const end = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        stickId = null;
        touch.x = touch.z = 0;
        knob.style.transform = '';
        base.classList.remove('on');
      }
    }
    for (const b of layer.querySelectorAll('[data-touch].down')) {
      if (![...e.touches].some((t) => t.target.closest?.('[data-touch]') === b)) b.classList.remove('down');
    }
  };
  layer.addEventListener('touchend', end);
  layer.addEventListener('touchcancel', end);
}

// Pulos e pegadas valem um quadro só
export function consumeTouch() {
  const out = { x: touch.x, z: touch.z, jump: touch.jump, grab: touch.grab };
  touch.jump = touch.grab = false;
  return out;
}
