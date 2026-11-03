/**
 * @file accessCopy.ts
 * @description Copy for permission-driven UI states (no-access screens, locked controls). The strings live
 * in the i18n files (src/i18n/messages/{en,es,fr}.json, namespace "access"); the app renders English
 * today, so this reads en.json directly, the same way features/today/copy.ts does.
 */
import en from "@/i18n/messages/en.json";

export const ACCESS_COPY = en.access;
