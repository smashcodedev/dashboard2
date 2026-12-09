import { useCallback, useEffect, useState } from "react";

const KEY = "theme";
const systemDark = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
const saved = () => {
  try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : null; } catch { return null; }
};

/** Light / dark theme. The saved choice wins; with none, follow the computer. Returns { dark, toggle }. */
export function useTheme() {
  const [dark, setDark] = useState(() => (saved() ? saved() === "dark" : systemDark()));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  // follow the computer's setting only while the user has not chosen
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return undefined;
    const onChange = (e) => { if (!saved()) setDark(e.matches); };
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const toggle = useCallback(() => {
    setDark((d) => {
      const next = !d;
      try { localStorage.setItem(KEY, next ? "dark" : "light"); } catch { /* private mode: the choice just is not remembered */ }
      return next;
    });
  }, []);

  return { dark, toggle };
}
