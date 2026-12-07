import { useState, useEffect } from "react";
import { AlertTriangle, XCircle, CheckCircle2, X } from "lucide-react";
import { subscribeToToasts } from "@/utils/toastBus";

export default function GlobalToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const unsubscribe = subscribeToToasts((newToast) => {
      setToasts((prev) => [...prev, newToast]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 6000);
    });

    return unsubscribe;
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2.5">
      {toasts.map((toast) => {
        const isError = toast.type === "error" || toast.type === "soldout";
        const isSuccess = toast.type === "success";

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-md ${
              isError
                ? "border-rose-500/40 bg-[#1e1212]/95 text-rose-100"
                : isSuccess
                ? "border-emerald-500/40 bg-[#121e17]/95 text-emerald-100"
                : "border-amber-500/40 bg-[#1e1812]/95 text-amber-100"
            }`}
          >
            {isError ? (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            ) : isSuccess ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            )}

            <div className="flex-1 text-xs">
              {toast.title && <p className="font-bold">{toast.title}</p>}
              <p className="mt-0.5 opacity-90">{toast.message}</p>
            </div>

            <button
              type="button"
              onClick={() =>
                setToasts((prev) => prev.filter((t) => t.id !== toast.id))
              }
              className="text-stone-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}