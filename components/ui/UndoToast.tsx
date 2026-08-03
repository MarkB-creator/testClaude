"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

interface ToastState {
  id: number;
  message: string;
  onUndo?: () => void;
}

interface ToastContextValue {
  showUndo: (message: string, onUndo?: () => void) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showUndo = useCallback((message: string, onUndo?: () => void) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const id = Date.now();
    setToast({ id, message, onUndo });
    timerRef.current = setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 6000);
  }, []);

  return (
    <ToastContext.Provider value={{ showUndo }}>
      {children}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] glass rounded-full px-4 py-2 flex items-center gap-3 text-sm animate-[fadeIn_0.15s_ease]">
          <span>{toast.message}</span>
          {toast.onUndo && (
            <button
              className="text-accent-cyan font-medium"
              onClick={() => {
                toast.onUndo?.();
                setToast(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
