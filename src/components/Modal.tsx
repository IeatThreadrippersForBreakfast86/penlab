import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
  titleId: string;
  size?: 'md' | 'lg';
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ titleId, size = 'md', onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    const focusTarget =
      dialog.querySelector<HTMLElement>('[data-modal-autofocus]') ??
      dialog.querySelector<HTMLElement>('[data-modal-close]');
    focusTarget?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`modal modal--${size}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal__card">{children}</div>
    </dialog>
  );
}
