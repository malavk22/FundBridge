import { useCallback, useState, type ReactNode } from 'react';
import { ToastContext, type ToastInput } from './toastContext';

type ShownToast = ToastInput & { id: number };

const SHOW_FOR_MS = 5000;
let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ShownToast[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (toast: ToastInput) => {
      const id = nextId++;
      setToasts((current) => [...current, { ...toast, id }]);
      setTimeout(() => remove(id), SHOW_FOR_MS);
    },
    [remove],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex w-[360px] flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={() => remove(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onClose }: { toast: ShownToast; onClose: () => void }) {
  const isError = toast.kind === 'error';

  function handleUndo() {
    toast.undo?.();
    onClose();
  }

  return (
    <div
      className={`flex items-center gap-2.5 rounded-[10px] px-3.5 py-3 text-sm ${
        isError ? 'border border-danger-line bg-danger-wash text-danger' : 'bg-ink text-white'
      }`}
    >
      <span aria-hidden="true" className={isError ? '' : 'text-green-on-dark'}>
        {isError ? '✕' : '✓'}
      </span>
      <span>{toast.message}</span>
      {toast.undo && (
        <button type="button" onClick={handleUndo} className="ml-auto underline">
          Undo
        </button>
      )}
    </div>
  );
}
