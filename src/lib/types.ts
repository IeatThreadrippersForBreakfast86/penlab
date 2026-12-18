export type EditorPane = 'html' | 'css' | 'js';
export type HtmlLanguage = 'html' | 'markdown' | 'pug';
export type CssLanguage = 'css' | 'scss' | 'less' | 'stylus';
export type JsLanguage = 'javascript' | 'typescript' | 'babel' | 'coffeescript';
export type AnyLanguage = HtmlLanguage | CssLanguage | JsLanguage;

export type Layout = 'columns' | 'stacked' | 'tabs';
export type Theme = 'light' | 'dark';
export type LinkKind = 'js' | 'css';

export interface CustomLink {
  id: string;
  url: string;
  kind: LinkKind;
}

export interface PenSnapshot {
  name: string;
  html: string;
  css: string;
  js: string;
  htmlLang: HtmlLanguage;
  cssLang: CssLanguage;
  jsLang: JsLanguage;
  libraries: string[];
  customLinks: CustomLink[];
}

export interface SavedPen extends PenSnapshot {
  id: string;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  theme: Theme;
  layout: Layout;
  fontSize: number;
}

export type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

export interface LogEntry {
  id: string;
  level: LogLevel | 'compile';
  source: string;
  text: string;
  time: number;
}

export interface CompileIssue {
  pane: EditorPane;
  source: string;
  message: string;
}

export type ModalKind = 'libraries' | 'pens' | 'share' | null;
export type PreviewStatus = 'idle' | 'updating' | 'live' | 'paused';
export type ToastTone = 'default' | 'success' | 'error';
