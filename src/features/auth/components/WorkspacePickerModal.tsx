/**
 * @file WorkspacePickerModal.tsx
 * @description Workspace selection modal presented when a multi-tenant user encounters HTTP 409 TENANT_REQUIRED.
 * Allows choosing from known workspaces or typing a workspace slug, with full cancel and error handling.
 */
"use client";

import React, { useState, useEffect } from "react";
import { Building2, Check, Loader2, Plus, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { KnownWorkspace } from "../utils/workspaceStorage";

export interface WorkspacePickerModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
  knownWorkspaces: KnownWorkspace[];
  onSelectWorkspace: (slug: string) => Promise<void>;
  isLoading?: boolean;
}

export function WorkspacePickerModal({
  isOpen,
  onOpenChange,
  email,
  knownWorkspaces,
  onSelectWorkspace,
  isLoading = false,
}: WorkspacePickerModalProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [customSlug, setCustomSlug] = useState<string>("");
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Set default selection when modal opens.
  // startTransition satisfies react-hooks/set-state-in-effect (low-priority update).
  useEffect(() => {
    if (isOpen) {
      React.startTransition(() => {
        setError(null);
        if (knownWorkspaces.length > 0) {
          setSelectedSlug(knownWorkspaces[0].slug);
          setIsCustomMode(false);
        } else {
          setSelectedSlug("");
          setIsCustomMode(true);
        }
        setCustomSlug("");
      });
    }
  }, [isOpen, knownWorkspaces]);

  const handleSelectPredefined = (slug: string) => {
    setSelectedSlug(slug);
    setIsCustomMode(false);
    setError(null);
  };

  const handleCustomSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, "");
    setCustomSlug(val);
    setSelectedSlug(val);
    setError(null);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalSlug = isCustomMode ? customSlug.trim() : selectedSlug.trim();
    if (!finalSlug) {
      setError("Please select or enter a workspace slug.");
      return;
    }

    try {
      setError(null);
      await onSelectWorkspace(finalSlug);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to authenticate into this workspace. Please check the slug.");
      }
    }
  };

  const effectiveSlug = isCustomMode ? customSlug.trim() : selectedSlug.trim();

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md p-6 max-h-[90vh] overflow-y-auto"
        showCloseButton={!isLoading}
      >
        <DialogHeader className="space-y-2 text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                Select Workspace
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Multiple accounts match <span className="font-medium text-foreground">{email}</span>. Choose which workspace to sign in to:
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {knownWorkspaces.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground/80">
                Available Workspaces
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {knownWorkspaces.map((ws) => {
                  const isSelected = !isCustomMode && selectedSlug === ws.slug;
                  return (
                    <button
                      key={ws.slug}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSelectPredefined(ws.slug)}
                      className={`flex items-center justify-between w-full p-3 rounded-lg border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border/80 hover:border-border hover:bg-muted/40"
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0 pr-2">
                        <p className="text-sm font-medium text-foreground truncate">
                          {ws.name}
                        </p>
                        <p className="text-xs text-muted-foreground font-mono truncate">
                          {ws.slug}
                        </p>
                      </div>
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted-foreground/30"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Option to type custom slug */}
          <div className="space-y-2 pt-1 border-t border-border/50">
            {knownWorkspaces.length > 0 && (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setIsCustomMode(true);
                  setSelectedSlug(customSlug);
                }}
                className="flex items-center gap-1.5 text-xs text-primary hover:underline font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enter a different workspace slug</span>
              </button>
            )}

            {(isCustomMode || knownWorkspaces.length === 0) && (
              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="custom-workspace-slug"
                  className="text-xs font-medium text-foreground/80"
                >
                  Workspace Slug
                </label>
                <Input
                  id="custom-workspace-slug"
                  type="text"
                  autoFocus={isCustomMode || knownWorkspaces.length === 0}
                  disabled={isLoading}
                  value={customSlug}
                  onChange={handleCustomSlugChange}
                  placeholder="e.g. acme-industrial"
                  className="h-9 text-sm font-mono"
                />
                <p className="text-[11px] text-muted-foreground">
                  The unique company slug for your organization.
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="mt-4 pt-3 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isLoading}
              onClick={() => onOpenChange(false)}
              className="text-xs h-9 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!effectiveSlug || isLoading}
              className="text-xs h-9 gap-1.5 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : (
                <span>Continue to Workspace</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default WorkspacePickerModal;
