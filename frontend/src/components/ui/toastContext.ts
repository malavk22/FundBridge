import { createContext, useContext } from 'react';

export type ToastInput = {
  message: string;
  // "error" is a red outlined toast. The default is black with a green tick.
  kind?: 'success' | 'error';
  undo?: () => void;
};

export const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast must be used inside ToastProvider');
  return show;
}
