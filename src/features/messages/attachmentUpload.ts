/**
 * @file attachmentUpload.ts
 * @description Chat attachment upload: presign -> PUT the bytes to the returned uploadUrl with ONLY the
 * returned headers (no bearer token) -> confirm. Returns the key to pass as attachmentKeys when sending.
 */
import { messagesClient } from "./client";

export interface UploadedChatAttachment {
  key: string;
  fileType: string;
  fileSizeBytes: number;
  fileName: string;
}

export async function uploadChatAttachment(conversationId: string, file: File): Promise<UploadedChatAttachment> {
  const fileType = file.type;
  const fileSizeBytes = file.size;
  const presign = await messagesClient.presignAttachment({
    conversationId,
    fileName: file.name,
    fileType,
    fileSizeBytes,
  });
  const { uploadUrl, key, method, headers } = presign.data;

  const put = await fetch(uploadUrl, { method: method || "PUT", headers: { ...(headers ?? {}) }, body: file });
  if (!put.ok) throw new Error(`Upload failed (${put.status})`);

  const confirm = await messagesClient.confirmAttachment({ conversationId, key, fileType, fileSizeBytes });
  if (confirm.data && confirm.data.confirmed === false) throw new Error("The file was rejected by the server.");
  return { key, fileType, fileSizeBytes, fileName: file.name };
}
