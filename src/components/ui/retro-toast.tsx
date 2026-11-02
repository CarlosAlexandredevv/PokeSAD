"use client";

import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";

export type ToastType = "success" | "error" | "info";

export type ToastItem = {
  id: string;
  title?: string;
  message: string;
  type: ToastType;
};

type ToastContextValue = {
  toast: {
    success: (message: string, title?: string) => void;
    error: (message: string, title?: string) => void;
    info: (message: string, title?: string) => void;
  };
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function RetroToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((type: ToastType, message: string, title?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message, title }]);

    if (type === "success") {
      playRetroConfirmSound();
    } else {
      playRetroSelectSound();
    }

    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, [removeToast]);

  const value = useMemo<ToastContextValue>(() => ({
    toast: {
      success: (msg, title) => addToast("success", msg, title),
      error: (msg, title) => addToast("error", msg, title),
      info: (msg, title) => addToast("info", msg, title),
    },
  }), [addToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Toast Notification Container */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2 p-2 sm:max-w-md"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 border-2 border-foreground p-3 shadow-[4px_4px_0_0_rgba(0,0,0,0.8)] transition-all animate-in slide-in-from-bottom-2 ${
              item.type === "success"
                ? "bg-emerald-950/95 text-emerald-100 border-emerald-500"
                : item.type === "error"
                ? "bg-red-950/95 text-red-100 border-red-500"
                : "bg-card/95 text-card-foreground border-foreground"
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {item.type === "success" && <CheckCircle2 className="size-4 text-emerald-400" />}
              {item.type === "error" && <AlertTriangle className="size-4 text-red-400" />}
              {item.type === "info" && <Info className="size-4 text-blue-400" />}
            </div>

            <div className="flex-1 min-w-0">
              {item.title ? (
                <p className="text-[0.625rem] retro font-bold uppercase tracking-wider">{item.title}</p>
              ) : null}
              <p className="text-[0.6875rem] leading-relaxed break-words">{item.message}</p>
            </div>

            <button
              type="button"
              onClick={() => removeToast(item.id)}
              className="shrink-0 p-0.5 opacity-70 hover:opacity-100 transition-opacity"
              aria-label="Fechar notificação"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast deve ser usado dentro de um RetroToastProvider");
  }
  return ctx.toast;
}
