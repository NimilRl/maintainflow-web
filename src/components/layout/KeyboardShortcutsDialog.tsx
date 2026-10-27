/**
 * @file KeyboardShortcutsDialog.tsx
 * @description Global keyboard shortcut cheat sheet dialog.
 * Triggered by pressing '?' anywhere in the authenticated app shell, or by clicking the Topbar help trigger.
 * Built with Base UI Dialog primitives and Calm Precision aesthetics.
 */
"use client";

import React, { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useUiStore } from "@/stores/uiStore";
import { Command, Navigation, Zap, HelpCircle } from "lucide-react";

interface ShortcutItem {
  keys: string[];
  description: string;
}

interface ShortcutSection {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcuts: ShortcutItem[];
}

const SHORTCUT_SECTIONS: ShortcutSection[] = [
  {
    title: "Navigation",
    icon: Navigation,
    shortcuts: [
      { keys: ["G", "W"], description: "Go to Work Orders" },
      { keys: ["G", "A"], description: "Go to Assets" },
      { keys: ["G", "P"], description: "Go to Parts" },
      { keys: ["G", "R"], description: "Go to Requests" },
      { keys: ["G", "S"], description: "Go to Settings" },
    ],
  },
  {
    title: "Actions & Creation",
    icon: Zap,
    shortcuts: [
      { keys: ["C"], description: "Create new work order" },
      { keys: ["/"], description: "Quick search anywhere" },
      { keys: ["Ctrl", "K"], description: "Command search palette" },
      { keys: ["?"], description: "Toggle this shortcut cheat sheet" },
    ],
  },
  {
    title: "General & Modals",
    icon: Command,
    shortcuts: [
      { keys: ["Esc"], description: "Close modal / cancel prompt" },
      { keys: ["Enter"], description: "Submit form / confirm action" },
      { keys: ["Tab"], description: "Next interactive element" },
    ],
  },
];

export function KeyboardShortcutsDialog() {
  const router = useRouter();
  const { shortcutsModalOpen, setShortcutsModalOpen, toggleShortcutsModal } = useUiStore();
  const lastKeyRef = useRef<string | null>(null);
  const keyTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcut keys if user is typing in an input, textarea, select, or editable element
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      // Check for '?' key to toggle cheat sheet
      if (e.key === "?" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleShortcutsModal();
        return;
      }

      // If modal is open, let Escape or standard navigation handle it
      if (shortcutsModalOpen) return;

      // Handle '/' for global search
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const searchBtn = document.querySelector<HTMLButtonElement>(
          'button[aria-label="Open global search"]'
        );
        if (searchBtn) {
          searchBtn.click();
        }
        return;
      }

      // Handle 'C' or 'c' for New Work Order
      if ((e.key === "c" || e.key === "C") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        router.push("/work-orders");
        // Open create dialog if on work orders or wait for navigation
        setTimeout(() => {
          const newWoBtn = document.querySelector<HTMLButtonElement>(
            'button:has-text("New work order")'
          ) || Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(
            (b) => b.textContent?.includes("New work order")
          );
          newWoBtn?.click();
        }, 150);
        return;
      }

      // Handle Sequence 'G' then key
      const keyLower = e.key.toLowerCase();
      if (lastKeyRef.current === "g") {
        lastKeyRef.current = null;
        if (keyTimerRef.current) clearTimeout(keyTimerRef.current);

        switch (keyLower) {
          case "w":
            e.preventDefault();
            router.push("/work-orders");
            return;
          case "a":
            e.preventDefault();
            router.push("/assets");
            return;
          case "p":
            e.preventDefault();
            router.push("/parts");
            return;
          case "r":
            e.preventDefault();
            router.push("/requests");
            return;
          case "s":
            e.preventDefault();
            router.push("/settings");
            return;
        }
      }

      if (keyLower === "g" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        lastKeyRef.current = "g";
        if (keyTimerRef.current) clearTimeout(keyTimerRef.current);
        keyTimerRef.current = setTimeout(() => {
          lastKeyRef.current = null;
        }, 1000);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (keyTimerRef.current) clearTimeout(keyTimerRef.current);
    };
  }, [router, shortcutsModalOpen, toggleShortcutsModal]);

  return (
    <Dialog open={shortcutsModalOpen} onOpenChange={setShortcutsModalOpen}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto p-5 sm:p-6 shadow-floating border-border/80">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-7 h-7 rounded-md bg-primary/10 text-primary">
              <HelpCircle className="w-4 h-4" />
            </div>
            <DialogTitle className="text-base font-bold tracking-tight text-foreground">
              Keyboard Shortcuts
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Navigate MaintainFlow faster using quick keyboard commands
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {SHORTCUT_SECTIONS.map((section) => {
            const SectionIcon = section.icon;
            return (
              <div key={section.title} className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <SectionIcon className="w-3.5 h-3.5 opacity-70" />
                  <span>{section.title}</span>
                </div>

                <div className="rounded-lg border border-border/70 bg-muted/20 divide-y divide-border/50 overflow-hidden">
                  {section.shortcuts.map((shortcut, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <span className="text-foreground/90 font-medium">
                        {shortcut.description}
                      </span>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        {shortcut.keys.map((k, kIdx) => (
                          <React.Fragment key={kIdx}>
                            {kIdx > 0 && (
                              <span className="text-[10px] text-muted-foreground/60 px-0.5">
                                +
                              </span>
                            )}
                            <kbd className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded border border-border bg-card text-[11px] font-mono font-medium text-foreground shadow-2xs select-none">
                              {k}
                            </kbd>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 text-center border-t border-border/50">
          <p className="text-[11px] text-muted-foreground">
            Press <kbd className="px-1 py-0.5 rounded border border-border bg-muted text-[10px] font-mono">Esc</kbd> anytime to close this cheat sheet
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default KeyboardShortcutsDialog;
