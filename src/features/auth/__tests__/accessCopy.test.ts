/**
 * @file accessCopy.test.ts
 * @description Every string in the "access" i18n namespace exists in en, es and fr and is non-empty.
 */
import { describe, it, expect } from "vitest";
import en from "@/i18n/messages/en.json";
import es from "@/i18n/messages/es.json";
import fr from "@/i18n/messages/fr.json";

function leafPaths(obj: unknown, prefix = ""): string[] {
  if (typeof obj === "string") return [prefix];
  if (typeof obj !== "object" || obj === null) return [];
  return Object.entries(obj).flatMap(([k, v]) => leafPaths(v, prefix ? `${prefix}.${k}` : k));
}

function read(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);
}

describe("access copy", () => {
  const paths = leafPaths(en.access);
  it("has strings", () => expect(paths.length).toBeGreaterThan(0));

  it.each([
    ["es", es],
    ["fr", fr],
  ])("%s has every en key, translated", (_lang, dict) => {
    for (const p of paths) {
      const v = read(dict.access, p);
      expect(typeof v === "string" && v.trim().length > 0, `${_lang}.access.${p}`).toBe(true);
      expect(v, `${_lang}.access.${p} must differ from English`).not.toBe(read(en.access, p));
    }
    expect(leafPaths(dict.access).sort()).toEqual([...paths].sort());
  });
});
