import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Icon } from '../components/ui/Icon';

const TOAST_DURATION_MS = 5_000;

const ToastContext = createContext<((message: string) => void) | null>(null);

/** Short confirmations at the bottom of the screen. A new one replaces the old one. */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toast, setToast] = useState<{ message: string }>();
  const showToast = useCallback((message: string) => setToast({ message }), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(undefined), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={showToast}>
      {children}
      <div className="toast-region" role="status">
        {toast && (
          <div className="toast">
            <Icon name="check" size={18} />
            {toast.message}
            <button
              type="button"
              className="icon-button"
              aria-label="Dismiss"
              onClick={() => setToast(undefined)}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        )}
      </div>
    </ToastContext>
  );
};

export const useToast = (): ((message: string) => void) => {
  const showToast = use(ToastContext);
  if (!showToast) throw new Error('useToast must be used inside ToastProvider');
  return showToast;
};
