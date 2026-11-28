/**
 * main.js — boots the board.
 *
 *   circuit-bg.js  fixed background field of traces, pads and pulses
 *   bus.js         page-height wiring: navbar → section chips → cards, scroll power-up, hover heat
 *   projects.js    renders data/projects.json into PCB cards + filter + detail dialog
 */
import { initCircuitBackground } from './circuit-bg.js';
import { initBus } from './bus.js';
import { initProjects } from './projects.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
window.__circuitReady = true; // tells the inline safety-net in index.html that we booted

try {
  initCircuitBackground({ reduced });
  const bus = initBus({ reduced });
  bootHero(reduced);
  initNav();
  initProjects({ reduced, onLayout: () => bus.refresh() });
} catch (err) {
  console.error('[circuit] boot failed, falling back to static page', err);
  document.documentElement.classList.add('no-anim');
}

document.getElementById('year').textContent = String(new Date().getFullYear());

/* ---------------------------------------------------------------------
   Hero: type "> whoami" character by character, then reveal the rest.
   The <h1> is never hidden, so it stays a fast LCP element.
   --------------------------------------------------------------------- */
function bootHero(reduced) {
  const hero = document.getElementById('hero');
  const typed = document.getElementById('typed');
  const text = typed.dataset.text || 'whoami';

  if (reduced) {
    typed.textContent = text;
    hero.classList.add('booted');
    return;
  }

  typed.textContent = '';
  let i = 0;
  const step = () => {
    typed.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(step, 85 + Math.random() * 70);
    else setTimeout(() => hero.classList.add('booted'), 260);
  };
  setTimeout(step, 450);
}

/* ---------------------------------------------------------------------
   Nav: mark the section currently in the middle of the viewport.
   --------------------------------------------------------------------- */
function initNav() {
  const links = new Map(
    [...document.querySelectorAll('.nav-links a')].map((a) => [a.getAttribute('href').slice(1), a])
  );
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute('aria-current'));
        links.get(e.target.id)?.setAttribute('aria-current', 'location');
      }
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  document.querySelectorAll('section[data-chip]').forEach((s) => io.observe(s));
}
