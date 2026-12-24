/**
 * @file useComposerAttachments.ts
 * @description Files selected in the chat composer: validates (same rules as features/attachments), uploads
 * each one (presign -> PUT -> confirm) and tracks status so Send can wait for it. Max 10 files.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { validateAttachmentFile } from "@/features/attachments/hooks/useAttachments";
import { uploadChatAttachment } from "../attachmentUpload";

export const MAX_CHAT_ATTACHMENTS = 10;

export interface ComposerAttachment {
  id: string;
  file: File;
  status: "uploading" | "done" | "failed";
  key?: string;
  error?: string;
  /** blob: URL for image thumbnails */
  previewUrl?: string;
}

export function useComposerAttachments(conversationId: string) {
  const [items, setItems] = useState<ComposerAttachment[]>([]);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  const blobUrls = useRef<string[]>([]);
  const convRef = useRef(conversationId);

  // New conversation: drop the selection (uploads belong to one conversation).
  useEffect(() => {
    if (convRef.current !== conversationId) {
      convRef.current = conversationId;
      setItems([]);
    }
  }, [conversationId]);

  useEffect(() => {
    const urls = blobUrls.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const run = useCallback(
    async (id: string, file: File) => {
      const cid = convRef.current;
      try {
        const up = await uploadChatAttachment(cid, file);
        if (convRef.current !== cid) return;
        setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status: "done", key: up.key, error: undefined } : i)));
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed";
        setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status: "failed", error: message } : i)));
      }
    },
    []
  );

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      let room = MAX_CHAT_ATTACHMENTS - itemsRef.current.length;
      const accepted: ComposerAttachment[] = [];
      for (const file of list) {
        if (room <= 0) {
          toast.error(`You can attach up to ${MAX_CHAT_ATTACHMENTS} files to one message.`);
          break;
        }
        const problem = validateAttachmentFile(file);
        if (problem) {
          toast.error(problem);
          continue;
        }
        const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
        if (previewUrl) blobUrls.current.push(previewUrl);
        accepted.push({ id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`, file, status: "uploading", previewUrl });
        room -= 1;
      }
      if (accepted.length === 0) return;
      setItems((prev) => [...prev, ...accepted]);
      accepted.forEach((a) => void run(a.id, a.file));
    },
    [run]
  );

  const remove = useCallback((id: string) => setItems((prev) => prev.filter((i) => i.id !== id)), []);

  const retry = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((i) => i.id === id);
      if (!item) return;
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status: "uploading", error: undefined } : i)));
      void run(id, item.file);
    },
    [run]
  );

  /** Clears the selection after a send (blob previews stay valid for the optimistic bubble). */
  const clear = useCallback(() => setItems([]), []);

  return {
    items,
    addFiles,
    remove,
    retry,
    clear,
    isUploading: items.some((i) => i.status === "uploading"),
    hasFailed: items.some((i) => i.status === "failed"),
    ready: items.filter((i) => i.status === "done" && i.key),
  };
}
