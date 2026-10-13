/**
 * Shared scratch-path helper for every script that writes files.
 * Why: agents and scripts must never write outside the repo (no ~/Desktop, no /tmp).
 * Screenshots, logs and probes go to <repo>/.scratch/<topic>/, which is git-ignored.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Absolute path of <repo>/.scratch (git-ignored). */
export const SCRATCH_DIR = path.resolve(here, "..", ".scratch");

/** Returns <repo>/.scratch/<card>/<parts...>, creating the card folder first. */
export function scratchPath(card, ...parts) {
  const dir = path.join(SCRATCH_DIR, card);
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, ...parts);
}
