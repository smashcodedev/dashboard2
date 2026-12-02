import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

/**
 * Real in-page popups instead of the browser's window.confirm / window.prompt.
 *   await confirmDialog({ title, message, confirmText, cancelText, tone })  -> true | false
 *   await promptDialog({ title, message, placeholder, minLength, confirmText }) -> text | null (null = cancelled)
 */
function Dialog({ title, message, confirmText, cancelText, tone, input, onDone }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onDone(input ? null : false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone, input]);

  const ok = () => {
    if (input) {
      const v = text.trim();
      if (v.length < (input.minLength ?? 1)) { setError(`Please write at least ${input.minLength} letters.`); return; }
      onDone(v);
    } else onDone(true);
  };
  const warn = tone === "warn";
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onDone(input ? null : false); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-2xl bg-white p-6 text-slate-800 shadow-2xl">
        <h2 className={`text-lg font-bold ${warn ? "text-amber-600" : ""}`}>{title}</h2>
        {message && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{message}</p>}
        {input && (
          <div className="mt-3">
            <textarea ref={ref} aria-label="Reason" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} rows={3} placeholder={input.placeholder} className="w-full rounded-lg border px-3 py-2 text-sm" />
            {error && <p role="alert" className="mt-1 text-sm font-medium text-red-600">{error}</p>}
          </div>
        )}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => onDone(input ? null : false)} className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium">{cancelText || "Cancel"}</button>
          <button type="button" ref={input ? undefined : ref} onClick={ok} className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${warn ? "bg-amber-600 hover:bg-amber-500" : "bg-blue-600 hover:bg-blue-500"}`}>{confirmText || "OK"}</button>
        </div>
      </div>
    </div>
  );
}

function show(props) {
  return new Promise((resolve) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    const onDone = (value) => { root.unmount(); host.remove(); resolve(value); };
    root.render(<Dialog {...props} onDone={onDone} />);
  });
}

export const confirmDialog = ({ title = "Are you sure?", message = "", confirmText = "Continue", cancelText = "Cancel", tone = "warn" } = {}) =>
  show({ title, message, confirmText, cancelText, tone });

export const promptDialog = ({ title = "Reason", message = "", placeholder = "", minLength = 3, confirmText = "Save", tone = "warn" } = {}) =>
  show({ title, message, confirmText, tone, input: { placeholder, minLength } });
