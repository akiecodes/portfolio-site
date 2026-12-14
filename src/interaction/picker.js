import * as THREE from 'three';

// Hover and click on desk objects tagged with userData.section.
export function createPicker(camera, dom, interactive, { onHover, onSelect }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let enabled = false;
  let hovered = null;
  let pointerInside = false;
  let downAt = null;

  const findGroup = (obj) => {
    while (obj && !obj.userData.section) obj = obj.parent;
    return obj;
  };

  function pick() {
    if (!enabled || !pointerInside) return null;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(interactive, true)[0];
    return hit ? findGroup(hit.object) : null;
  }

  function setPointer(e) {
    const r = dom.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    pointerInside = true;
  }

  window.addEventListener('pointermove', (e) => {
    setPointer(e);
    onHover?.(hovered, e);
  });
  window.addEventListener('pointerdown', (e) => {
    setPointer(e);
    downAt = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('pointerup', (e) => {
    if (!downAt || e.target.closest?.('.panel, .topbar, .hero-ui')) return;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    downAt = null;
    if (moved > 8) return; // a drag/scroll gesture, not a tap
    setPointer(e);
    const g = pick();
    if (g) onSelect?.(g.userData.section);
  });
  document.addEventListener('pointerleave', () => (pointerInside = false));

  return {
    setEnabled(v) {
      enabled = v;
    },
    update(dt) {
      const next = pick();
      if (next !== hovered) {
        hovered = next;
        document.body.style.cursor = hovered ? 'pointer' : '';
        onHover?.(hovered);
      }
      // Hovered object lifts off the desk a little.
      const k = 1 - Math.exp(-dt * 12);
      for (const g of interactive) {
        const lift = g === hovered ? 0.014 : 0;
        g.position.y += (g.userData.baseY + lift - g.position.y) * k;
      }
    },
    get hovered() {
      return hovered;
    },
  };
}
