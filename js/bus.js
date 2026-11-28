/**
 * bus.js — the page "bus": traces that wire the navbar to every section and card.
 *
 * Geometry (all coordinates are relative to <main>, which starts at the navbar's bottom edge)
 * --------------------------------------------------------------------------------------
 *
 *   navbar ───────────────────────────────────────────────
 *     │  feed(U1)    vertical spine at x = container-left + 22px
 *     ├──● [U1 HERO]          ← feed ends on the section's chip label (copper pad)
 *     │  tail(U1)
 *     │  feed(U2)
 *     ├──● [U2 ABOUT]
 *     ├────────┐              ← branch: y = card.top − 14, then drops onto the card
 *     │        ●┌──card──┐
 *     ...
 *
 * Each section owns one <g class="bus-sec">: its feed (from the previous section's
 * bottom down to its chip), its tail (chip → section bottom) and one <g class="branch">
 * per [data-bus] element inside it.
 *
 * Power-up
 * --------
 * Every trace has pathLength="100" plus stroke-dasharray:100 / dashoffset:100, so it
 * starts invisible. When a section scrolls into view, IntersectionObserver adds
 * .powered to the section and its <g>; CSS transitions dashoffset → 0 and the trace
 * draws itself. Staggered transition-delays sequence feed → pad → tail → branches →
 * pulses, and the section's .reveal content fades in after the feed lands.
 *
 * Hover heat
 * ----------
 * Each [data-bus] element gets a data-bus-id that matches its branch. Pointer/focus
 * events add .hot to that branch (and .hot-sec to its section), which CSS uses to
 * brighten the trace and shorten the pulse animation-duration (= faster pulses).
 *
 * The whole SVG is rebuilt whenever <main> resizes (ResizeObserver), after fonts
 * load, and after the project grid renders or is filtered. Power and hover state are
 * stored outside the DOM so a rebuild never replays an animation.
 */
const NS = 'http://www.w3.org/2000/svg';
const MOBILE = 720;

function el(tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

export function initBus({ reduced }) {
  const main = document.getElementById('main');
  const sections = [...main.querySelectorAll('section[data-chip]')];
  const svg = el('svg', { class: 'bus', 'aria-hidden': 'true', focusable: 'false' });
  main.prepend(svg);

  const powered = new Set();
  let hotId = null;
  let seq = 0;
  let frame = 0;

  const trace = (d, cls, style) =>
    el('path', { d, class: `trace ${cls}`, pathLength: 100, ...(style ? { style } : {}) });
  const pulse = (d, dur, delay) =>
    el('path', { d, class: 'pulse', pathLength: 100, style: `--dur:${dur}s;animation-delay:${delay}s` });
  const pad = (cx, cy, via = false) => el('circle', { cx, cy, r: via ? 2.6 : 4, class: via ? 'pad via' : 'pad' });

  function layout() {
    frame = 0;
    const m = main.getBoundingClientRect();
    const W = Math.ceil(m.width);
    const H = Math.ceil(m.height);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const mobile = window.innerWidth < MOBILE;
    const cont = sections[0].querySelector('.container').getBoundingClientRect();
    // +0.5 keeps 1px-aligned strokes crisp
    const x = Math.round(mobile ? 14 : cont.left - m.left + 22) + 0.5;

    const frag = document.createDocumentFragment();
    let prevBottom = 0; // first feed starts right under the navbar

    sections.forEach((sec, si) => {
      const s = sec.getBoundingClientRect();
      // feed endpoint: an explicit [data-bus-target] (hero terminal) or the section's chip label
      const c = sec.querySelector('[data-bus-target], .chip-label').getBoundingClientRect();
      const cy = Math.round(c.top + c.height / 2 - m.top) + 0.5;
      const cx = Math.round(c.left - m.left);
      const bottom = Math.round(s.bottom - m.top);

      const g = el('g', { class: 'bus-sec', 'data-sec': sec.id });
      if (powered.has(sec.id)) g.classList.add('powered');

      // feed: down the spine, then right into the chip label
      const feed = `M${x} ${prevBottom} V${cy} H${cx}`;
      g.append(trace(feed, 'draw--feed'), pulse(feed, (3 + si * 0.35).toFixed(2), -si * 0.8));
      // tail: continue the spine to the bottom of the section
      g.append(trace(`M${x} ${cy} V${bottom}`, 'draw--tail'));
      g.append(pad(x, cy, true), pad(cx, cy));

      // branches to each wired element (desktop only — mobile is a single trace)
      if (!mobile) {
        const nodes = [...sec.querySelectorAll('[data-bus]')].filter((n) => !n.hidden && n.offsetParent !== null);
        nodes.forEach((node, i) => {
          node.dataset.busId ||= String(++seq);
          const r = node.getBoundingClientRect();
          const top = Math.round(r.top - m.top);
          const y = top - 14 + 0.5;
          const ex = Math.round(r.left - m.left + 28) + 0.5;
          const d = `M${x} ${y} H${ex} V${top}`;

          const b = el('g', { class: 'branch', 'data-bus-id': node.dataset.busId });
          if (node.dataset.busId === hotId) {
            b.classList.add('hot');
            g.classList.add('hot-sec');
          }
          b.append(
            trace(d, 'draw--branch', `--i:${i}`),
            pulse(d, (2.4 + (i % 3) * 0.6).toFixed(2), (-i * 0.45).toFixed(2)),
            pad(x, y, true),
            pad(ex, top)
          );
          g.append(b);
        });
      }

      frag.append(g);
      prevBottom = bottom;
    });

    svg.replaceChildren(frag);
  }

  function refresh() {
    if (!frame) frame = requestAnimationFrame(layout);
  }

  /* ---- power-up on scroll ---- */
  function power(sec) {
    if (powered.has(sec.id)) return;
    powered.add(sec.id);
    sec.classList.add('powered');
    svg.querySelector(`[data-sec="${sec.id}"]`)?.classList.add('powered');
  }

  // Build synchronously so the unpowered state is painted before the first power-up.
  layout();

  if (reduced || !('IntersectionObserver' in window)) {
    sections.forEach(power);
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            power(e.target);
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -22% 0px' }
    );
    sections.forEach((s) => io.observe(s));
  }

  /* ---- hover / focus heat ---- */
  function setHot(id) {
    if (id === hotId) return;
    hotId = id;
    svg.querySelectorAll('.hot, .hot-sec').forEach((n) => n.classList.remove('hot', 'hot-sec'));
    if (!id) return;
    const b = svg.querySelector(`.branch[data-bus-id="${id}"]`);
    if (b) {
      b.classList.add('hot');
      b.parentNode.classList.add('hot-sec');
    }
  }
  const hotFrom = (target) => target.closest?.('[data-bus]')?.dataset.busId || null;
  main.addEventListener('pointerover', (e) => setHot(hotFrom(e.target)));
  main.addEventListener('pointerleave', () => setHot(null));
  main.addEventListener('focusin', (e) => setHot(hotFrom(e.target)));
  main.addEventListener('focusout', (e) => {
    if (!e.relatedTarget || !main.contains(e.relatedTarget)) setHot(null);
  });

  /* ---- keep geometry in sync ---- */
  new ResizeObserver(refresh).observe(main);
  document.fonts?.ready.then(refresh);
  window.addEventListener('load', refresh);

  return { refresh };
}
