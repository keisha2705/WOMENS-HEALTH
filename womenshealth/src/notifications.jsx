import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import "./notifications.css";

// ---------------------------------------------------------------------------
// Cute, on-brand notification (toast) system.
//
// Replaces native window.alert() with styled toasts that match the site's
// blush + mulberry "W-health" design language.
// ---------------------------------------------------------------------------

const NotificationContext = createContext(null);

let idCounter = 0;

// Little inline icons (no extra dependency)
const ICONS = {
  success: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.16" />
      <path
        d="M8.5 12.5l2.5 2.5 4.5-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.16" />
      <path
        d="M9 9l6 6M15 9l-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.16" />
      <path
        d="M12 8v4.5M12 16h.01"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.16" />
      <path
        d="M12 11v5M12 8h.01"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

const TYPE_META = {
  success: { accent: "#8E2B43", label: "Success" },
  error: { accent: "#C62828", label: "Error" },
  warning: { accent: "#B26A00", label: "Heads up" },
  info: { accent: "#8E2B43", label: "Info" },
};

function Toast({ toast, onDismiss }) {
  const meta = TYPE_META[toast.type] || TYPE_META.success;
  const icon = ICONS[toast.type] || ICONS.success;

  return (
    <div
      className={`toast toast--${toast.type} toast--enter`}
      role={toast.type === "error" ? "alert" : "status"}
      style={{ "--toast-accent": meta.accent }}
    >
      <span className="toast__icon">{icon}</span>

      <div className="toast__body">
        <span className="toast__title">{toast.title || meta.label}</span>
        <p className="toast__message">{toast.message}</p>
      </div>

      <button
        type="button"
        className="toast__close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            d="M6 6l12 12M18 6L6 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const notify = useCallback(
    (message, options = {}) => {
      const id = ++idCounter;
      const type = options.type || "success";
      const duration =
        options.duration !== undefined
          ? options.duration
          : type === "error"
            ? 6000
            : 4500;

      const toast = {
        id,
        type,
        title: options.title,
        message: message == null ? "" : String(message),
      };

      setToasts((prev) => [...prev, toast]);

      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timers.current.set(id, timer);
      }

      return id;
    },
    [dismiss],
  );

  // Convenience helpers
  const success = useCallback((m, o) => notify(m, { ...o, type: "success" }), [notify]);
  const error = useCallback((m, o) => notify(m, { ...o, type: "error" }), [notify]);
  const info = useCallback((m, o) => notify(m, { ...o, type: "info" }), [notify]);
  const warning = useCallback((m, o) => notify(m, { ...o, type: "warning" }), [notify]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((t) => clearTimeout(t));
      map.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ notify, success, error, info, warning, dismiss }),
    [notify, success, error, info, warning, dismiss],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <div
        className="toast-viewport"
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            toast={toast}
            onDismiss={() => dismiss(toast.id)}
          />
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return ctx;
}

export function useNotify() {
  return useNotifications().notify;
}
