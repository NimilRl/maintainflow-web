/**
 * @file NewMessageDialog.tsx
 * @description Dialog (desktop) and full-screen Sheet (mobile) for starting direct messages
 * and creating group channels adhering strictly to F7 specifications:
 * - Direct mode: debounced search, directory cursor pagination, instant existing-thread navigation, race-safe POST.
 * - Group mode: 1-80 char title with counter, multi-select removable chips, member cap inline, permission gating.
 * - Zero hardcoded hex colors, 44px tap targets, 16px touch inputs, accessible keyboard navigation.
 */
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Search, X, Users, MessageSquare, AlertCircle, Loader2, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/stores/authStore";
import { useCan } from "@/features/auth/hooks/useCan";
import { useInfiniteDirectory } from "../hooks/useMessagesQueries";
import { messagesClient } from "../client";
import { messagesKeys } from "../keys";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import type { DirectoryUser } from "../types";

export interface NewMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: "direct" | "group";
  onSelectConversation: (conversationId: string) => void;
}

const MAX_GROUP_MEMBERS = 50;

function useIsMobile(breakpoint: number = 640) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const check = () => setIsMobile(window.innerWidth < breakpoint);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [breakpoint]);

  return isMobile;
}

export interface NewMessageModalBodyProps {
  open?: boolean;
  initialMode: "direct" | "group";
  canCreateGroup: boolean;
  onSelectConversation: (conversationId: string) => void;
  onClose: () => void;
}

