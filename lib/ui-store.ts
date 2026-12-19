"use client";

/** Small UI-state store: board filters, view mode, open task, command menu. */
import { useSyncExternalStore } from "react";
import { EMPTY_FILTERS, type TaskFilters } from "./selectors";

export type BoardView = "board" | "list";

type UiState = {
  filters: TaskFilters;
  view: BoardView;
  openTaskId: string | null;
  commandOpen: boolean;
  shortcutsOpen: boolean;
};

const VIEW_KEY = "meeting-action-tracker:view";

let ui: UiState = {
  filters: EMPTY_FILTERS,
  view: "board",
  openTaskId: null,
  commandOpen: false,
  shortcutsOpen: false,
};
let viewLoaded = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function getUi(): UiState {
  if (!viewLoaded && typeof window !== "undefined") {
    viewLoaded = true;
    const saved = window.localStorage.getItem(VIEW_KEY);
    if (saved === "list" || saved === "board") ui = { ...ui, view: saved };
  }
  return ui;
}

const SERVER_UI: UiState = ui;

export function useUi<T>(selector: (s: UiState) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => selector(getUi()),
    () => selector(SERVER_UI),
  );
}

export function setFilters(update: Partial<TaskFilters> | ((f: TaskFilters) => TaskFilters)) {
  const next = typeof update === "function" ? update(ui.filters) : { ...ui.filters, ...update };
  ui = { ...ui, filters: next };
  emit();
}

export function resetFilters(preset: Partial<TaskFilters> = {}) {
  ui = { ...ui, filters: { ...EMPTY_FILTERS, ...preset } };
  emit();
}

export function setView(view: BoardView) {
  ui = { ...ui, view };
  window.localStorage.setItem(VIEW_KEY, view);
  emit();
}

export function openTask(id: string | null) {
  ui = { ...ui, openTaskId: id };
  emit();
}

export function setCommandOpen(open: boolean) {
  ui = { ...ui, commandOpen: open };
  emit();
}

export function setShortcutsOpen(open: boolean) {
  ui = { ...ui, shortcutsOpen: open };
  emit();
}
