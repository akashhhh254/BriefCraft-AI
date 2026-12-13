import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (!toasts.length) return null;

  return (
    <div
      className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg text-sm bg-white text-[#172033] transition-all ${
            t.type === 'success'
              ? 'border-[#ABEFC6]'
              : t.type === 'error'
              ? 'border-[#FECDCA]'
              : 'border-[#C7D7FE]'
          }`}
        >
          {t.type === 'success' && (
            <CheckCircle2 className="h-4 w-4 text-[#067647] shrink-0 mt-0.5" />
          )}
          {t.type === 'error' && (
            <AlertTriangle className="h-4 w-4 text-[#B42318] shrink-0 mt-0.5" />
          )}
          {t.type === 'info' && (
            <Info className="h-4 w-4 text-[#2447A8] shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-snug font-medium text-[#172033]">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="text-[#667085] hover:text-[#172033] shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
