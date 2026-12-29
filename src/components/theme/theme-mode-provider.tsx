"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider, createTheme } from "@mui/material/styles";

type ColorMode = "light" | "dark";
type ThemeModeContextValue = {
  mode: ColorMode;
  toggleMode: () => void;
};

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ColorMode>("light");
  useEffect(() => {
    document.documentElement.dataset.layerupTheme = mode;
  }, [mode]);
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: { main: mode === "light" ? "#7652d6" : "#b59aff" },
          secondary: { main: mode === "light" ? "#d8c9ff" : "#4a376e" },
          background: {
            default: mode === "light" ? "#f8f7fb" : "#111014",
            paper: mode === "light" ? "#ffffff" : "#1b191f",
          },
          text: {
            primary: mode === "light" ? "#201d29" : "#f4f0fa",
            secondary: mode === "light" ? "#777181" : "#b0aaba",
          },
          divider: mode === "light" ? "#eeebf3" : "#302c35",
        },
        shape: { borderRadius: 18 },
        typography: {
          fontFamily: "var(--font-geist-sans), Arial, sans-serif",
          button: { textTransform: "none", fontWeight: 650 },
        },
        components: {
          MuiButton: {
            styleOverrides: {
              root: { borderRadius: 13, minHeight: 42, boxShadow: "none" },
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                border: `1px solid ${mode === "light" ? "#eeebf3" : "#302c35"}`,
                boxShadow: "none",
                backgroundImage: "none",
              },
            },
          },
        },
      }),
    [mode],
  );
  const value = useMemo(
    () => ({ mode, toggleMode: () => setMode((current) => (current === "light" ? "dark" : "light")) }),
    [mode],
  );

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode() {
  const context = useContext(ThemeModeContext);
  if (!context) throw new Error("useThemeMode precisa estar dentro de ThemeModeProvider");
  return context;
}
