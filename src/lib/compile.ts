import { resolveLibraryAssets } from '../data/libraries';
import { PANE_ORDER, languageLabel } from './languages';
import type { CompileIssue, EditorPane, PenSnapshot } from './types';

const MARKED_URL = 'https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js';
const PUG_URL = 'https://pugjs.org/js/pug.js';
const SASS_URL = 'https://cdn.jsdelivr.net/npm/sass@1.83.4/+esm';
const LESS_URL = 'https://cdn.jsdelivr.net/npm/less@4.2.2/dist/less.min.js';
const STYLUS_URL =
  'https://cdn.jsdelivr.net/npm/stylus-lang-bundle@0.64.0/dist/stylus-renderer.min.js';
const TS_URL = 'https://cdn.jsdelivr.net/npm/typescript@5.7.3/lib/typescript.js';
const BABEL_URL = 'https://cdn.jsdelivr.net/npm/@babel/standalone@7.26.4/babel.min.js';
const COFFEE_URL =
  'https://cdn.jsdelivr.net/npm/coffeescript@2.7.0/lib/coffeescript-browser-compiler-modern/coffeescript.js';

export interface CompileResult {
  html: string;
  css: string;
  js: string;
  issues: CompileIssue[];
}

interface SassModule {
  compileString: (
    source: string,
    options?: Record<string, unknown>,
  ) => { css: string };
}

interface CoffeeModule {
  compile: (source: string, options?: Record<string, unknown>) => string;
}

interface TsDiagnostic {
  category: number;
  messageText: unknown;
  start?: number;
  file?: {
    getLineAndCharacterOfPosition: (position: number) => {
      line: number;
      character: number;
    };
  };
}

interface TsApi {
  ScriptTarget: { ES2020: number };
  ModuleKind: { None: number };
  JsxEmit: { React: number };
  DiagnosticCategory: { Error: number };
  transpileModule: (
    source: string,
    options: Record<string, unknown>,
  ) => { outputText?: string; diagnostics?: TsDiagnostic[] };
  flattenDiagnosticMessageText: (message: unknown, newLine: string) => string;
}

interface CompilerWindow extends Window {
  marked?: {
    parse?: (source: string, options?: Record<string, unknown>) => string | Promise<string>;
  };
  require?: (id: string) => unknown;
  less?: {
    render: (
      source: string,
      options?: Record<string, unknown>,
    ) => Promise<{ css: string }>;
  };
  StylusRenderer?: new (source: string) => { render: () => string };
  ts?: TsApi;
  Babel?: {
    transform: (
      source: string,
      options?: Record<string, unknown>,
    ) => { code?: string | null };
  };
  CoffeeScript?: CoffeeModule;
}

const compilerWindow = window as unknown as CompilerWindow;
const scriptPromises = new Map<string, Promise<void>>();
let sassPromise: Promise<SassModule> | null = null;
let coffeePromise: Promise<CoffeeModule> | null = null;

function scriptLoadError(label: string): Error {
  return new Error(
    `Could not load the ${label} compiler. Check your connection and try again.`,
  );
}

function loadScript(url: string, label: string): Promise<void> {
  const existing = scriptPromises.get(url);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    script.dataset.penlabCompiler = label;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      scriptPromises.delete(url);
      reject(scriptLoadError(label));
    };
    document.head.appendChild(script);
  });

  scriptPromises.set(url, promise);
  return promise;
}

function loadModuleErrorMessage(error: unknown, label: string): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.startsWith('Could not load')) return message;
  if (message.includes('Failed to fetch') || message.includes('Importing a module script failed')) {
    return scriptLoadError(label).message;
  }
  return message;
}

function loadSass(): Promise<SassModule> {
  if (sassPromise) return sassPromise;
  const url: string = SASS_URL;
  sassPromise = import(/* @vite-ignore */ url)
    .then((module: unknown) => {
      const record = module as Record<string, unknown>;
      const candidate =
        typeof record.compileString === 'function'
          ? record
          : (record.default as Record<string, unknown> | undefined);
      if (!candidate || typeof candidate.compileString !== 'function') {
        throw new Error('The SCSS compiler did not start correctly.');
      }
      return candidate as unknown as SassModule;
    })
    .catch((error: unknown) => {
      sassPromise = null;
      throw new Error(loadModuleErrorMessage(error, 'SCSS'));
    });
  return sassPromise;
}

function loadCoffee(): Promise<CoffeeModule> {
  if (coffeePromise) return coffeePromise;
  const url: string = COFFEE_URL;
  coffeePromise = import(/* @vite-ignore */ url)
    .then((module: unknown) => {
      const record = module as Record<string, unknown>;
      const candidate =
        typeof record.compile === 'function'
          ? record
          : (record.default as Record<string, unknown> | undefined);
      if (!candidate || typeof candidate.compile !== 'function') {
        throw new Error('The CoffeeScript compiler did not start correctly.');
      }
      return candidate as unknown as CoffeeModule;
    })
    .catch((error: unknown) => {
      coffeePromise = null;
      throw new Error(loadModuleErrorMessage(error, 'CoffeeScript'));
    });
  return coffeePromise;
}

