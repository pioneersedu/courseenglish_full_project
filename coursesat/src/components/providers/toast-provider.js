"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheckCircle,
  faCircleExclamation,
  faCircleInfo,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";

const ToastContext = createContext(null);

const TOAST_TTL_MS = 3800;

const TOAST_STYLES = {
  success: {
    icon: faCheckCircle,
    wrap: "border-emerald-200 bg-emerald-50 text-emerald-900",
    iconClass: "text-emerald-600",
  },
  error: {
    icon: faCircleExclamation,
    wrap: "border-rose-200 bg-rose-50 text-rose-900",
    iconClass: "text-rose-600",
  },
  warning: {
    icon: faTriangleExclamation,
    wrap: "border-amber-200 bg-amber-50 text-amber-950",
    iconClass: "text-amber-600",
  },
  info: {
    icon: faCircleInfo,
    wrap: "border-sky-200 bg-sky-50 text-sky-950",
    iconClass: "text-sky-600",
  },
};

function normalizeType(type) {
  const value = String(type || "info").toLowerCase();
  if (value === "success" || value === "complete" || value === "completed" || value === "ok") {
    return "success";
  }
  if (value === "error" || value === "fail" || value === "failed" || value === "rejected" || value === "reject") {
    return "error";
  }
  if (value === "warning" || value === "warn") {
    return "warning";
  }
  return "info";
}

function ToastViewport({ toasts, onDismiss }) {
  const { direction } = useLocale();

  if (!toasts.length) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-4 z-[200] flex flex-col items-center gap-2 px-4 sm:top-6"
      dir={direction}
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border px-4 py-3 shadow-[0_12px_40px_rgba(16,34,51,0.14)] ${style.wrap}`}
            role="status"
          >
            <FontAwesomeIcon icon={style.icon} className={`mt-0.5 shrink-0 text-[16px] ${style.iconClass}`} />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium leading-snug">{toast.message}</p>
              {toast.detail ? (
                <pre className="mt-2 overflow-x-auto rounded-xl bg-white/70 px-3 py-2 text-[12px] font-normal leading-relaxed text-current/90 whitespace-pre-wrap break-all">
                  {toast.detail}
                </pre>
              ) : null}
              {toast.action?.label ? (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick?.();
                  }}
                  className="mt-2 inline-flex items-center rounded-full bg-white/80 px-3 py-1.5 text-[12px] font-semibold text-current shadow-sm ring-1 ring-black/5 transition hover:bg-white"
                >
                  {toast.action.label}
                </button>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-current/60 transition hover:bg-black/5 hover:text-current"
              aria-label="Dismiss"
            >
              <FontAwesomeIcon icon={faXmark} className="text-[13px]" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((message, type = "info", options = {}) => {
    const text = String(message || "").trim();
    if (!text) return null;

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const persist = options.persist === true || options.ttl === 0 || options.ttl === Infinity;
    const ttl = persist
      ? 0
      : Number.isFinite(options.ttl)
        ? options.ttl
        : TOAST_TTL_MS;
    const next = {
      id,
      message: text,
      detail: options.detail ? String(options.detail) : null,
      action: options.action || null,
      type: normalizeType(type),
      createdAt: Date.now(),
      ttl,
    };

    setToasts((current) => [...current.slice(-4), next]);
    return id;
  }, []);

  useEffect(() => {
    if (!toasts.length) return undefined;

    const timers = toasts
      .filter((toast) => Number(toast.ttl) > 0)
      .map((toast) =>
        setTimeout(() => dismiss(toast.id), Math.max(1200, toast.ttl || TOAST_TTL_MS)),
      );

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [toasts, dismiss]);

  const api = useMemo(() => {
    const toast = (message, type = "info", options) => push(message, type, options);
    toast.success = (message, options) => push(message, "success", options);
    toast.error = (message, options) => push(message, "error", options);
    toast.warning = (message, options) => push(message, "warning", options);
    toast.info = (message, options) => push(message, "info", options);
    toast.complete = (message, options) => push(message, "success", options);
    toast.rejected = (message, options) => push(message, "error", options);
    toast.dismiss = dismiss;
    return toast;
  }, [push, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    const noop = () => null;
    noop.success = noop;
    noop.error = noop;
    noop.warning = noop;
    noop.info = noop;
    noop.complete = noop;
    noop.rejected = noop;
    noop.dismiss = noop;
    return noop;
  }
  return ctx;
}
