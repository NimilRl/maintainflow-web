/**
 * @file uiStore.ts
 * @description Zustand store for global client UI state.
 * Controls sidebar collapse state, active filters, and table/calendar/board view modes.
 */
import { create } from "zustand";

export type ViewMode = "table" | "calendar" | "workload" | "board";

export interface UiState {
  sidebarCollapsed: boolean;
  activeViewMode: ViewMode;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setViewMode: (mode: ViewMode) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  activeViewMode: "table",

  toggleSidebar: () =>
    set((state) => ({
      sidebarCollapsed: !state.sidebarCollapsed,
    })),

  setSidebarCollapsed: (collapsed) =>
    set({
      sidebarCollapsed: collapsed,
    }),

  setViewMode: (mode) =>
    set({
      activeViewMode: mode,
    }),
}));
