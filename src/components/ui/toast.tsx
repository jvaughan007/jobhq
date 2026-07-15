"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Toast } from "./feedback";

type ToastTone = "success" | "danger" | "warning" | "info";
export interface ToastInput {
  tone?: ToastTone;
  title: string;
  description?: string;
}
type ToastItem = ToastInput & { id: number };

const ToastContext = createContext<(t: ToastInput) => void>(() => {});

/** Fire a toast from any client component: `const toast = useToast(); toast({tone:"danger", title:"…"})` */
export function useToast() {
  return useContext(ToastContext);
}

const AUTO_DISMISS_MS = 5000;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const push = useCallback((t: ToastInput) => {
    const id = nextId.current++;
    setItems((prev) => [...prev.slice(-3), { ...t, id }]);
    setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), AUTO_DISMISS_MS);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      {/* Errors interrupt; everything else waits its turn. */}
      <div
        className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 w-[340px] max-w-[calc(100vw-40px)]"
        aria-live="polite"
        role="region"
        aria-label="Notifications"
      >
        {items.map((t) => (
          <div key={t.id} role={t.tone === "danger" ? "alert" : undefined}>
            <Toast
              tone={t.tone ?? "info"}
              title={t.title}
              description={t.description}
              onDismiss={() => setItems((prev) => prev.filter((x) => x.id !== t.id))}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
