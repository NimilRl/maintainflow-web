"use client";

/**
 * @file theme-switcher.tsx
 * @description Theme Switcher supporting both full pill-group (desktop >=1024px)
 * and compact dropdown mode (mobile/tablet <1024px or avatar menu).
 * Uses useSyncExternalStore for pristine SSR/client hydration without cascading setState.
 */

import * as React from "react";
import { ChevronDown, Moon, Sun } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type ThemeId = "warm" | "ocean" | "graphite" | "forest" | "indigo" | "slate" | "burgundy" | "light";

export const THEMES: { id: ThemeId; label: string; bg: string; brand: string }[] = [
  { id: "warm", label: "Warm Paper", bg: "#F5EFE6", brand: "#0D6D66" },
  { id: "ocean", label: "Ocean", bg: "#0F2038", brand: "#1D4ED8" },
  { id: "graphite", label: "Graphite", bg: "#232321", brand: "#C2410C" },
  { id: "forest", label: "Forest", bg: "#E3ECE4", brand: "#15803D" },
  { id: "indigo", label: "Indigo", bg: "#F4F5FA", brand: "#4F46E5" },
  { id: "slate", label: "Slate", bg: "#F8FAFC", brand: "#0F172A" },
  { id: "burgundy", label: "Burgundy", bg: "#2A1519", brand: "#9F1239" },
  { id: "light", label: "Light", bg: "#FFFFFF", brand: "#334155" },
];

const THEME_KEY = "mf-theme";
const MODE_KEY = "mf-mode";

export function applyTheme(theme: ThemeId, dark: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "warm") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
  root.classList.toggle("dark", dark);
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("mf-theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("mf-theme-change", callback);
  };
}

function getThemeSnapshot(): ThemeId {
  if (typeof window === "undefined") return "warm";
  try {
    const t = localStorage.getItem(THEME_KEY) as ThemeId;
    return THEMES.some((x) => x.id === t) ? t : "warm";
  } catch {
    return "warm";
  }
}

function getModeSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(MODE_KEY) === "dark";
  } catch {
    return false;
  }
}

function getServerTheme(): ThemeId {
  return "warm";
}

function getServerMode(): boolean {
  return false;
}

/**
 * Determines which ThemeSwitcher visual variant to render based on available width.
 * Pure function — exported for unit testing.
 * @param width - viewport or container width in px
 * @returns "full" | "topbar-compact" | "hidden"
 */
export function selectThemeSwitcherVariant(
  width: number
): "full" | "topbar-compact" | "hidden" {
  if (width >= 1280) return "full";
  if (width >= 1024) return "topbar-compact";
  return "hidden";
}

export interface ThemeSwitcherProps {
  variant?: "full" | "compact" | "topbar-compact" | "auto";
  className?: string;
}

