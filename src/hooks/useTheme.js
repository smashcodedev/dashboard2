import { useCallback, useEffect, useState } from "react";

const KEY = "theme"; // "light" | "dark"; missing = follow the computer's setting
const systemDark = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/** Light/dark theme: starts from the saved choice, else the system setting; the choice is remembered. index.html sets the class before first paint. */
export function useTheme() {
  const [dark, setDark] = useState(() => (saved() ? saved() === "dark" : systemDark()));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  // Follow the computer's setting while the user has not chosen one.
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = (e) => { if (!saved()) setDark(e.matches); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const toggle = useCallback(() => {
    setDark((d) => {
      try { localStorage.setItem(KEY, d ? "light" : "dark"); } catch { /* private mode: not remembered */ }
      return !d;
    });
  }, []);

  return { dark, toggle };
}