async function compileMarkup(source: string, language: PenSnapshot['htmlLang']): Promise<string> {
  if (!source.trim()) return '';
  if (language === 'html') return source;

  if (language === 'markdown') {
    await loadScript(MARKED_URL, 'Markdown');
    const marked = compilerWindow.marked;
    if (!marked || typeof marked.parse !== 'function') {
      throw new Error('The Markdown compiler did not start correctly.');
    }
    const output = await marked.parse(source, { gfm: true, breaks: false });
    return String(output);
  }

  await loadScript(PUG_URL, 'Pug');
  const requireFn = compilerWindow.require;
  if (typeof requireFn !== 'function') {
    throw new Error('The Pug compiler did not start correctly.');
  }
  const pug = requireFn('pug') as
    | { render?: (input: string, options?: Record<string, unknown>) => string }
    | undefined;
  if (!pug || typeof pug.render !== 'function') {
    throw new Error('The Pug compiler did not start correctly.');
  }
  return String(pug.render(source, { pretty: true, filename: 'template.pug' }));
}

async function compileStyles(source: string, language: PenSnapshot['cssLang']): Promise<string> {
  if (!source.trim()) return '';
  if (language === 'css') return source;

  if (language === 'scss') {
    const sass = await loadSass();
    const result = sass.compileString(source, {
      style: 'expanded',
      logger: {
        warn: () => undefined,
        debug: () => undefined,
      },
    });
    return String(result.css);
  }

  if (language === 'less') {
    await loadScript(LESS_URL, 'LESS');
    const less = compilerWindow.less;
    if (!less || typeof less.render !== 'function') {
      throw new Error('The LESS compiler did not start correctly.');
    }
    const output = await less.render(source, {
      filename: 'style.less',
      javascriptEnabled: true,
    });
    return String(output.css);
  }

  await loadScript(STYLUS_URL, 'Stylus');
  const StylusRenderer = compilerWindow.StylusRenderer;
  if (typeof StylusRenderer !== 'function') {
    throw new Error('The Stylus compiler did not start correctly.');
  }
  return String(new StylusRenderer(source).render());
}

async function compileScript(source: string, language: PenSnapshot['jsLang']): Promise<string> {
  if (!source.trim()) return '';
  if (language === 'javascript') return source;

  if (language === 'coffeescript') {
    const coffee = await loadCoffee();
    return String(coffee.compile(source, { bare: true, filename: 'script.coffee' }));
  }

  if (language === 'babel') {
    await loadScript(BABEL_URL, 'Babel');
    const babel = compilerWindow.Babel;
    if (!babel || typeof babel.transform !== 'function') {
      throw new Error('The Babel compiler did not start correctly.');
    }
    const output = babel.transform(source, {
      presets: [['react', { runtime: 'classic' }]],
      sourceType: 'script',
      filename: 'script.jsx',
      compact: false,
      comments: true,
    });
    return String(output.code ?? '');
  }

  await loadScript(TS_URL, 'TypeScript');
  const ts = compilerWindow.ts;
  if (!ts || typeof ts.transpileModule !== 'function') {
    throw new Error('The TypeScript compiler did not start correctly.');
  }
  const output = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.None,
      jsx: ts.JsxEmit.React,
    },
    fileName: 'script.tsx',
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics ?? []).filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );
  if (errors.length > 0) {
    const first = errors[0];
    let message = ts.flattenDiagnosticMessageText(first.messageText, ' ');
    if (first.file && typeof first.start === 'number') {
      const position = first.file.getLineAndCharacterOfPosition(first.start);
      message += ` (line ${position.line + 1}, column ${position.character + 1})`;
    }
    if (errors.length > 1) message += ` (+${errors.length - 1} more)`;
    throw new Error(message);
  }
  return String(output.outputText ?? '');
}

function cleanError(error: unknown): string {
  let message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Something went wrong while compiling.';
  message = message.replace(/^Error:\s*/, '').trim();
  if (!message) message = 'Something went wrong while compiling.';
  return message.length > 1800 ? `${message.slice(0, 1800)}…` : message;
}