export function ThemeSwitcher({ variant = "auto", className }: ThemeSwitcherProps) {
  const theme = React.useSyncExternalStore(subscribe, getThemeSnapshot, getServerTheme);
  const dark = React.useSyncExternalStore(subscribe, getModeSnapshot, getServerMode);

  React.useEffect(() => {
    applyTheme(getThemeSnapshot(), getModeSnapshot());
  }, []);

  const pick = (next: ThemeId) => {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    applyTheme(next, dark);
    window.dispatchEvent(new Event("mf-theme-change"));
  };

  const toggleMode = () => {
    const next = !dark;
    try {
      localStorage.setItem(MODE_KEY, next ? "dark" : "light");
    } catch {}
    applyTheme(theme, next);
    window.dispatchEvent(new Event("mf-theme-change"));
  };

  const activeTheme = THEMES.find((t) => t.id === theme) || THEMES[0];

  // Compact dropdown variant (for mobile topbar or avatar dropdown menu)
  if (variant === "compact") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            "flex items-center justify-between w-full h-9 px-3 text-xs font-medium rounded-md border border-border bg-card hover:bg-accent text-foreground transition-colors cursor-pointer select-none",
            className
          )}
          aria-label="Theme switcher"
        >
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-3.5 w-3.5 rounded-full border border-border shrink-0"
              style={{
                background: `linear-gradient(135deg, ${activeTheme.bg} 50%, ${activeTheme.brand} 50%)`,
              }}
            />
            <span className="truncate">{activeTheme.label}</span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground opacity-70" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 shadow-floating border-border">
          <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Theme ({THEMES.length} options)
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {THEMES.map((t) => (
            <DropdownMenuItem
              key={t.id}
              onClick={() => pick(t.id)}
              className={cn(
                "flex items-center justify-between text-xs cursor-pointer",
                t.id === theme && "bg-accent font-semibold text-primary"
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-3.5 w-3.5 rounded-full border border-border shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${t.bg} 50%, ${t.brand} 50%)`,
                  }}
                />
                <span>{t.label}</span>
              </div>
              {t.id === theme && <span className="text-[10px] text-primary font-bold">✓</span>}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={toggleMode}
            className="flex items-center justify-between text-xs cursor-pointer font-medium"
          >
            <div className="flex items-center gap-2">
              {dark ? (
                <Sun className="w-3.5 h-3.5 text-warning" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-muted-foreground" />
              )}
              <span>{dark ? "Light Mode" : "Dark Mode"}</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">
              {dark ? "Dark" : "Light"}
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // Topbar-compact: icon button + dropdown for lg–xl range (1024–1279px)
  if (variant === "topbar-compact") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            "inline-flex items-center gap-1 h-8 px-2 rounded-md border border-border bg-card hover:bg-accent text-foreground transition-colors cursor-pointer select-none",
            className
          )}
          aria-label={`Theme: ${activeTheme.label}${dark ? ", dark mode" : ", light mode"}`}
        >
          <span
            className="inline-block h-4 w-4 rounded-full border border-border shrink-0"
            style={{
              background: `linear-gradient(135deg, ${activeTheme.bg} 50%, ${activeTheme.brand} 50%)`,
            }}
            aria-hidden="true"
          />
          <ChevronDown className="w-3 h-3 text-muted-foreground opacity-70 shrink-0" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" className="w-48 shadow-floating border-border">
          <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Theme ({THEMES.length} options)
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {THEMES.map((t) => (
            <DropdownMenuItem
              key={t.id}
              onClick={() => pick(t.id)}
              className={cn(
                "flex items-center justify-between text-xs cursor-pointer",
                t.id === theme && "bg-accent font-semibold text-primary"
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-3.5 w-3.5 rounded-full border border-border shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${t.bg} 50%, ${t.brand} 50%)`,
                  }}
                />
                <span>{t.label}</span>
              </div>
              {t.id === theme && <span className="text-[10px] text-primary font-bold">✓</span>}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={toggleMode}
            className="flex items-center justify-between text-xs cursor-pointer font-medium"
          >
            <div className="flex items-center gap-2">
              {dark ? (
                <Sun className="w-3.5 h-3.5 text-warning" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-muted-foreground" />
              )}
              <span>{dark ? "Light Mode" : "Dark Mode"}</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">
              {dark ? "Dark" : "Light"}
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // Full pill group variant (>=1280px when auto; always when variant="full")
  return (
    <div
      className={cn(
        "items-center gap-1 rounded-md border border-border bg-card p-1",
        variant === "auto" ? "hidden xl:flex" : "flex",
        className
      )}
      role="group"
      aria-label="Theme"
    >
      {THEMES.map((t) => {
        const active = t.id === theme;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => pick(t.id)}
            aria-pressed={active}
            title={t.label}
            className={
              "flex h-7 items-center gap-1.5 rounded-sm px-2 text-xs font-medium transition-colors cursor-pointer " +
              (active
                ? "bg-accent text-foreground ring-1 ring-ring"
                : "text-muted-foreground hover:bg-muted hover:text-foreground")
            }
          >
            <span
              className="inline-block h-4 w-4 rounded-full border border-border shrink-0"
              style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.brand} 50%)` }}
            />
            <span className="hidden xl:inline">{t.label}</span>
          </button>
        );
      })}
      <span className="mx-1 h-5 w-px bg-border" />
      <button
        type="button"
        onClick={toggleMode}
        aria-pressed={dark}
        className="h-7 rounded-sm px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
      >
        {dark ? "Dark" : "Light"}
      </button>
    </div>
  );
}

export default ThemeSwitcher;