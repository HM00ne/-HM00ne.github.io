/**
 * circuit-bg.js — the fixed background "circuit field".
 *
 * How it works
 * ------------
 * 1. The viewport is divided into a 40px grid (the same pitch as the CSS PCB grid).
 * 2. We "route" random traces on that grid: start at a free cell, then walk
 *    2–4 straight segments, alternating horizontal/vertical, so every bend is
 *    a right angle. A trace that would leave the board or cross a cell that is
 *    already used is thrown away, so traces never overlap (like a real router).
 * 3. Each trace becomes an SVG <path>, with a copper solder pad at both ends
 *    and occasional vias on the bends.
 * 4. About 40% of traces also get a "pulse" path: same geometry, but with
 *    pathLength="100" and a "3 97" dash. CSS animates stroke-dashoffset
 *    100 → 0, so one bright dash runs along the trace forever.
 *    (See "THE PULSE TRICK" in css/style.css.)
 *
 * A seeded PRNG keeps the layout identical between visits. Under 720px the
 * field is removed entirely and the page bus becomes the single vertical trace.
 */
const NS = 'http://www.w3.org/2000/svg';
const GRID = 40;
const MOBILE = 720;

// Small, fast seeded PRNG (mulberry32)
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function el(tag, attrs) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

export function initCircuitBackground({ reduced }) {
  const svg = document.getElementById('bg-circuit');
  if (!svg) return;

  let lastW = 0;
  let lastH = 0;

  function build() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Ignore small height changes (mobile URL bar showing/hiding)
    if (w === lastW && Math.abs(h - lastH) < 120) return;
    lastW = w;
    lastH = h;

    svg.replaceChildren();
    if (w < MOBILE) return;

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');

    const rnd = mulberry32(0x4d00e);
    const cols = Math.floor(w / GRID);
    const rows = Math.floor(h / GRID);
    const used = new Set();
    const key = (c, r) => c * 1000 + r;

    // Try to route one trace; returns grid points or null on collision.
    function route() {
      let c = 1 + Math.floor(rnd() * (cols - 1));
      let r = 1 + Math.floor(rnd() * (rows - 1));
      if (used.has(key(c, r))) return null;
      const pts = [[c, r]];
      const cells = [key(c, r)];
      let horizontal = rnd() < 0.5;
      const segments = 2 + Math.floor(rnd() * 3);
      for (let s = 0; s < segments; s++) {
        const len = 2 + Math.floor(rnd() * 6);
        const dir = rnd() < 0.5 ? -1 : 1;
        for (let k = 0; k < len; k++) {
          if (horizontal) c += dir;
          else r += dir;
          if (c < 1 || r < 1 || c >= cols || r >= rows) return null;
          const id = key(c, r);
          if (used.has(id)) return null;
          cells.push(id);
        }
        pts.push([c, r]);
        horizontal = !horizontal; // right-angle turn
      }
      cells.forEach((id) => used.add(id));
      return pts;
    }

    const gTraces = el('g', {});
    const gPulses = el('g', {});
    const gPads = el('g', {});
    const target = Math.round((w * h) / 26000);
    let made = 0;

    for (let attempt = 0; made < target && attempt < target * 10; attempt++) {
      const pts = route();
      if (!pts) continue;
      made++;

      const d = pts.map(([c, r], i) => `${i ? 'L' : 'M'}${c * GRID} ${r * GRID}`).join('');
      gTraces.append(el('path', { d, class: 'bg-trace' }));

      const [sx, sy] = pts[0];
      const [ex, ey] = pts[pts.length - 1];
      gPads.append(el('circle', { cx: sx * GRID, cy: sy * GRID, r: 4.5, class: 'bg-pad' }));
      gPads.append(el('circle', { cx: ex * GRID, cy: ey * GRID, r: 4.5, class: 'bg-pad' }));
      for (let i = 1; i < pts.length - 1; i++) {
        if (rnd() < 0.3) gPads.append(el('circle', { cx: pts[i][0] * GRID, cy: pts[i][1] * GRID, r: 3, class: 'bg-via' }));
      }

      if (!reduced && rnd() < 0.4) {
        const dur = (3.5 + rnd() * 5).toFixed(2);
        const delay = (-rnd() * 8).toFixed(2); // negative delay = pulses start mid-flight, not in sync
        gPulses.append(
          el('path', { d, class: 'bg-pulse', pathLength: 100, style: `--dur:${dur}s;animation-delay:${delay}s` })
        );
      }
    }

    svg.append(gTraces, gPulses, gPads);
  }

  build();
  let t;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(build, 200);
  });
}
