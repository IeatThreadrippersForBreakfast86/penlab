import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Link2, TriangleAlert, X } from 'lucide-react';
import { Modal } from './Modal';
import { copyText } from '../lib/browser';

interface ShareDialogProps {
  shareUrl: string;
  onClose: () => void;
}

export function ShareDialog({ shareUrl, onClose }: ShareDialogProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<number | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const handleCopy = async () => {
    const copied = await copyText(shareUrl);
    if (copied) {
      setCopyState('copied');
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopyState('idle'), 2200);
    } else {
      setCopyState('failed');
      const area = textareaRef.current;
      area?.focus();
      area?.select();
    }
  };

  return (
    <Modal titleId="share-dialog-title" size="md" onClose={onClose}>
      <div className="modal-head">
        <div className="modal-head__title">
          <span className="modal-head__icon">
            <Link2 size={17} strokeWidth={2.1} aria-hidden="true" />
          </span>
          <div>
            <h2 id="share-dialog-title">Share this pen</h2>
            <p>No account or server needed. Send one link.</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn modal-close"
          data-modal-close
          onClick={onClose}
          aria-label="Close share dialog"
        >
          <X size={17} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <div className="modal-body share-dialog__body">
        <p className="share-note">
          Anyone who opens this link gets a copy of this pen. The code, languages and
          libraries travel in the part after the <code>#</code>.
        </p>

        <label className="sr-only" htmlFor="share-url">
          Share link
        </label>
        <textarea
          id="share-url"
          ref={textareaRef}
          className="share-url"
          readOnly
          rows={3}
          value={shareUrl}
          onFocus={(event) => event.currentTarget.select()}
          spellCheck={false}
        />

        <div className="share-meta">
          <span>{shareUrl.length.toLocaleString()} characters</span>
          <span>Code is encoded in the link</span>
        </div>

        {shareUrl.length > 12000 && (
          <p className="share-warning">
            <TriangleAlert size={14} strokeWidth={2.1} aria-hidden="true" />
            <span>This link is long. Some chat apps shorten links, so send it as plain text.</span>
          </p>
        )}

        {copyState === 'failed' && (
          <p className="form-error" role="alert">
            Automatic copy was blocked. The link is selected. Press Ctrl+C or Cmd+C to copy it.
          </p>
        )}
      </div>

      <div className="modal-foot">
        <span className="modal-foot__note">Tip: test the link in a private window.</span>
        <div className="modal-foot__actions">
          <button type="button" className="btn" onClick={onClose}>
            Done
          </button>
          <button
            type="button"
            className="btn btn--accent"
            data-modal-autofocus
            onClick={handleCopy}
          >
            {copyState === 'copied' ? (
              <Check size={15} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Copy size={15} strokeWidth={2.1} aria-hidden="true" />
            )}
            <span>{copyState === 'copied' ? 'Copied!' : 'Copy link'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
