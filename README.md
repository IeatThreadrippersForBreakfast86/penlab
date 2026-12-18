# Penlab

**Write. Run. Share.** Penlab is a simple, original CodePen-style playground in one page. Write HTML, CSS and JavaScript in three editors, watch the preview update as you type, and share a pen with one link. No account or server is needed.

Live site: [IeatThreadrippersForBreakfast86.github.io/penlab](https://IeatThreadrippersForBreakfast86.github.io/penlab/)

## Features

- **Three editors, one preview.** CodeMirror 6 editors for HTML, CSS and JavaScript sit beside a live preview. The preview refreshes about 0.4 seconds after typing stops.
- **Console panel.** Shows `console.log`, `info`, `warn` and `error` output, runtime errors, network script errors and compiler messages. It has a Clear button and an error/warning count.
- **Languages for each pane.** Pick the language in the header of each pane; Penlab compiles it in your browser.

  | Pane | Languages |
  | --- | --- |
  | HTML | HTML, Markdown, Pug |
  | CSS | CSS, SCSS, LESS, Stylus |
  | JS | JavaScript, TypeScript, Babel (JSX), CoffeeScript |

- **Libraries by CDN.** Search a list of common libraries and add them to the pen: React 18.3.1, Vue 3.5.13, Bootstrap 5.3.3, Tailwind CSS 3.4.16 (Play CDN), jQuery 3.7.1, Three.js 0.160.0, GSAP 3.12.5, D3.js 7.9.0, Chart.js 4.4.7, Lodash 4.17.21, Alpine.js 3.14.8 and Font Awesome 6.7.2. You can also add your own HTTPS CSS or JS link. Selected libraries load in the preview and in the downloaded HTML file. Library scripts load after your HTML and before your own JavaScript, so libraries that need the page body (such as Alpine.js) start cleanly.
- **Layouts and views.** Choose Columns, Stacked or Tabs at widths of 1100 px or more. Smaller screens switch to tabs automatically. Other controls: light and dark themes, editor font size from 11 to 22 px, and fullscreen preview (`Esc` exits, even while the preview has focus).
- **Saved pens.** Save names a pen and stores it in `localStorage` under `penlab.pens.v1`. Later edits save on their own after a short pause. Pens lists saved work and lets you open, create or delete a pen. `Ctrl/Cmd+S` also saves. If you have unsaved work, Penlab asks before New, Open or a share link replaces it. Penlab keeps up to 100 saved pens.
- **Share link.** Share opens a dialog with a link that carries the whole pen in the URL hash after `#pen=`. Copy the link and send it anywhere. The receiver gets a draft copy they can edit and save. Nothing is uploaded to a server.
- **Copy and download.** Copy all three panes to the clipboard from the copy button in the top bar. Each pane also has its own copy button. Download writes one `.html` file with your compiled CSS and JavaScript, the library CDN tags and the page title.
- **Responsive.** The workspace fits screens from 320 px wide. Tested at 1440, 1024, 768, 390 and 320 px.

## Run locally

You need Node.js 20.19 or newer (or 22.12 or newer). Penlab is tested on Node 24.

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # type-check and build to dist/
npm run preview  # serve the built site at http://localhost:4173
```

`vite.config.ts` sets `base: './'`, so the built site works at a domain root or in a subfolder such as GitHub Pages.

## Languages and compilers

Penlab has no backend. The compilers load on demand from public CDNs the first time you pick a language, then stay in memory for the session.

| Language | Compiler | Version | Source |
| --- | --- | --- | --- |
| Markdown | Marked | 15.0.12 | `cdn.jsdelivr.net` |
| Pug | Pug browser bundle | current bundle | `pugjs.org/js/pug.js` |
| SCSS | Dart Sass compiled to JS | 1.83.4 | `cdn.jsdelivr.net` ES module |
| LESS | Less.js | 4.2.2 | `cdn.jsdelivr.net` |
| Stylus | stylus-lang-bundle | 0.64.0 | `cdn.jsdelivr.net` |
| TypeScript | TypeScript | 5.7.3 | `cdn.jsdelivr.net` |
| Babel | `@babel/standalone` | 7.26.4 | `cdn.jsdelivr.net` |
| CoffeeScript | CoffeeScript browser compiler | 2.7.0 | `cdn.jsdelivr.net` ES module |

Notes:

- **TypeScript is transpiled, not type-checked.** Errors reported by the transpiler appear in the console and pause the preview.
- **Babel uses the classic JSX runtime.** JSX becomes `React.createElement(...)`, so select the React library when you write React JSX.
- **Preview JavaScript runs as a classic script.** Use the globals that libraries provide, such as `React`, `ReactDOM`, `Vue`, `jQuery` or `THREE`. Import and export statements are not module-loaded.
- **Compile errors pause the preview.** The last good preview stays on screen behind a short error message, and the full message appears in the console. Runtime errors do not pause the preview; they appear in the console and the status changes to Error.

## How the preview and sharing work

- **Sandboxed preview.** Each run builds a fresh `srcdoc` document and loads it in an iframe with `sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock"`. The iframe does not get `allow-same-origin`, so pen code cannot read the Penlab page, its cookies or its `localStorage`. A fresh iframe also means old timers, globals and event listeners do not leak from one run to the next.
- **Console bridge.** The preview sends log lines and errors to the app with `postMessage`. Messages carry the preview run ID and are only accepted from the current preview iframe. Text is clipped and nested values are summarized to keep the panel fast.
- **Share format.** Share encodes a compact JSON object as UTF-8 and then Base64URL (no padding): `{v, n, a, b, c, al, bl, cl, l, x}` for version, name, HTML, CSS, JS, language choices, library IDs and custom links. The app reads `#pen=` on load and also on `hashchange`, then removes the hash from the address bar. All fields are checked and cleaned before use. Unknown version numbers and broken payloads show a short error toast.
- **Storage keys.** Saved pens live in `penlab.pens.v1`. Settings (theme, layout, font size) live in `penlab.settings.v1`. Both are plain browser storage for this site only.

## Limits and notes

- **An internet connection is needed for compilers and libraries.** Plain HTML, CSS and JavaScript work offline once the app is loaded. Compiler and library files come from CDNs listed above.
- **Pens stay on this browser and device.** Clearing site data removes saved pens. Use Share to move a pen to another browser or person. Shared links open a draft copy, not the sender's saved copy.
- **Share links can get long.** The whole pen sits in the URL fragment. Very large pens can pass common URL length limits in browsers, chat apps or email. The Share dialog shows the link length.
- **Preview storage is blocked by the sandbox.** Code inside the preview cannot use `localStorage`, cookies or same-origin parent access. This is deliberate, because a shared link can contain any JavaScript.
- **Tailwind uses the Play CDN.** It compiles classes in the browser and is meant for development. It prints a small production warning in the console. That is expected here.
- **Downloads are built from compiled code.** Download exports the current compiled HTML, CSS and JS plus the library `<link>` and `<script>` tags. It does not include the Penlab interface or the console bridge.

## Project layout

```text
.github/workflows/deploy.yml   Build and deploy to GitHub Pages on push to main
index.html                     Page shell, meta tags, early theme setup
public/favicon.svg             App icon
src/
  main.tsx                     React entry point
  App.tsx                      State, compile scheduling, preview bridge, save, share, copy, download
  index.css                    Imports the style modules
  data/
    libraries.ts               Pinned CDN library catalog and asset resolver
    templates.ts               Welcome pen and blank pen
  lib/
    types.ts                   Shared types
    languages.ts               Language lists, labels, CodeMirror setup helpers
    compile.ts                 CDN compiler loaders, asset tags, preview document, console bridge, export HTML
    pen.ts                     Storage, settings, share encode/decode, helpers
    browser.ts                 Clipboard and download helpers
  components/
    TopBar.tsx, WorkBar.tsx    Name field, actions, layout/theme/font controls
    EditorsRegion.tsx          Pane headers, language pickers, tabs
    CodeEditor.tsx             CodeMirror wrapper with language/theme/font compartments
    PreviewPane.tsx            Preview iframe, status, overlay, console, fullscreen
    LibraryDialog.tsx          Search, select libraries, custom links
    PensDialog.tsx             Saved pens list, open, delete, new
    ShareDialog.tsx            Share URL and copy link
    Modal.tsx, Toast.tsx, BrandMark.tsx
  styles/
    tokens.css, topbar.css, workspace.css, modals.css, responsive.css
```

## Deployment

The site is static and builds to `dist/`.

- **GitHub Pages.** The workflow in `.github/workflows/deploy.yml` runs on every push to `main`. It installs with `npm ci`, runs `npm run build`, and deploys `dist/` with GitHub Pages Actions. The repository Pages source must be set to **GitHub Actions**.
- **Any static host.** Run `npm run build` and upload the contents of `dist/`. All asset paths are relative.

Built by Penlab for Matthew Kemner ([IeatThreadrippersForBreakfast86](https://github.com/IeatThreadrippersForBreakfast86)).
