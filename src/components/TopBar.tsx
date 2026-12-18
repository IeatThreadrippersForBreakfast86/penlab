import type { Ref } from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  LoaderCircle,
  Save,
  Share2,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

interface TopBarProps {
  name: string;
  onNameChange: (value: string) => void;
  nameInputRef: Ref<HTMLInputElement>;
  saveLabel: string;
  saveTone: 'saved' | 'saving' | 'draft' | 'unsaved';
  onNew: () => void;
  onOpenPens: () => void;
  onSave: () => void;
  onShare: () => void;
  onCopyAll: () => void;
  onDownload: () => void;
  downloading: boolean;
}

export function TopBar({
  name,
  onNameChange,
  nameInputRef,
  saveLabel,
  saveTone,
  onNew,
  onOpenPens,
  onSave,
  onShare,
  onCopyAll,
  onDownload,
  downloading,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="brand" aria-label="Penlab">
        <BrandMark size={30} />
        <span className="brand__name">
          penlab<span className="brand__dot">.</span>
        </span>
      </div>

      <div className="pen-title">
        <input
          ref={nameInputRef}
          className="pen-name"
          type="text"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="Pen name"
          aria-label="Pen name"
          maxLength={80}
          autoComplete="off"
          spellCheck={false}
        />
        <span
          className={`save-state save-state--${saveTone}`}
          role="status"
          aria-live="polite"
          title={
            saveTone === 'saved'
              ? 'Stored in this browser'
              : saveTone === 'draft'
                ? 'Not saved yet'
                : saveTone === 'saving'
                  ? 'Saving changes in this browser'
                  : 'You have changes that are not saved'
          }
        >
          <span className="save-state__dot" aria-hidden="true" />
          <span className="save-state__label">{saveLabel}</span>
        </span>
      </div>

      <div className="topbar-actions" role="toolbar" aria-label="Pen actions">
        <button
          type="button"
          className="icon-btn topbar-action"
          onClick={onNew}
          title="New pen"
          aria-label="New pen"
        >
          <FilePlus2 size={16} strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="btn topbar-action"
          onClick={onOpenPens}
          title="Open saved pens"
          aria-label="Open saved pens"
          aria-haspopup="dialog"
        >
          <FolderOpen size={16} strokeWidth={2} aria-hidden="true" />
          <span className="btn__label">Pens</span>
        </button>

        <button
          type="button"
          className="btn topbar-action"
          onClick={onSave}
          title="Save pen (Ctrl+S)"
          aria-label="Save pen"
        >
          <Save size={16} strokeWidth={2} aria-hidden="true" />
          <span className="btn__label">Save</span>
        </button>

        <button
          type="button"
          className="btn btn--accent topbar-action"
          onClick={onShare}
          title="Share pen link"
          aria-label="Share pen"
          aria-haspopup="dialog"
        >
          <Share2 size={16} strokeWidth={2.1} aria-hidden="true" />
          <span className="btn__label">Share</span>
        </button>

        <button
          type="button"
          className="icon-btn topbar-action"
          onClick={onCopyAll}
          title="Copy all code"
          aria-label="Copy all code"
        >
          <Copy size={16} strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="btn topbar-action"
          onClick={onDownload}
          disabled={downloading}
          title="Download as one HTML file"
          aria-label="Download HTML file"
        >
          {downloading ? (
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
          ) : (
            <Download size={16} strokeWidth={2} aria-hidden="true" />
          )}
          <span className="btn__label">Download</span>
        </button>
      </div>
    </header>
  );
}
