"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("c92-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to Newsprint light theme" : "Switch to Warm Carbon dark theme"}
      title={dark ? "Newsprint (Light)" : "Warm Carbon (Dark)"}
      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--rule)] bg-transparent px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
    >
      {dark ? (
        <>
          <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Paper</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Ink</span>
        </>
      )}
    </button>
  );
}
