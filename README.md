# HM00ne · Living Circuit Board

**Live site: [Eser yavuz CV!](https://hm00ne.github.io/EserYavuzPortfolio/)**

The personal portfolio of **Eser Yavuz**, a self-taught developer studying at METU Northern Cyprus Campus.
I build math-heavy visual software in Python and low-level systems code in C.

The whole page is designed as a circuit board. Green traces run from the navbar into each section and draw themselves as you scroll. Small pulses of light travel along them, and each project is shown as a PCB module with its data flow drawn as labelled parts.

Built with plain HTML, CSS and JavaScript: no framework, no build step and no dependencies.

---

## What's on the page

| Chip | Section | Contents |
|---|---|---|
| U1 | Hero | `> whoami` typed in a terminal line, name, tagline, links to GitHub, LinkedIn, HackerRank and CV |
| U2 | About | Short bio and focus areas: linear algebra & geometry, computer vision, Unix systems programming |
| U3 | Skills | Skills drawn as components on boards, each with a signal-strength meter |
| U4 | Projects | Six project modules with an All / Python / C filter and a detail view for each |
| U5 | Certifications | Certificates, each with a link to verify it |
| U6 | Contact | Email, LinkedIn, GitHub, HackerRank |

### Projects

| Project | Language | Repository |
|---|---|---|
| Hypermage: hand-tracking higher-dimensional objects | Python | [VisualHandTracking-Python-](https://github.com/HM00ne/VisualHandTracking-Python-) |
| Linear Algebra Calculator & Visualizer | Python | [Linear-algebra-Calculator](https://github.com/HM00ne/Linear-algebra-Calculator) |
| Minishell + Graphical Terminal | C | [Minishell](https://github.com/HM00ne/Minishell) |
| 4D Tesseract Visualizer | Python | [4th-dimension-visual-representation](https://github.com/HM00ne/4th-dimension-visual-representation) |
| Personal Expense Tracker | Python | [Personal-expense-tracker](https://github.com/HM00ne/Personal-expense-tracker) |
| Simple Calculator | C | [simple-calculator](https://github.com/HM00ne/simple-calculator) |

---

## Project structure

```
.
├── index.html          # every section of the page + the project detail dialog
├── css/
│   └── style.css       # theme, PCB grid, circuit animations, responsive and reduced-motion rules
├── js/
│   ├── main.js         # starts everything; typing effect and nav highlighting
│   ├── circuit-bg.js   # background field of random right-angle traces with pulses
│   ├── bus.js          # traces from navbar → sections → cards; scroll power-up and hover effects
│   └── projects.js     # builds project cards from projects.json; filter, detail view, code highlighting
├── data/
│   └── projects.json   # all project content
├── assets/
│   ├── favicon.svg
│   ├── cv/             # CV PDF (Eser-Yavuz-CV.pdf)
│   └── media/          # demo videos / GIFs for projects
└── .nojekyll           # tells GitHub Pages to serve the files as they are
```

## Run it locally

The project cards are loaded with `fetch()`, which browsers block for files opened straight from disk. Serve the folder instead:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Adding or editing a project

Every project lives in [`data/projects.json`](data/projects.json). To add one, append an object to the `projects` array; the page builds the card, the filter entry and the detail view from it. The order of the array is the order on the page.

```jsonc
{
  "id": "my-new-repo",                  // unique id
  "title": "My New Repo",
  "subtitle": "optional",
  "language": "Python",                 // "Python" or "C" (drives the filter)
  "status": "complete",                 // "complete" = green LED, "in-progress" = amber LED
  "size": "small",                      // "featured" (full width) | "large" (half) | "small" (third)
  "featured": false,
  "summary": "One or two sentences for the card.",
  "description": "Longer text for the detail view.",
  "stack": ["Python", "NumPy"],
  "parts": [                            // the data-flow diagram, in order
    { "label": "INPUT", "detail": "what it does" },
    { "label": "GEOMETRY CORE", "detail": "…", "math": true }   // math: true makes the part glow brighter
  ],
  "subModules": [{ "attachTo": "INPUT", "parts": [{ "label": "…" }] }],  // optional
  "features": ["…"],
  "extras": ["…"],                      // optional
  "snippet": { "file": "core.py", "lang": "python", "code": ["line 1", "line 2"] },
  "repo": "https://github.com/HM00ne/my-new-repo",
  "media": { "src": "assets/media/demo.mp4", "alt": "…" }   // optional; shown on featured cards
}
```

## How the circuit animation works

Everything moving on the page is SVG or CSS animation. JavaScript only works out where the traces go and switches CSS classes on and off.

- **Background traces.** [`circuit-bg.js`](js/circuit-bg.js) lays random traces on a 40 px grid. Each one turns only at right angles and has a copper solder pad at each end. A trace that would cross another one is thrown away. The random seed is fixed, so the layout is the same on every visit.
- **Light pulses.** Each pulse is a copy of a trace with `pathLength="100"`. That makes the browser treat every path as 100 units long, so `stroke-dasharray: 3 97` draws one short dash whatever the real length is. Animating `stroke-dashoffset` from 100 to 0 moves the dash along the trace in an endless loop.
- **Section traces.** [`bus.js`](js/bus.js) measures the page and draws one trace from the navbar down into each section's chip label, plus a branch to every card.
- **Power-up on scroll.** Section traces start hidden. When a section scrolls into view, CSS animates its trace drawing itself, then fades the section's content in.
- **Hover.** Hovering or focusing a card brightens its trace and speeds up its pulses.
- **Small screens and reduced motion.** Under 720 px wide, the traces collapse into one vertical line down the page. With *reduce motion* turned on in the operating system, the traces are drawn without animation, the pulses are hidden and the text appears without typing.

## Accessibility

- Semantic HTML landmarks, a skip link and a logical heading order
- Everything works with the keyboard. The project detail view is a native `<dialog>`: it keeps focus inside, closes with Esc and returns focus to the card you opened it from.
- Status LEDs also have a text label, so they don't depend on colour alone
- Text colours meet WCAG AA contrast

## Deployment

The site is hosted on GitHub Pages from the root of the `main` branch of the `HM00ne.github.io` repository. Every push to `main` updates the live site within about a minute.

## Contact

- Email: [esery778@gmail.com](mailto:esery778@gmail.com)
- LinkedIn: [eser-yavuz-4968053b8](https://www.linkedin.com/in/eser-yavuz-4968053b8)
- GitHub: [HM00ne](https://github.com/HM00ne)
- HackerRank: [lostyhope002155](https://www.hackerrank.com/profile/lostyhope002155)
