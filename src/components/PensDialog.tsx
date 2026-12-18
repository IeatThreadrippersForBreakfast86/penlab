import { useState } from 'react';
import {
  ChevronRight,
  FolderOpen,
  FileCode2,
  FilePlus2,
  Trash2,
  X,
} from 'lucide-react';
import { Modal } from './Modal';
import { languageLabel } from '../lib/languages';
import { countLines, formatRelative } from '../lib/pen';
import type { SavedPen } from '../lib/types';

interface PensDialogProps {
  pens: SavedPen[];
  currentPenId: string | null;
  onOpen: (id: string) => void;
  onDelete: (id: string) => boolean;
  onNew: () => void;
  onClose: () => void;
}

export function PensDialog({
  pens,
  currentPenId,
  onOpen,
  onDelete,
  onNew,
  onClose,
}: PensDialogProps) {
  const [error, setError] = useState('');
  const sorted = [...pens].sort((a, b) => b.updatedAt - a.updatedAt);

  const handleDelete = (id: string) => {
    setError('');
    const ok = onDelete(id);
    if (!ok) {
      setError('Browser storage is full or blocked. Free some space, then try again.');
    }
  };

  return (
    <Modal titleId="pens-dialog-title" size="md" onClose={onClose}>
      <div className="modal-head">
        <div className="modal-head__title">
          <span className="modal-head__icon">
            <FolderOpen size={17} strokeWidth={2.1} aria-hidden="true" />
          </span>
          <div>
            <h2 id="pens-dialog-title">
              Your pens
              {sorted.length > 0 && <span className="title-count">{sorted.length}</span>}
            </h2>
            <p>Saved in this browser. Pick one to open it again.</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn modal-close"
          data-modal-close
          onClick={onClose}
          aria-label="Close saved pens"
        >
          <X size={17} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <div className="modal-scroll pens-list-wrap">
        {error && (
          <p className="form-error pens-error" role="alert">
            {error}
          </p>
        )}

        {sorted.length === 0 ? (
          <div className="pens-empty">
            <span className="pens-empty__icon">
              <FileCode2 size={24} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <h3>Nothing saved yet.</h3>
            <p>
              Name your pen in the top bar and press <strong>Save</strong>. It will wait
              for you here, even after you close the tab.
            </p>
          </div>
        ) : (
          <div className="pens-list">
            {sorted.map((pen, index) => {
              const isCurrent = pen.id === currentPenId;
              const lines = countLines(pen.html) + countLines(pen.css) + countLines(pen.js);
              const langs = [
                languageLabel('html', pen.htmlLang),
                languageLabel('css', pen.cssLang),
                languageLabel('js', pen.jsLang),
              ].join(' / ');

              return (
                <article
                  key={pen.id}
                  className={`pen-item${isCurrent ? ' is-current' : ''}`}
                >
                  <button
                    type="button"
                    className="pen-item__main"
                    onClick={() => onOpen(pen.id)}
                    data-modal-autofocus={index === 0 ? '' : undefined}
                    title={`Open “${pen.name}”`}
                  >
                    <span className="pen-item__icon" aria-hidden="true">
                      <FileCode2 size={18} strokeWidth={1.9} />
                    </span>
                    <span className="pen-item__info">
                      <span className="pen-item__name">
                        <span className="pen-item__name-text">{pen.name}</span>
                        {isCurrent && <span className="pen-item__badge">Open</span>}
                      </span>
                      <span className="pen-item__meta">
                        {formatRelative(pen.updatedAt)} · {lines} {lines === 1 ? 'line' : 'lines'} ·{' '}
                        {langs}
                      </span>
                    </span>
                    <ChevronRight
                      className="pen-item__arrow"
                      size={16}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--tiny pen-item__delete"
                    onClick={() => handleDelete(pen.id)}
                    aria-label={`Delete “${pen.name}”`}
                    title="Delete pen"
                  >
                    <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="modal-foot">
        <span className="modal-foot__note">
          {sorted.length > 0
            ? 'Pens with changes save on their own.'
            : 'One Save is all it takes.'}
        </span>
        <div className="modal-foot__actions">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onNew}
            data-modal-autofocus={sorted.length === 0 ? '' : undefined}
          >
            <FilePlus2 size={15} strokeWidth={2.1} aria-hidden="true" />
            <span>New pen</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
