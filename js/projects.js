/**
 * projects.js — turns data/projects.json into PCB "circuit modules".
 *
 * Layout is driven entirely by data: `size` ("featured" | "large" | "small") picks the
 * grid span, array order is display order. Add a repo by appending an object to
 * projects.json; nothing in the HTML/CSS needs to change.
 */
const STATUS = {
  complete: { cls: 'led--green', text: 'Complete' },
  'in-progress': { cls: 'led--amber', text: 'In progress' },
};

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ext = (label) => `${label}<span class="sr-only"> (opens in a new tab)</span>`;

export async function initProjects({ reduced, onLayout }) {
  const grid = document.getElementById('project-grid');
  const dialog = document.getElementById('project-dialog');
  const content = document.getElementById('dialog-content');
  const statusEl = document.getElementById('filter-status');

  let projects = [];
  try {
    const res = await fetch('data/projects.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    projects = (await res.json()).projects || [];
  } catch (err) {
    grid.innerHTML = `<p class="load-error">&gt; error: could not load data/projects.json (${esc(err.message)}).<br>
      If you opened index.html straight from disk, serve the folder instead: <code>python -m http.server</code>.</p>`;
    onLayout();
    return;
  }

  grid.replaceChildren(...projects.map((p, i) => renderCard(p, i, reduced)));
  onLayout();

  /* ---- filter toggles (All / Python / C) ---- */
  const toggles = [...document.querySelectorAll('.filters .toggle')];
  toggles.forEach((btn) =>
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      toggles.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      let shown = 0;
      grid.querySelectorAll('.card').forEach((card) => {
        const match = f === 'all' || card.dataset.lang === f;
        card.hidden = !match;
        if (match) shown++;
      });
      statusEl.textContent = `Showing ${shown} ${f === 'all' ? '' : btn.textContent.trim() + ' '}project${shown === 1 ? '' : 's'}`;
      onLayout(); // re-route the bus branches to the visible cards
    })
  );

  /* ---- detail dialog ---- */
  let opener = null;
  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const p = projects.find((x) => x.id === card.dataset.id);
    if (!p) return;
    opener = card.querySelector('.card-open');
    content.innerHTML = renderDetail(p, reduced);
    dialog.showModal();
    content.querySelector('.dlg-close').focus();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('.dlg-close')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    content.querySelectorAll('video').forEach((v) => v.pause());
    opener?.focus();
  });
}

/* ------------------------------------------------------------------ */

function renderCard(p, i, reduced) {
  const size = p.size || 'small';
  const lang = p.language.toLowerCase();
  const st = STATUS[p.status] || STATUS.complete;

  const card = document.createElement('article');
  card.className = `card card--${size}`;
  card.dataset.bus = '';
  card.dataset.lang = lang;
  card.dataset.id = p.id;
  card.setAttribute('aria-labelledby', `card-${p.id}`);

  card.innerHTML = `
    <header class="card-silk">
      <span class="ref">M${i + 1}</span>
      ${p.featured ? '<span class="featured-tag">★ FEATURED</span>' : ''}
      <span class="lang lang--${esc(lang)}">${esc(p.language)}</span>
      <span class="status"><span class="led ${st.cls}" aria-hidden="true"></span>${st.text}</span>
    </header>
    <div class="card-body">
      <div class="card-text">
        <h3 class="card-title" id="card-${esc(p.id)}">
          <button type="button" class="card-open" aria-haspopup="dialog">${esc(p.title)}</button>
        </h3>
        ${p.subtitle ? `<p class="card-sub">${esc(p.subtitle)}</p>` : ''}
        <p class="card-summary">${esc(p.summary)}</p>
      </div>
      ${size === 'featured' ? mediaHTML(p, reduced, 'card-media') : ''}
    </div>
    ${flowHTML(p.parts, size !== 'small')}
    <ul class="stack" aria-label="Stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    <span class="card-cta" aria-hidden="true">open schematic →</span>`;
  return card;
}

function flowHTML(parts = [], showDetail) {
  return `<ol class="flow" aria-label="Data flow">${parts
    .map(
      (pt, n) => `<li class="part${pt.math ? ' part--math' : ''}">
        <span class="part-ref">IC${n + 1}</span>
        <span class="part-label">${esc(pt.label)}</span>
        ${showDetail && pt.detail ? `<span class="part-detail">${esc(pt.detail)}</span>` : ''}
      </li>`
    )
    .join('')}</ol>`;
}

