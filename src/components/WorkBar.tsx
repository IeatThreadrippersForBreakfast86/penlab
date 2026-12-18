import {
  Columns3,
  Library,
  Minus,
  Moon,
  PanelsTopLeft,
  Plus,
  Rows3,
  Sun,
} from 'lucide-react';
import type { Layout, Theme } from '../lib/types';

const LAYOUT_OPTIONS: {
  value: Layout;
  label: string;
  hint: string;
  Icon: typeof Columns3;
}[] = [
  {
    value: 'columns',
    label: 'Columns',
    hint: 'Three editors side by side, preview on the right',
    Icon: Columns3,
  },
  {
    value: 'stacked',
    label: 'Stacked',
    hint: 'Editors stacked vertically, preview on the right',
    Icon: Rows3,
  },
  {
    value: 'tabs',
    label: 'Tabs',
    hint: 'One editor at a time, switched with HTML / CSS / JS tabs',
    Icon: PanelsTopLeft,
  },
];

interface WorkBarProps {
  layout: Layout;
  theme: Theme;
  fontSize: number;
  libraryCount: number;
  onLayoutChange: (layout: Layout) => void;
  onThemeChange: (theme: Theme) => void;
  onFontSizeChange: (fontSize: number) => void;
  onOpenLibraries: () => void;
}

export function WorkBar({
  layout,
  theme,
  fontSize,
  libraryCount,
  onLayoutChange,
  onThemeChange,
  onFontSizeChange,
  onOpenLibraries,
}: WorkBarProps) {
  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
  const themeLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <div className="workbar">
      <div className="layout-control" role="group" aria-label="Editor layout">
        {LAYOUT_OPTIONS.map(({ value, label, hint, Icon }) => (
          <button
            key={value}
            type="button"
            className={`layout-btn${layout === value ? ' is-active' : ''}`}
            aria-pressed={layout === value}
            onClick={() => onLayoutChange(value)}
            title={hint}
          >
            <Icon size={14} strokeWidth={2.1} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="workbar__spacer" />

      <div className="workbar__right">
        <button
          type="button"
          className="workbar-btn libraries-btn"
          onClick={onOpenLibraries}
          title="Add libraries and CDN links"
          aria-label={`Libraries and CDN links${libraryCount > 0 ? `, ${libraryCount} selected` : ''}`}
          aria-haspopup="dialog"
        >
          <Library size={15} strokeWidth={2.1} aria-hidden="true" />
          <span className="libraries-btn__label">Libraries</span>
          {libraryCount > 0 && <span className="count-badge">{libraryCount}</span>}
        </button>

        <div className="font-control" role="group" aria-label="Editor font size">
          <button
            type="button"
            className="font-control__btn"
            onClick={() => onFontSizeChange(fontSize - 1)}
            disabled={fontSize <= 11}
            aria-label="Decrease editor font size"
            title="Decrease font size"
          >
            <Minus size={13} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <span className="font-control__value" aria-live="polite" title="Editor font size">
            {fontSize}px
          </span>
          <button
            type="button"
            className="font-control__btn"
            onClick={() => onFontSizeChange(fontSize + 1)}
            disabled={fontSize >= 22}
            aria-label="Increase editor font size"
            title="Increase font size"
          >
            <Plus size={13} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="icon-btn theme-btn"
          onClick={() => onThemeChange(nextTheme)}
          aria-label={themeLabel}
          title={themeLabel}
        >
          {theme === 'dark' ? (
            <Sun size={16} strokeWidth={2.1} aria-hidden="true" />
          ) : (
            <Moon size={16} strokeWidth={2.1} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
