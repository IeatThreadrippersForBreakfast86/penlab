import { useEffect, useRef } from 'react';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import {
  EditorView,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  placeholder,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import {
  HighlightStyle,
  StreamLanguage,
  bracketMatching,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { markdown } from '@codemirror/lang-markdown';
import { pug } from '@codemirror/legacy-modes/mode/pug';
import { sass } from '@codemirror/legacy-modes/mode/sass';
import { stylus } from '@codemirror/legacy-modes/mode/stylus';
import { coffeeScript } from '@codemirror/legacy-modes/mode/coffeescript';
import { tags as t } from '@lezer/highlight';
import { PANE_LABELS, placeholderFor } from '../lib/languages';
import type { AnyLanguage, EditorPane } from '../lib/types';

const ARIA_LABELS: Record<EditorPane, string> = {
  html: 'HTML',
  css: 'CSS',
  js: 'JavaScript',
};

function languageSupport(language: AnyLanguage): Extension {
  switch (language) {
    case 'markdown':
      return markdown();
    case 'pug':
      return StreamLanguage.define(pug);
    case 'html':
      return html();
    case 'scss':
      return StreamLanguage.define(sass);
    case 'less':
      return css();
    case 'stylus':
      return StreamLanguage.define(stylus);
    case 'css':
      return css();
    case 'typescript':
      return javascript({ typescript: true });
    case 'babel':
      return javascript({ jsx: true });
    case 'coffeescript':
      return StreamLanguage.define(coffeeScript);
    case 'javascript':
    default:
      return javascript();
  }
}

function buildLanguageExtensions(pane: EditorPane, language: AnyLanguage): Extension[] {
  return [languageSupport(language), placeholder(placeholderFor(pane, language))];
}

const penlabHighlight = HighlightStyle.define([
  {
    tag: [
      t.keyword,
      t.controlKeyword,
      t.definitionKeyword,
      t.moduleKeyword,
      t.operatorKeyword,
    ],
    color: 'var(--syn-keyword)',
    fontWeight: '600',
  },
  { tag: [t.string, t.special(t.string)], color: 'var(--syn-string)' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--syn-number)' },
  { tag: [t.comment, t.docComment, t.lineComment, t.blockComment], color: 'var(--syn-comment)', fontStyle: 'italic' },
  { tag: [t.tagName, t.angleBracket], color: 'var(--syn-tag)' },
  { tag: [t.attributeName, t.propertyName], color: 'var(--syn-attr)' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: 'var(--syn-fn)' },
  { tag: [t.typeName, t.className, t.definition(t.typeName)], color: 'var(--syn-type)' },
  { tag: [t.variableName, t.definition(t.variableName), t.local(t.variableName)], color: 'var(--syn-variable)' },
  { tag: [t.standard(t.variableName), t.special(t.variableName)], color: 'var(--syn-attr)' },
  { tag: [t.operator, t.punctuation, t.bracket], color: 'var(--syn-operator)' },
  { tag: [t.meta, t.processingInstruction], color: 'var(--syn-meta)' },
  { tag: [t.regexp], color: 'var(--syn-number)' },
  { tag: [t.heading], color: 'var(--syn-keyword)', fontWeight: '700' },
  { tag: [t.strong], color: 'var(--editor-text)', fontWeight: '700' },
  { tag: [t.emphasis], fontStyle: 'italic' },
  { tag: [t.link, t.url], color: 'var(--syn-attr)', textDecoration: 'underline' },
  { tag: [t.invalid], color: 'var(--red)' },
]);

const editorTheme = EditorView.theme({
  '&': {
    height: '100%',
    color: 'var(--editor-text)',
    backgroundColor: 'transparent',
    fontSize: 'var(--editor-font-size, 13px)',
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: 'var(--font-mono)',
    lineHeight: '1.68',
    overflowX: 'hidden',
    overflowY: 'auto',
    paddingBottom: '26px',
  },
  '.cm-content': {
    caretColor: 'var(--accent)',
    padding: '12px 0',
  },
  '.cm-line': { padding: '0 12px 0 6px' },
  '.cm-gutters': {
    backgroundColor: 'transparent',
    color: 'var(--editor-gutter)',
    border: 'none',
    paddingLeft: '8px',
    userSelect: 'none',
  },
  '.cm-lineNumbers .cm-gutterElement': {
    padding: '0 8px 0 4px',
    minWidth: '26px',
    fontSize: '0.85em',
  },
  '.cm-activeLine': { backgroundColor: 'var(--editor-active-line)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--text-2)' },
  '.cm-cursor, .cm-dropCursor': {
    borderLeftColor: 'var(--accent)',
    borderLeftWidth: '2px',
  },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
    { backgroundColor: 'var(--editor-selection)' },
  '.cm-content ::selection': { backgroundColor: 'var(--editor-selection)' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
    backgroundColor: 'var(--editor-match)',
    outline: '1px solid var(--accent)',
    borderRadius: '2px',
  },
  '.cm-nonmatchingBracket': { backgroundColor: 'var(--red-soft)' },
  '.cm-placeholder': { color: 'var(--editor-placeholder)' },
  '.cm-selectionMatch': { backgroundColor: 'var(--editor-match)' },
});

interface CodeEditorProps {
  pane: EditorPane;
  language: AnyLanguage;
  value: string;
  active: boolean;
  onChange: (value: string) => void;
}

export function CodeEditor({ pane, language, value, active, onChange }: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  const languageRef = useRef(language);
  const languageCompartment = useRef(new Compartment());

  onChangeRef.current = onChange;
  valueRef.current = value;
  languageRef.current = language;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const state = EditorState.create({
      doc: valueRef.current,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        drawSelection(),
        dropCursor(),
        EditorState.allowMultipleSelections.of(true),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        highlightActiveLine(),
        EditorView.lineWrapping,
        indentUnit.of('  '),
        EditorState.tabSize.of(2),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        languageCompartment.current.of(buildLanguageExtensions(pane, languageRef.current)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
        }),
        EditorView.contentAttributes.of({
          'aria-label': `${ARIA_LABELS[pane]} code editor`,
          spellcheck: 'false',
          autocorrect: 'off',
          autocapitalize: 'off',
        }),
        editorTheme,
        syntaxHighlighting(penlabHighlight),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [pane]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: languageCompartment.current.reconfigure(
        buildLanguageExtensions(pane, language),
      ),
    });
  }, [language, pane]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value === current) return;
    view.dispatch({
      changes: { from: 0, to: current.length, insert: value },
    });
  }, [value]);

  useEffect(() => {
    if (!active) return undefined;
    const frame = window.requestAnimationFrame(() => {
      viewRef.current?.requestMeasure();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active]);

  return (
    <div
      ref={hostRef}
      className="code-editor"
      data-pane={pane}
      data-label={PANE_LABELS[pane]}
    />
  );
}