function mediaHTML(p, reduced, cls) {
  const m = p.media || {};
  const alt = esc(m.alt || `${p.title} demo`);
  if (m.src && /\.(mp4|webm)$/i.test(m.src)) {
    // Muted, looping, inline. Reduced motion → no autoplay, controls instead.
    return `<figure class="${cls}"><video src="${esc(m.src)}" ${m.poster ? `poster="${esc(m.poster)}"` : ''}
      muted loop playsinline preload="metadata" ${reduced ? 'controls' : 'autoplay'} aria-label="${alt}"></video></figure>`;
  }
  if (m.src) {
    return `<figure class="${cls}"><img src="${esc(m.src)}" alt="${alt}" loading="lazy" decoding="async" width="1280" height="720"></figure>`;
  }
  return `<figure class="${cls} media-ph" role="img" aria-label="${alt} (placeholder)">${PLACEHOLDER}
    <figcaption>DEMO SIGNAL · add assets/media/${esc(p.id)}-demo.mp4</figcaption></figure>`;
}

function renderDetail(p, reduced) {
  const st = STATUS[p.status] || STATUS.complete;
  const lang = p.language.toLowerCase();
  const snippet = p.snippet
    ? `<figure class="snippet">
        <figcaption><span>${esc(p.snippet.file || 'snippet')}</span><span>${esc(p.language)}</span></figcaption>
        <pre tabindex="0" aria-label="Code snippet: ${esc(p.snippet.file || p.title)}"><code>${highlight(
          (p.snippet.code || []).join('\n'),
          p.snippet.lang || lang
        )}</code></pre>
      </figure>`
    : '';

  const sub = (p.subModules || [])
    .map(
      (s) => `<div class="sch-sub"><span class="sch-sub-label">SUB-MODULE${s.attachTo ? ` · off ${esc(s.attachTo)}` : ''}</span>
        ${schematicHTML(s.parts, 'S')}</div>`
    )
    .join('');

  return `
    <header class="dlg-head">
      <div>
        <div class="card-silk">
          ${p.featured ? '<span class="featured-tag">★ FEATURED</span>' : ''}
          <span class="lang lang--${esc(lang)}">${esc(p.language)}</span>
          <span class="status" style="margin-left:0"><span class="led ${st.cls}" aria-hidden="true"></span>Status: ${st.text}</span>
        </div>
        <h2 id="dlg-title">${esc(p.title)}</h2>
        ${p.subtitle ? `<p class="card-sub">${esc(p.subtitle)}</p>` : ''}
      </div>
      <button type="button" class="dlg-close" aria-label="Close project details">✕</button>
    </header>

    ${p.media ? mediaHTML(p, reduced, 'dlg-media') : ''}

    <div class="dlg-grid">
      <div>
        <div class="dlg-block"><h3>Description</h3><p>${esc(p.description)}</p></div>
        <div class="dlg-block"><h3>Stack</h3><ul class="chips">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
        ${listBlock('Key features', p.features)}
        ${listBlock('Extras', p.extras)}
      </div>
      <div class="dlg-block">
        <h3>Parts diagram</h3>
        ${schematicHTML(p.parts, 'IC')}
        ${sub}
      </div>
    </div>

    ${snippet}

    <footer class="dlg-foot">
      <a class="btn btn--primary" href="${esc(p.repo)}" target="_blank" rel="noopener"><span class="btn-pin" aria-hidden="true"></span>${ext('View on GitHub')}</a>
    </footer>`;
}

function schematicHTML(parts = [], prefix) {
  return `<ol class="schematic" aria-label="Parts, in data-flow order">${parts
    .map(
      (pt, n) => `<li class="sch-part${pt.math ? ' part--math' : ''}">
        <div class="sch-chip">
          <span class="sch-ref">${prefix}${n + 1}${pt.math ? ' · MATH' : ''}</span>
          <strong>${esc(pt.label)}</strong>
          ${pt.detail ? `<span>${esc(pt.detail)}</span>` : ''}
        </div>
      </li>`
    )
    .join('')}</ol>`;
}