export async function compilePen(pen: PenSnapshot): Promise<CompileResult> {
  const issues: CompileIssue[] = [];

  const attempt = async (pane: EditorPane, task: () => Promise<string>): Promise<string> => {
    try {
      return await task();
    } catch (error) {
      const language =
        pane === 'html' ? pen.htmlLang : pane === 'css' ? pen.cssLang : pen.jsLang;
      issues.push({
        pane,
        source: languageLabel(pane, language),
        message: cleanError(error),
      });
      return '';
    }
  };

  const [html, css, js] = await Promise.all([
    attempt('html', () => compileMarkup(pen.html, pen.htmlLang)),
    attempt('css', () => compileStyles(pen.css, pen.cssLang)),
    attempt('js', () => compileScript(pen.js, pen.jsLang)),
  ]);

  issues.sort((a, b) => PANE_ORDER.indexOf(a.pane) - PANE_ORDER.indexOf(b.pane));
  return { html, css, js, issues };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

function escapeInlineStyle(code: string): string {
  return code.replace(/<\/style/gi, '<\\/style');
}

function buildAssetTags(
  cssUrls: string[],
  jsUrls: string[],
): { cssTags: string[]; jsTags: string[] } {
  return {
    cssTags: cssUrls.map(
      (href) => `<link rel="stylesheet" href="${escapeHtml(href)}">`,
    ),
    jsTags: jsUrls.map((src) => {
      // jsDelivr sends CORS headers, so anonymous loading gives clearer runtime errors.
      const crossOrigin = src.startsWith('https://cdn.jsdelivr.net/') ? ' crossorigin="anonymous"' : '';
      return `<script src="${escapeHtml(src)}"${crossOrigin}></script>`;
    }),
  };
}

function installPreviewBridge(runId: string): void {
  const c = console as unknown as Record<string, (...args: unknown[]) => void>;

  function send(type: string, payload?: Record<string, unknown>): void {
    try {
      const message: Record<string, unknown> = {
        source: 'penlab-preview',
        runId,
        type,
      };
      if (payload) {
        Object.keys(payload).forEach((key) => {
          message[key] = payload[key];
        });
      }
      parent.postMessage(message, '*');
    } catch {
      // The preview can keep running even if messaging is blocked.
    }
  }

  function clip(value: string, limit: number): string {
    return value.length > limit ? `${value.slice(0, limit)}…` : value;
  }

  function format(value: unknown, depth: number, seen: unknown[], nested: boolean): string {
    if (value === null) return 'null';
    const type = typeof value;
    if (type === 'undefined') return 'undefined';
    if (type === 'string') {
      const text = value as string;
      return nested
        ? `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`
        : text;
    }
    if (type === 'number') return Object.is(value, -0) ? '-0' : String(value);
    if (type === 'bigint') return `${String(value)}n`;
    if (type === 'boolean') return String(value);
    if (type === 'symbol') return String(value);
    if (type === 'function') {
      const fn = value as { name?: string };
      return `[Function ${fn.name || 'anonymous'}]`;
    }
    if (value instanceof Error) {
      return value.stack ? clip(String(value.stack), 1500) : `${value.name}: ${value.message}`;
    }
    if (typeof Element !== 'undefined' && value instanceof Element) {
      let selector = value.tagName.toLowerCase();
      if (value.id) selector += `#${value.id}`;
      if (typeof value.className === 'string' && value.className.trim()) {
        selector += `.${value.className.trim().split(/\s+/).join('.')}`;
      }
      return `<${selector}>`;
    }
    if (typeof Node !== 'undefined' && value instanceof Node) return `[${value.nodeName}]`;
    if (depth > 2) return Array.isArray(value) ? '[Array]' : '[Object]';
    if (seen.indexOf(value) !== -1) return '[Circular]';
    const nextSeen = seen.concat([value]);

    if (Array.isArray(value)) {
      const items: string[] = [];
      for (let index = 0; index < Math.min(value.length, 30); index += 1) {
        items.push(format(value[index], depth + 1, nextSeen, true));
      }
      if (value.length > 30) items.push(`… ${value.length - 30} more`);
      return `[${items.join(', ')}]`;
    }
    if (value instanceof Map) {
      const items: string[] = [];
      value.forEach((item, key) => {
        if (items.length < 20) {
          items.push(
            `${format(key, depth + 1, nextSeen, true)} => ${format(item, depth + 1, nextSeen, true)}`,
          );
        }
      });
      return `Map(${value.size}) {${items.join(', ')}}`;
    }
    if (value instanceof Set) {
      const items: string[] = [];
      value.forEach((item) => {
        if (items.length < 20) items.push(format(item, depth + 1, nextSeen, true));
      });
      return `Set(${value.size}) {${items.join(', ')}}`;
    }
    if (value instanceof Date) return value.toISOString();
    if (value instanceof RegExp) return String(value);

    try {
      const record = value as Record<string, unknown>;
      const keys = Object.keys(record);
      const parts: string[] = [];
      for (let index = 0; index < Math.min(keys.length, 30); index += 1) {
        const key = keys[index];
        parts.push(`${key}: ${format(record[key], depth + 1, nextSeen, true)}`);
      }
      if (keys.length > 30) parts.push('…');
      const constructorName =
        record.constructor && (record.constructor as { name?: string }).name;
      const prefix =
        constructorName && constructorName !== 'Object' ? `${constructorName} ` : '';
      return `${prefix}{${parts.join(', ')}}`;
    } catch {
      return '[Unreadable value]';
    }
  }

  const stringify = (value: unknown): string => format(value, 0, [], false);

  ['log', 'info', 'warn', 'error', 'debug'].forEach((level) => {
    const original = c[level];
    c[level] = (...args: unknown[]) => {
      try {
        send('console', {
          level,
          text: clip(args.map(stringify).join(' '), 5000),
        });
      } catch {
        // Logging must never break the pen.
      }
      if (typeof original === 'function') return original.apply(console, args);
      return undefined;
    };
  });

  c.clear = () => {
    send('clear');
  };

  window.addEventListener(
    'error',
    (event: Event) => {
      const errorEvent = event as ErrorEvent & { target?: EventTarget | null };
      const target = errorEvent.target as
        | (EventTarget & { tagName?: string; src?: string; href?: string })
        | null;
      if (target && target !== window && target.tagName) {
        const tag = target.tagName.toLowerCase();
        if (tag === 'script' || tag === 'link') {
          send('console', {
            level: 'error',
            text: `Failed to load ${tag}: ${target.src || target.href || 'unknown address'}`,
          });
          return;
        }
      }
      let message = errorEvent.message || 'Script error';
      if (errorEvent.error && typeof errorEvent.error === 'object') {
        const stack = (errorEvent.error as { stack?: unknown }).stack;
        if (typeof stack === 'string' && stack) message = stack;
      } else if (errorEvent.lineno) {
        message += ` (line ${errorEvent.lineno})`;
      }
      send('console', { level: 'error', text: clip(message, 3000) });
    },
    true,
  );

  window.addEventListener('unhandledrejection', (event: Event) => {
    const rejection = event as PromiseRejectionEvent;
    send('console', {
      level: 'error',
      text: clip(`Unhandled promise rejection: ${stringify(rejection.reason)}`, 3000),
    });
  });

  // Let the app leave fullscreen when Esc is pressed while the preview has focus.
  window.addEventListener(
    'keydown',
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') send('escape');
    },
    true,
  );
}

