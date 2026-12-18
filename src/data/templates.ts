import type { PenSnapshot } from '../lib/types';

const WELCOME_HTML = `<main class="poster">
  <header class="poster__top">
    <span class="poster__eyebrow"><i></i> Penlab demo</span>
    <span class="poster__tag" id="mood">Citrus</span>
  </header>

  <section class="poster__copy">
    <h1>Make a little<br><em>something</em><br>today.</h1>
    <p>Edit any pane. This preview refreshes while you type.</p>
  </section>

  <footer class="poster__foot">
    <button id="spark" type="button">
      Change the mood <span aria-hidden="true">↗</span>
    </button>
    <span id="count">0 clicks</span>
  </footer>

  <div class="orb" aria-hidden="true"><span class="orb__shine"></span></div>
</main>`;

const WELCOME_CSS = `:root {
  --paper: #f4ecd9;
  --ink: #1d1e1a;
  --pop: #ff6a3d;
  --soft: #ffc56e;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  min-height: 100%;
}

body {
  background: var(--paper);
  color: var(--ink);
  font-family: "Manrope", "Avenir Next", "Segoe UI", sans-serif;
  transition: background .45s ease, color .45s ease;
}

.poster {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  padding: clamp(22px, 5vw, 46px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 28px;
  overflow: hidden;
}

.poster::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background-image: radial-gradient(
    color-mix(in srgb, var(--ink) 16%, transparent) 1px,
    transparent 1px
  );
  background-size: 18px 18px;
  mask-image: linear-gradient(145deg, black, transparent 62%);
}

.poster__top,
.poster__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.poster__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .14em;
  text-transform: uppercase;
}

.poster__eyebrow i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--pop);
}

.poster__tag {
  padding: 6px 11px;
  border: 1px solid color-mix(in srgb, var(--ink) 22%, transparent);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}

.poster__copy {
  position: relative;
  z-index: 1;
}

h1 {
  margin: 0 0 16px;
  max-width: 9ch;
  font-size: clamp(2.5rem, 7.5vw, 3.35rem);
  line-height: .95;
  letter-spacing: -.055em;
  font-weight: 800;
}

h1 em {
  font-family: Georgia, "Times New Roman", serif;
  font-weight: 400;
  letter-spacing: -.035em;
  color: var(--pop);
  transition: color .45s ease;
}

.poster__copy p {
  margin: 0;
  max-width: 15rem;
  font-size: 14px;
  line-height: 1.6;
  color: color-mix(in srgb, var(--ink) 72%, transparent);
}

.poster__foot {
  position: relative;
  z-index: 2;
}

button {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 13px 18px;
  border: 0;
  border-radius: 999px;
  background: var(--ink);
  color: var(--paper);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: transform .2s ease, background .45s ease, color .45s ease;
}

button:hover { transform: translateY(-2px); }
button:active { transform: translateY(0) scale(.98); }
button span { color: var(--pop); }

#count {
  font-family: ui-monospace, "SFMono-Regular", Menlo, monospace;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .04em;
  text-transform: uppercase;
  opacity: .62;
}

.orb {
  position: absolute;
  z-index: 0;
  top: 28%;
  right: clamp(18px, 6vw, 44px);
  width: clamp(170px, 42vw, 250px);
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    radial-gradient(circle at 30% 26%, #fff7df 0 4%, transparent 25%),
    radial-gradient(
      circle at 40% 36%,
      var(--soft),
      var(--pop) 64%,
      color-mix(in srgb, var(--pop) 58%, #1d1e1a) 100%
    );
  box-shadow: 0 26px 60px -24px color-mix(in srgb, var(--pop) 65%, transparent);
  transition: transform .7s cubic-bezier(.2, .8, .2, 1), background .45s ease;
}

.orb::before,
.orb::after {
  content: "";
  position: absolute;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--ink) 22%, transparent);
}

.orb::before { inset: 14%; }
.orb::after { inset: 30%; border-style: dashed; }

.orb.is-spinning { transform: rotate(28deg) scale(1.07); }

.orb__shine {
  position: absolute;
  left: 21%;
  top: 17%;
  width: 16%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: rgba(255, 255, 255, .5);
  filter: blur(2px);
}

@media (max-height: 480px) {
  .poster { gap: 16px; padding: 18px 20px; }
  h1 { margin-bottom: 8px; font-size: 2rem; }
  .poster__copy p { max-width: 13rem; font-size: 12px; line-height: 1.45; }
  .orb { top: 30%; right: 18px; width: 140px; }
  button { padding: 10px 14px; font-size: 12px; }
}

@media (max-width: 480px) and (max-height: 280px) {
  .poster { gap: 12px; padding: 16px; }
  .poster__eyebrow { font-size: 10px; }
  .poster__tag { padding: 4px 9px; font-size: 10px; }
  h1 { margin-bottom: 0; max-width: none; font-size: 1.5rem; line-height: .95; }
  .poster__copy p { display: none; }
  .orb { top: 22%; right: 14px; width: 112px; }
  button { padding: 9px 13px; font-size: 11.5px; }
  #count { font-size: 9.5px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; }
}`;

const WELCOME_JS = `const moods = [
  { name: 'Citrus', paper: '#f4ecd9', ink: '#1d1e1a', pop: '#ff6a3d', soft: '#ffc56e' },
  { name: 'Tide', paper: '#e6efe9', ink: '#12241f', pop: '#0f9078', soft: '#8fdcc9' },
  { name: 'Dusk', paper: '#221f2d', ink: '#f6efe6', pop: '#ff8a5c', soft: '#ffc38b' },
  { name: 'Lilac', paper: '#eee7f6', ink: '#241c33', pop: '#7a52d6', soft: '#c7b3ff' },
];

const root = document.documentElement;
const orb = document.querySelector('.orb');
const spark = document.getElementById('spark');
const countLabel = document.getElementById('count');
const moodLabel = document.getElementById('mood');

let index = 0;
let clicks = 0;

spark.addEventListener('click', () => {
  clicks += 1;
  index = (index + 1) % moods.length;
  const mood = moods[index];

  root.style.setProperty('--paper', mood.paper);
  root.style.setProperty('--ink', mood.ink);
  root.style.setProperty('--pop', mood.pop);
  root.style.setProperty('--soft', mood.soft);
  moodLabel.textContent = mood.name;
  countLabel.textContent = clicks === 1 ? '1 click' : clicks + ' clicks';

  orb.classList.remove('is-spinning');
  void orb.offsetWidth;
  orb.classList.add('is-spinning');
  setTimeout(() => orb.classList.remove('is-spinning'), 700);
});

console.log('Welcome to Penlab. Edit the HTML, CSS or JS and watch this refresh.');`;

export const STARTER_PEN: PenSnapshot = {
  name: 'Welcome to Penlab',
  html: WELCOME_HTML,
  css: WELCOME_CSS,
  js: WELCOME_JS,
  htmlLang: 'html',
  cssLang: 'css',
  jsLang: 'javascript',
  libraries: [],
  customLinks: [],
};

export function createBlankPen(): PenSnapshot {
  return {
    name: 'Untitled pen',
    html: '',
    css: '',
    js: '',
    htmlLang: 'html',
    cssLang: 'css',
    jsLang: 'javascript',
    libraries: [],
    customLinks: [],
  };
}
