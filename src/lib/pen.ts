import { LIBRARIES } from '../data/libraries';
import { isCssLanguage, isHtmlLanguage, isJsLanguage } from './languages';
import type {
  CustomLink,
  LinkKind,
  PenSnapshot,
  SavedPen,
  Settings,
} from './types';

const PENS_KEY = 'penlab.pens.v1';
const SETTINGS_KEY = 'penlab.settings.v1';
const SHARE_PREFIX = '#pen=';
export const MAX_SAVED_PENS = 100;
export const MAX_CUSTOM_LINKS = 20;
const LIBRARY_IDS = new Set(LIBRARIES.map((library) => library.id));

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  layout: 'columns',
  fontSize: 13,
};

export function makeId(prefix: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch {
    // Fall through to the time-based id.
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeHttpsUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    return url.href;
  } catch {
    return null;
  }
}

function cleanCustomLinks(raw: unknown): CustomLink[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const links: CustomLink[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const source = item as Record<string, unknown>;
    const url = typeof source.url === 'string' ? normalizeHttpsUrl(source.url) : null;
    const kind: LinkKind | null =
      source.kind === 'css' ? 'css' : source.kind === 'js' ? 'js' : null;
    const key = url ? `${kind}:${url}` : '';
    if (!url || !kind || seen.has(key)) continue;
    seen.add(key);
    links.push({
      id: typeof source.id === 'string' && source.id ? source.id.slice(0, 80) : makeId('link'),
      url,
      kind,
    });
    if (links.length >= MAX_CUSTOM_LINKS) break;
  }

  return links;
}

function cleanLibraries(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && LIBRARY_IDS.has(item) && !result.includes(item)) {
      result.push(item);
    }
  }
  return result;
}

function sanitizeSnapshot(raw: unknown): PenSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Record<string, unknown>;
  const rawName = typeof source.name === 'string' ? source.name.trim() : '';

  return {
    name: (rawName || 'Untitled pen').slice(0, 80),
    html: typeof source.html === 'string' ? source.html : '',
    css: typeof source.css === 'string' ? source.css : '',
    js: typeof source.js === 'string' ? source.js : '',
    htmlLang: isHtmlLanguage(source.htmlLang) ? source.htmlLang : 'html',
    cssLang: isCssLanguage(source.cssLang) ? source.cssLang : 'css',
    jsLang: isJsLanguage(source.jsLang) ? source.jsLang : 'javascript',
    libraries: cleanLibraries(source.libraries),
    customLinks: cleanCustomLinks(source.customLinks),
  };
}

function sanitizeSavedPen(raw: unknown): SavedPen | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Record<string, unknown>;
  const id = typeof source.id === 'string' ? source.id : '';
  if (!id) return null;
  const snapshot = sanitizeSnapshot(source);
  if (!snapshot) return null;
  const now = Date.now();
  const createdAt =
    typeof source.createdAt === 'number' && Number.isFinite(source.createdAt)
      ? source.createdAt
      : now;
  const updatedAt =
    typeof source.updatedAt === 'number' && Number.isFinite(source.updatedAt)
      ? source.updatedAt
      : createdAt;

  return { ...snapshot, id, createdAt, updatedAt };
}

export function loadPens(): SavedPen[] {
  try {
    const raw = window.localStorage.getItem(PENS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeSavedPen)
      .filter((pen): pen is SavedPen => pen !== null)
      .slice(0, MAX_SAVED_PENS);
  } catch {
    return [];
  }
}

export function persistPens(pens: SavedPen[]): boolean {
  try {
    window.localStorage.setItem(PENS_KEY, JSON.stringify(pens.slice(0, MAX_SAVED_PENS)));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };
    const source = parsed as Record<string, unknown>;
    const fontSize =
      typeof source.fontSize === 'number' && Number.isFinite(source.fontSize)
        ? Math.min(22, Math.max(11, Math.round(source.fontSize)))
        : DEFAULT_SETTINGS.fontSize;
    return {
      theme: source.theme === 'dark' ? 'dark' : 'light',
      layout:
        source.layout === 'stacked' || source.layout === 'tabs'
          ? source.layout
          : 'columns',
      fontSize,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function persistSettings(settings: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Settings simply fall back to defaults when storage is unavailable.
  }
}

export function penSignature(pen: PenSnapshot): string {
  return JSON.stringify([
    pen.name.trim(),
    pen.html,
    pen.css,
    pen.js,
    pen.htmlLang,
    pen.cssLang,
    pen.jsLang,
    pen.libraries,
    pen.customLinks.map((link) => [link.url, link.kind]),
  ]);
}

export function snapshotOf(pen: SavedPen): PenSnapshot {
  return {
    name: pen.name,
    html: pen.html,
    css: pen.css,
    js: pen.js,
    htmlLang: pen.htmlLang,
    cssLang: pen.cssLang,
    jsLang: pen.jsLang,
    libraries: [...pen.libraries],
    customLinks: pen.customLinks.map((link) => ({ ...link })),
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const withPadding = padded + '='.repeat((4 - (padded.length % 4)) % 4);
  const binary = atob(withPadding);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function encodePen(pen: PenSnapshot): string {
  const payload = {
    v: 1,
    n: pen.name.trim() || 'Untitled pen',
    a: pen.html,
    b: pen.css,
    c: pen.js,
    al: pen.htmlLang,
    bl: pen.cssLang,
    cl: pen.jsLang,
    l: pen.libraries,
    x: pen.customLinks.map((link) => ({ u: link.url, k: link.kind })),
  };
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

export function decodePen(encoded: string): PenSnapshot | null {
  if (!encoded) return null;
  try {
    const bytes = base64UrlToBytes(encoded);
    const parsed: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!parsed || typeof parsed !== 'object') return null;
    const source = parsed as Record<string, unknown>;
    if (source.v !== 1) return null;
    if (
      typeof source.a !== 'string' ||
      typeof source.b !== 'string' ||
      typeof source.c !== 'string'
    ) {
      return null;
    }

    const rawLinks = Array.isArray(source.x)
      ? source.x.map((item) => {
          if (!item || typeof item !== 'object') return null;
          const link = item as Record<string, unknown>;
          return { url: typeof link.u === 'string' ? link.u : '', kind: link.k };
        })
      : [];

    return {
      name:
        (typeof source.n === 'string' && source.n.trim()
          ? source.n.trim()
          : 'Shared pen'
        ).slice(0, 80),
      html: source.a,
      css: source.b,
      js: source.c,
      htmlLang: isHtmlLanguage(source.al) ? source.al : 'html',
      cssLang: isCssLanguage(source.bl) ? source.bl : 'css',
      jsLang: isJsLanguage(source.cl) ? source.cl : 'javascript',
      libraries: cleanLibraries(source.l),
      customLinks: cleanCustomLinks(rawLinks),
    };
  } catch {
    return null;
  }
}

export function readShareHash(hash: string): PenSnapshot | null {
  if (!hash.startsWith(SHARE_PREFIX)) return null;
  return decodePen(hash.slice(SHARE_PREFIX.length));
}

export function buildShareUrl(pen: PenSnapshot): string {
  return `${window.location.origin}${window.location.pathname}#pen=${encodePen(pen)}`;
}

export function clearAddressHash(): void {
  try {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  } catch {
    // History can be restricted in embedded views; the pen still works.
  }
}

export function slugify(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'penlab-pen';
}

export function formatRelative(timestamp: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function countLines(text: string): number {
  if (!text) return 0;
  return text.split(/\r\n|\r|\n/).length;
}
