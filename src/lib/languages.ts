import type {
  AnyLanguage,
  CssLanguage,
  EditorPane,
  HtmlLanguage,
  JsLanguage,
} from './types';

export interface LanguageOption<T extends string = string> {
  value: T;
  label: string;
  placeholder: string;
}

export const PANE_ORDER: EditorPane[] = ['html', 'css', 'js'];

export const PANE_LABELS: Record<EditorPane, string> = {
  html: 'HTML',
  css: 'CSS',
  js: 'JS',
};

export const HTML_LANGUAGES: LanguageOption<HtmlLanguage>[] = [
  { value: 'html', label: 'HTML', placeholder: 'Start writing HTML…' },
  { value: 'markdown', label: 'Markdown', placeholder: 'Write Markdown here…' },
  { value: 'pug', label: 'Pug', placeholder: 'Write Pug here…' },
];

export const CSS_LANGUAGES: LanguageOption<CssLanguage>[] = [
  { value: 'css', label: 'CSS', placeholder: 'Style your page with CSS…' },
  { value: 'scss', label: 'SCSS', placeholder: 'Write SCSS here…' },
  { value: 'less', label: 'LESS', placeholder: 'Write LESS here…' },
  { value: 'stylus', label: 'Stylus', placeholder: 'Write Stylus here…' },
];

export const JS_LANGUAGES: LanguageOption<JsLanguage>[] = [
  { value: 'javascript', label: 'JavaScript', placeholder: 'Write JavaScript here…' },
  { value: 'typescript', label: 'TypeScript', placeholder: 'Write TypeScript here…' },
  { value: 'babel', label: 'Babel', placeholder: 'Write JSX here…' },
  { value: 'coffeescript', label: 'CoffeeScript', placeholder: 'Write CoffeeScript here…' },
];

export function optionsForPane(pane: EditorPane): LanguageOption[] {
  if (pane === 'html') return HTML_LANGUAGES;
  if (pane === 'css') return CSS_LANGUAGES;
  return JS_LANGUAGES;
}

export function languageLabel(pane: EditorPane, language: AnyLanguage): string {
  return optionsForPane(pane).find((option) => option.value === language)?.label ?? '';
}

export function placeholderFor(pane: EditorPane, language: AnyLanguage): string {
  return (
    optionsForPane(pane).find((option) => option.value === language)?.placeholder ?? ''
  );
}

export function isHtmlLanguage(value: unknown): value is HtmlLanguage {
  return HTML_LANGUAGES.some((option) => option.value === value);
}

export function isCssLanguage(value: unknown): value is CssLanguage {
  return CSS_LANGUAGES.some((option) => option.value === value);
}

export function isJsLanguage(value: unknown): value is JsLanguage {
  return JS_LANGUAGES.some((option) => option.value === value);
}