function listBlock(title, items) {
  if (!items?.length) return '';
  return `<div class="dlg-block"><h3>${title}</h3><ul class="bullets">${items.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>`;
}

/* ------------------------------------------------------------------
   Tiny syntax highlighter for Python and C (comments, strings,
   preprocessor, keywords, numbers, function calls). Escapes everything.
   ------------------------------------------------------------------ */
const KEYWORDS = {
  python:
    'def|return|for|in|if|elif|else|import|from|as|with|while|class|lambda|None|True|False|and|or|not|is|try|except|raise|yield|pass|break|continue|global',
  c: 'int|char|void|return|if|else|for|while|do|switch|case|break|default|continue|const|static|struct|typedef|enum|double|float|long|short|unsigned|signed|sizeof|pid_t|size_t|NULL',
};
const STR = String.raw`"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'`;

function highlight(code, lang) {
  const comment = lang === 'c' ? String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/` : String.raw`#[^\n]*`;
  const pre = lang === 'c' ? String.raw`#\w+` : '(?!)';
  const kw = KEYWORDS[lang] || KEYWORDS.python;
  const re = new RegExp(
    `(${comment})|(${STR})|(${pre})|\\b(${kw})\\b|\\b(\\d+(?:\\.\\d+)?(?:e-?\\d+)?)\\b|\\b([A-Za-z_]\\w*)(?=\\()`,
    'g'
  );
  const cls = [null, 'com', 'str', 'pre', 'kw', 'num', 'fn'];
  let out = '';
  let last = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(last, m.index));
    const g = m.findIndex((v, idx) => idx > 0 && v !== undefined);
    out += `<span class="tok-${cls[g]}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}

/* ------------------------------------------------------------------
   Animated placeholder for the Hypermage demo: webcam frame, 21-point
   hand skeleton, light trail and a spinning tesseract projection.
   ------------------------------------------------------------------ */
const HAND = [
  [92, 160], [72, 142], [58, 126], [50, 112], [44, 100],      // wrist + thumb
  [86, 106], [82, 84], [80, 68], [79, 54],                    // index
  [101, 101], [101, 78], [101, 60], [101, 46],                // middle
  [115, 105], [118, 84], [120, 68], [121, 56],                // ring
  [127, 113], [133, 96], [137, 84], [140, 74],                // pinky
];
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
const PLACEHOLDER = `
<svg viewBox="0 0 320 180" aria-hidden="true" focusable="false">
  <g fill="none" stroke="#1c5a3a" stroke-width="2">
    <path d="M12 30V12h18M290 12h18v18M308 150v18h-18M30 168H12v-18"/>
  </g>
  <g class="ph-scan"><rect x="12" y="12" width="296" height="8" fill="#00ff88" opacity=".08"/><rect x="12" y="20" width="296" height="1.5" fill="#00ff88" opacity=".45"/></g>
  <g stroke="#7fffd4" stroke-width="1.4" stroke-linecap="round" opacity=".9">
    ${BONES.map(([a, b]) => `<line x1="${HAND[a][0]}" y1="${HAND[a][1]}" x2="${HAND[b][0]}" y2="${HAND[b][1]}"/>`).join('')}
  </g>
  <g fill="#00ff88">${HAND.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2"/>`).join('')}</g>
  <path class="ph-trail" d="M79 54 C120 20, 170 40, 196 72" fill="none" stroke="#00ff88" stroke-width="1.5" opacity=".7"/>
  <g class="ph-spin" fill="none" stroke="#00ff88" stroke-width="1.3">
    <rect x="186" y="50" width="80" height="80"/>
    <rect x="208" y="72" width="36" height="36" opacity=".6"/>
    <path d="M186 50L208 72M266 50L244 72M186 130L208 108M266 130L244 108" opacity=".8"/>
  </g>
  <text x="20" y="44" fill="#93bba8" font-family="JetBrains Mono, monospace" font-size="8">TRACKING · 21 LANDMARKS</text>
  <g class="ph-rec"><circle cx="276" cy="30" r="3.5" fill="#ff4d6d"/></g>
  <text x="284" y="33" fill="#93bba8" font-family="JetBrains Mono, monospace" font-size="8">REC</text>
  <text x="200" y="150" fill="#00ff88" font-family="JetBrains Mono, monospace" font-size="8">4D · XW/YW/ZW</text>
</svg>`;
