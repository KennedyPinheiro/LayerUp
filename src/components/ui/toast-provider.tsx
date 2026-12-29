"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Slide from "@mui/material/Slide";
import Snackbar from "@mui/material/Snackbar";
import type { SlideProps } from "@mui/material/Slide";

type ToastSeverity = "success" | "error" | "warning" | "info";
type ToastContextValue = { showToast: (severity: ToastSeverity, message: string) => void };
type ToastState = { severity: ToastSeverity; message: string };

const ToastContext = createContext<ToastContextValue | null>(null);
const SlideFromRight = (props: SlideProps) => <Slide {...props} direction="left" />;

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast precisa estar dentro de ToastProvider.");
  return context;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const showToast = useCallback((severity: ToastSeverity, message: string) => setToast({ severity, message }), []);
  const contextValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <Snackbar
        key={`${toast?.severity}-${toast?.message}`}
        open={Boolean(toast)}
        autoHideDuration={toast?.severity === "error" ? 5500 : 3500}
        onClose={(_, reason) => { if (reason !== "clickaway") setToast(null); }}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        slots={{ transition: SlideFromRight }}
        sx={{ top: { xs: 16, sm: 24 }, right: { xs: 16, sm: 24 }, left: { xs: 16, sm: "auto" }, width: { xs: "calc(100% - 32px)", sm: "auto" }, maxWidth: "min(560px, calc(100vw - 32px))" }}
      >
        <Alert
          severity={toast?.severity ?? "info"}
          variant="filled"
          onClose={() => setToast(null)}
          sx={{ width: "100%", borderRadius: 3, boxShadow: "0 12px 35px rgba(20, 12, 35, .22)", alignItems: "center" }}
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}
