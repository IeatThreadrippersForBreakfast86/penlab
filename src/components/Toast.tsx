import { CheckCircle2, CircleAlert, Info } from 'lucide-react';
import type { ToastTone } from '../lib/types';

export interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      {toast && (
        <div key={toast.id} className={`toast toast--${toast.tone}`} role="status">
          {toast.tone === 'success' ? (
            <CheckCircle2 size={16} strokeWidth={2.2} aria-hidden="true" />
          ) : toast.tone === 'error' ? (
            <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Info size={16} strokeWidth={2.2} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
