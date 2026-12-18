import type { KeyboardEvent } from 'react';
import { Copy } from 'lucide-react';
import { CodeEditor } from './CodeEditor';
import {
  PANE_LABELS,
  PANE_ORDER,
  languageLabel,
  optionsForPane,
} from '../lib/languages';
import type { AnyLanguage, EditorPane } from '../lib/types';

const BASE_LANGUAGE_LABELS: Record<EditorPane, string> = {
  html: 'HTML',
  css: 'CSS',
  js: 'JavaScript',
};

interface EditorsRegionProps {
  activePane: EditorPane;
  values: Record<EditorPane, string>;
  languages: Record<EditorPane, AnyLanguage>;
  onSelectPane: (pane: EditorPane) => void;
  onActivatePane: (pane: EditorPane) => void;
  onValueChange: (pane: EditorPane, value: string) => void;
  onLanguageChange: (pane: EditorPane, language: AnyLanguage) => void;
  onCopyPane: (pane: EditorPane) => void;
}

export function EditorsRegion({
  activePane,
  values,
  languages,
  onSelectPane,
  onActivatePane,
  onValueChange,
  onLanguageChange,
  onCopyPane,
}: EditorsRegionProps) {
  const handleTabKeys = (
    event: KeyboardEvent<HTMLButtonElement>,
    pane: EditorPane,
  ) => {
    const index = PANE_ORDER.indexOf(pane);
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % PANE_ORDER.length;
    else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + PANE_ORDER.length) % PANE_ORDER.length;
    } else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = PANE_ORDER.length - 1;
    if (nextIndex === -1) return;
    event.preventDefault();
    const next = PANE_ORDER[nextIndex];
    onActivatePane(next);
    document.getElementById(`editor-tab-${next}`)?.focus({ preventScroll: true });
  };

  return (
    <section className="editors-region" aria-label="Code editors">
      <div
        className="editor-tabs"
        role="tablist"
        aria-label="Editor tabs"
        aria-orientation="horizontal"
      >
        {PANE_ORDER.map((pane) => {
          const currentLanguage = languageLabel(pane, languages[pane]);
          const isActive = activePane === pane;
          const isAltLanguage = currentLanguage !== BASE_LANGUAGE_LABELS[pane];
          return (
            <button
              key={pane}
              id={`editor-tab-${pane}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`pane-${pane}`}
              tabIndex={isActive ? 0 : -1}
              className={`editor-tab${isActive ? ' is-active' : ''}`}
              onClick={() => onSelectPane(pane)}
              onKeyDown={(event) => handleTabKeys(event, pane)}
              title={`Edit ${currentLanguage}`}
            >
              <span className={`pane-dot pane-dot--${pane}`} aria-hidden="true" />
              <span className="editor-tab__name">{PANE_LABELS[pane]}</span>
              {isAltLanguage && <span className="editor-tab__lang">{currentLanguage}</span>}
            </button>
          );
        })}
      </div>

      <div className="pane-area">
        {PANE_ORDER.map((pane) => {
          const currentLanguage = languages[pane];
          const langLabel = languageLabel(pane, currentLanguage);
          const isActive = activePane === pane;
          return (
            <article
              key={pane}
              id={`pane-${pane}`}
              role="tabpanel"
              aria-labelledby={`editor-tab-${pane}`}
              className={`editor-pane editor-pane--${pane}${isActive ? ' is-active' : ''}`}
              onFocusCapture={() => {
                if (!isActive) onActivatePane(pane);
              }}
            >
              <header className="editor-pane__head">
                <div className="editor-pane__lang">
                  <span className={`pane-dot pane-dot--${pane}`} aria-hidden="true" />
                  <label className="sr-only" htmlFor={`language-${pane}`}>
                    {PANE_LABELS[pane]} language
                  </label>
                  <select
                    id={`language-${pane}`}
                    className="language-select"
                    value={currentLanguage}
                    onChange={(event) =>
                      onLanguageChange(pane, event.target.value as AnyLanguage)
                    }
                    title={`${PANE_LABELS[pane]} language`}
                  >
                    {optionsForPane(pane).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="icon-btn icon-btn--tiny"
                  onClick={() => onCopyPane(pane)}
                  aria-label={`Copy ${langLabel} code`}
                  title={`Copy ${langLabel}`}
                >
                  <Copy size={14} strokeWidth={2} aria-hidden="true" />
                </button>
              </header>

              <div className="editor-pane__body">
                <CodeEditor
                  pane={pane}
                  language={currentLanguage}
                  value={values[pane]}
                  active={isActive}
                  onChange={(nextValue) => onValueChange(pane, nextValue)}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