export function NewMessageModalBody({
  open = false,
  initialMode,
  canCreateGroup,
  onSelectConversation,
  onClose,
}: NewMessageModalBodyProps) {
  const queryClient = useQueryClient();

  const [mode, setMode] = useState<"direct" | "group">(
    initialMode === "group" && canCreateGroup ? "group" : "direct"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<DirectoryUser[]>([]);
  const [groupTitle, setGroupTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Debounce search input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Infinite directory query (only enabled when dialog is open)
  const {
    data: directoryData,
    isLoading: isDirLoading,
    isError: isDirError,
    error: dirError,
    refetch: refetchDirectory,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteDirectory({
    search: debouncedSearch || undefined,
    enabled: open,
  });

  const directoryUsers = useMemo(() => {
    if (!directoryData?.pages) return [];
    const flattened = directoryData.pages.flatMap((page) => page.data ?? []);
    return flattened.filter((u) => {
      const status = ((u as unknown as { status?: string }).status || "active").toLowerCase();
      return status !== "suspended" && status !== "invited";
    });
  }, [directoryData]);

  // Direct conversation selection
  const handleSelectDirectUser = async (targetUser: DirectoryUser) => {
    if (isSubmitting) return;
    setSubmitError(null);

    if (targetUser.existingDirectConversationId) {
      onSelectConversation(targetUser.existingDirectConversationId);
      onClose();
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await messagesClient.createConversation({
        type: "direct",
        recipientId: targetUser.id,
      });

      if (res?.data?.id) {
        queryClient.invalidateQueries({ queryKey: messagesKeys.conversations() });
        onSelectConversation(res.data.id);
        onClose();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start direct conversation.";
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle user for group
  const handleToggleGroupUser = (targetUser: DirectoryUser) => {
    setSelectedUsers((prev) => {
      const exists = prev.some((u) => u.id === targetUser.id);
      if (exists) {
        return prev.filter((u) => u.id !== targetUser.id);
      }
      if (prev.length >= MAX_GROUP_MEMBERS) {
        return prev;
      }
      return [...prev, targetUser];
    });
  };

  const handleRemoveChip = (userId: string) => {
    setSelectedUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  // Group submission
  const handleCreateGroup = async () => {
    const trimmedTitle = groupTitle.trim();
    if (!trimmedTitle || trimmedTitle.length > 80 || selectedUsers.length === 0 || isSubmitting) {
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const res = await messagesClient.createConversation({
        type: "group",
        title: trimmedTitle,
        participantIds: selectedUsers.map((u) => u.id),
      });

      if (res?.data?.id) {
        queryClient.invalidateQueries({ queryKey: messagesKeys.conversations() });
        onSelectConversation(res.data.id);
        onClose();
      }
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (status === 403) {
        setSubmitError(
          "Missing permissions to create group channels (requires messages.manage_channels)."
        );
      } else {
        const msg = err instanceof Error ? err.message : "Failed to create group channel.";
        setSubmitError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden space-y-4">
      {/* Mode Switcher Tabs */}
      <div className="flex items-center gap-1 p-1 bg-muted rounded-lg shrink-0">
        <button
          type="button"
          onClick={() => {
            setMode("direct");
            setSubmitError(null);
          }}
          className={cn(
            "flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[36px]",
            mode === "direct"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
          data-testid="mode-tab-direct"
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>Direct</span>
        </button>

        {canCreateGroup && (
          <button
            type="button"
            onClick={() => {
              setMode("group");
              setSubmitError(null);
            }}
            className={cn(
              "flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[36px]",
              mode === "group"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
            data-testid="mode-tab-group"
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>New group</span>
          </button>
        )}
      </div>

      {/* Error Alert */}
      {submitError && (
        <div
          role="alert"
          className="p-2.5 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs flex items-start gap-2 shrink-0 animate-in fade-in-0 duration-150"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-medium">{submitError}</p>
          </div>
          <button
            type="button"
            onClick={() => setSubmitError(null)}
            className="text-destructive/80 hover:text-destructive shrink-0 cursor-pointer p-0.5"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Group Form Fields */}
      {mode === "group" && (
        <div className="space-y-3 shrink-0">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="group-name-input" className="font-medium text-foreground">
                Group name <span className="text-destructive">*</span>
              </label>
              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums",
                  groupTitle.length > 70
                    ? "text-warning font-semibold"
                    : "text-muted-foreground"
                )}
              >
                {groupTitle.length}/80
              </span>
            </div>
            <input
              id="group-name-input"
              type="text"
              value={groupTitle}
              maxLength={80}
              onChange={(e) => setGroupTitle(e.target.value)}
              placeholder="e.g. Maintenance Shift Alpha"
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary text-[16px] sm:text-xs min-h-[40px]"
              data-testid="group-name-input"
            />
          </div>

          {/* Member Cap Counter & Selected Chips */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-foreground">Selected members</span>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {selectedUsers.length} / {MAX_GROUP_MEMBERS}
              </span>
            </div>

            {selectedUsers.length > 0 ? (
              <div
                className="flex flex-wrap gap-1.5 p-2 rounded-lg border border-border/70 bg-muted/30 max-h-24 overflow-y-auto"
                data-testid="selected-members-container"
              >
                {selectedUsers.map((u) => (
                  <span
                    key={u.id}
                    className="inline-flex items-center gap-1.5 py-0.5 pl-1.5 pr-1 rounded-md bg-background border border-border text-foreground text-xs shadow-2xs"
                    data-testid={`selected-member-chip-${u.id}`}
                  >
                    <Avatar className="w-4 h-4">
                      {u.avatarUrl && <AvatarImage src={u.avatarUrl} alt={u.name} />}
                      <AvatarFallback className="text-[9px]">
                        {u.name.slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="max-w-[100px] truncate text-[11px] font-medium">{u.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveChip(u.id)}
                      className="text-muted-foreground hover:text-foreground cursor-pointer rounded-xs p-0.5"
                      aria-label={`Remove ${u.name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground italic">
                Choose teammates below to add to the group.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Search Field */}
      <div className="relative shrink-0">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={mode === "direct" ? "Search teammates by name or email..." : "Add teammates..."}
          className="w-full pl-8 pr-8 py-2 text-xs rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary text-[16px] sm:text-xs min-h-[40px]"
          data-testid="directory-search-input"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Teammates List */}
      <div className="flex-1 overflow-y-auto space-y-1 min-h-[180px] max-h-[340px] pr-1">
        {isDirLoading && (
          <div className="p-8 text-center space-y-2 text-muted-foreground">
            <Loader2 className="w-5 h-5 mx-auto animate-spin text-primary" />
            <p className="text-xs">Loading teammates...</p>
          </div>
        )}

        {!isDirLoading && isDirError && (
          <div className="p-4 text-center rounded-lg border border-destructive/20 bg-destructive/5 text-destructive text-xs space-y-2 my-2">
            <AlertCircle className="w-5 h-5 mx-auto" />
            <p className="font-medium">
              {dirError instanceof Error ? dirError.message : "Failed to load directory"}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchDirectory()}
              className="text-xs min-h-[36px] cursor-pointer"
            >
              Retry
            </Button>
          </div>
        )}

        {!isDirLoading && !isDirError && directoryUsers.length === 0 && (
          <div className="p-8 text-center space-y-1 text-muted-foreground my-4">
            <Users className="w-6 h-6 mx-auto opacity-40 mb-2" />
            <p className="text-xs font-medium text-foreground">No teammates found</p>
            <p className="text-[11px]">
              {searchQuery ? `No results matching "${searchQuery}"` : "No other active teammates available."}
            </p>
          </div>
        )}

        {!isDirLoading &&
          !isDirError &&
          directoryUsers.map((item) => {
            const isSelected = selectedUsers.some((u) => u.id === item.id);
            const isOnline = item.presence === "online";

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (mode === "direct") {
                    handleSelectDirectUser(item);
                  } else {
                    handleToggleGroupUser(item);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (mode === "direct") handleSelectDirectUser(item);
                    else handleToggleGroupUser(item);
                  }
                }}
                className={cn(
                  "w-full flex items-center justify-between p-2.5 rounded-lg text-left transition-colors cursor-pointer select-none border min-h-[44px]",
                  isSelected
                    ? "bg-primary/10 border-primary/40 text-foreground"
                    : "border-transparent hover:bg-muted/50 text-foreground"
                )}
                data-testid={`teammate-row-${item.id}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <Avatar className="w-8 h-8">
                      {item.avatarUrl && <AvatarImage src={item.avatarUrl} alt={item.name} />}
                      <AvatarFallback className="text-xs font-medium">
                        {item.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {isOnline && (
                      <span
                        className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-background"
                        style={{ backgroundColor: "var(--success)" }}
                        aria-label="Online"
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-foreground truncate">{item.name}</span>
                      {item.role && (
                        <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0 font-normal">
                          {item.role}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{item.email}</p>
                  </div>
                </div>

                {mode === "group" && (
                  <div
                    className={cn(
                      "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                      isSelected
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-border bg-background"
                    )}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </div>
                )}
              </div>
            );
          })}

        {hasNextPage && (
          <div className="pt-2 text-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="text-xs text-muted-foreground hover:text-foreground cursor-pointer min-h-[36px]"
            >
              {isFetchingNextPage ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Loading more...
                </>
              ) : (
                "Load more teammates"
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Footer for Group Mode */}
      {mode === "group" && (
        <div className="pt-2 border-t border-border flex items-center justify-end gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs cursor-pointer min-h-[40px] px-3 font-medium"
          >
            Cancel
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleCreateGroup}
            disabled={!groupTitle.trim() || selectedUsers.length === 0 || isSubmitting}
            className="text-xs cursor-pointer min-h-[40px] px-4 font-medium"
            data-testid="create-group-submit-btn"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Creating...
              </>
            ) : (
              `Create group (${selectedUsers.length})`
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

export function NewMessageDialog({
  open,
  onOpenChange,
  initialMode = "direct",
  onSelectConversation,
}: NewMessageDialogProps) {
  const isMobile = useIsMobile();
  const { user } = useAuthStore();
  // Channel management: a KNOWN list without messages.manage_channels hides group creation even for
  // manager-and-above roles; unknown keeps the role check below.
  const manageChannels = useCan("messages.manage_channels");

  const canCreateGroup = useMemo(() => {
    if (!user) return false;
    if (manageChannels === false) return false;
    const role = (user.role || "").toLowerCase();
    const permissions: string[] = (user as unknown as { permissions?: string[] })?.permissions || [];
    return (
      role === "owner" ||
      role === "admin" ||
      role === "manager" ||
      permissions.includes("messages.manage_channels")
    );
  }, [user, manageChannels]);

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="h-[100dvh] w-full max-w-full rounded-none p-4 flex flex-col bg-card"
          data-testid="new-message-dialog"
        >
          <SheetHeader className="pb-2 border-b border-border shrink-0 text-left">
            <SheetTitle className="text-base font-semibold text-foreground">
              New message
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Start a direct conversation or create a group channel with teammates.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-hidden pt-3">
            {open && (
              <NewMessageModalBody
                open={open}
                key={initialMode}
                initialMode={initialMode}
                canCreateGroup={canCreateGroup}
                onSelectConversation={onSelectConversation}
                onClose={() => onOpenChange(false)}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md max-h-[85vh] flex flex-col p-5 bg-card"
        data-testid="new-message-dialog"
      >
        <DialogHeader className="pb-2 border-b border-border shrink-0">
          <DialogTitle className="text-base font-semibold text-foreground">
            New message
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Start a direct conversation or create a group channel with teammates.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-hidden pt-3">
          {open && (
            <NewMessageModalBody
              open={open}
              key={initialMode}
              initialMode={initialMode}
              canCreateGroup={canCreateGroup}
              onSelectConversation={onSelectConversation}
              onClose={() => onOpenChange(false)}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
