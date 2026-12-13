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
      className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-all ${
            t.type === 'success'
              ? 'border-emerald-300 dark:border-emerald-800'
              : t.type === 'error'
              ? 'border-red-300 dark:border-red-800'
              : 'border-blue-300 dark:border-blue-800'
          }`}
        >
          {t.type === 'success' && (
            <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          )}
          {t.type === 'error' && (
            <AlertTriangle className="h-4 w-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
          )}
          {t.type === 'info' && (
            <Info className="h-4 w-4 text-[#2447A8] dark:text-blue-400 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-snug font-medium text-slate-900 dark:text-slate-100">
            {t.message}
          </span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
