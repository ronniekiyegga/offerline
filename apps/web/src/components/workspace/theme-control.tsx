"use client";

import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

import { DesignIcon } from "./design-icon";
import { focusRing } from "./primitives";

const KEY = "offerline-theme";
const EVENT = "offerline-theme-change";

function snapshot() {
  return document.documentElement.classList.contains("dark");
}

function subscribe(notify: () => void) {
  function sync() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "light" || saved === "dark") {
        document.documentElement.classList.toggle("dark", saved === "dark");
      }
    } catch {
      notify();
      return;
    }
    notify();
  }
  sync();
  window.addEventListener("storage", sync);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener(EVENT, notify);
  };
}

export function ThemeControl() {
  const dark = useSyncExternalStore(subscribe, snapshot, () => true);
  return (
    <button
      type="button"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => {
        document.documentElement.classList.toggle("dark", !dark);
        try {
          localStorage.setItem(KEY, dark ? "light" : "dark");
        } catch {
          window.dispatchEvent(new Event(EVENT));
          return;
        }
        window.dispatchEvent(new Event(EVENT));
      }}
      className={cn("grid size-8 shrink-0 place-items-center rounded-[6px] border border-edge bg-chip", focusRing)}
    >
      <DesignIcon name="theme" />
    </button>
  );
}