function bridgeSource(runId: string): string {
  return `(${installPreviewBridge.toString()})(${JSON.stringify(runId)});`;
}

export interface PreviewDocumentInput {
  result: CompileResult;
  libraryIds: string[];
  customLinks: PenSnapshot['customLinks'];
  title: string;
  runId: string;
}

export function buildPreviewDocument({
  result,
  libraryIds,
  customLinks,
  title,
  runId,
}: PreviewDocumentInput): string {
  const { cssUrls, jsUrls } = resolveLibraryAssets(libraryIds, customLinks);
  const { cssTags, jsTags } = buildAssetTags(cssUrls, jsUrls);
  const head: string[] = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    `<script>${bridgeSource(runId)}</script>`,
    ...cssTags,
  ];
  if (result.css.trim()) head.push(`<style>\n${escapeInlineStyle(result.css)}\n</style>`);

  const script = result.js.trim()
    ? `<script>\n${escapeInlineScript(result.js)}\n</script>`
    : '';
  // Library scripts run after the HTML and before the pen's own JavaScript.
  // That keeps DOM-based libraries such as Alpine.js from starting too early.
  const bodyScripts = [...jsTags, ...(script ? [script] : [])].join('\n');

  return `<!doctype html>
<html lang="en">
<head>
${head.join('\n')}
</head>
<body>
${result.html}
${bodyScripts}
</body>
</html>
`;
}

export function buildExportDocument(
  result: CompileResult,
  libraryIds: string[],
  customLinks: PenSnapshot['customLinks'],
  title: string,
): string {
  const { cssUrls, jsUrls } = resolveLibraryAssets(libraryIds, customLinks);
  const { cssTags, jsTags } = buildAssetTags(cssUrls, jsUrls);
  const head: string[] = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    ...cssTags,
  ];
  if (result.css.trim()) head.push(`<style>\n${escapeInlineStyle(result.css)}\n</style>`);

  const script = result.js.trim()
    ? `<script>\n${escapeInlineScript(result.js)}\n</script>`
    : '';
  const bodyScripts = [...jsTags, ...(script ? [script] : [])].join('\n');

  return `<!doctype html>
<!-- Built with Penlab -->
<html lang="en">
<head>
${head.join('\n')}
</head>
<body>
${result.html}
${bodyScripts}
</body>
</html>
`;
}
