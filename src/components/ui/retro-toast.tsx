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

  const addToast = useCallback(
    (type: ToastType, message: string, title?: string) => {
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
    },
    [removeToast],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast: {
        success: (msg, title) => addToast("success", msg, title),
        error: (msg, title) => addToast("error", msg, title),
        info: (msg, title) => addToast("info", msg, title),
      },
    }),
    [addToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-20 z-50 flex max-w-sm flex-col gap-2 p-2 sm:bottom-4 sm:max-w-md"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            data-slot="v3-panel"
            className={`pointer-events-auto flex items-start gap-3 rounded-none border-4 border-v3-ink p-3 ${
              item.type === "success"
                ? "bg-v3-green text-white v3-bevel-green"
                : item.type === "error"
                  ? "bg-v3-red text-white v3-bevel-red"
                  : "bg-v3-cream text-v3-ink v3-bevel-cream"
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {item.type === "success" && <CheckCircle2 className="size-4 text-white" />}
              {item.type === "error" && <AlertTriangle className="size-4 text-white" />}
              {item.type === "info" && <Info className="size-4 text-v3-blue" />}
            </div>

            <div className="min-w-0 flex-1">
              {item.title ? (
                <p className="v3-font-pixel text-[0.8125rem] font-bold tracking-[0.06em] uppercase">
                  {item.title}
                </p>
              ) : null}
              <p className="v3-caption text-[0.8125rem] leading-snug break-words">
                {item.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => removeToast(item.id)}
              className="shrink-0 cursor-pointer p-0.5 opacity-80 hover:opacity-100"
              aria-label="Fechar notificação"
            >
              <X className="size-4" />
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
