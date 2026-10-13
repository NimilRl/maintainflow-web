/**
 * @file api-sync.ts
 * Downloads the live API spec, diffs it against the committed swagger.json,
 * and regenerates TypeScript types. Exits non-zero with a readable message if
 * the spec has changed so CI catches spec drift.
 *
 * Usage: tsx scripts/api-sync.ts
 */

import { execSync } from "child_process";
import { readFileSync, writeFileSync } from "fs";
import { createHash } from "crypto";
import path from "path";

const SPEC_URL = "https://eliteserver.tail46b86c.ts.net:8443/api/docs-json";
const COMMITTED_SPEC = path.resolve("docs/audit/api/swagger.json");
const GENERATED_TYPES = path.resolve("src/lib/api/types.generated.ts");

function sha256(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

function summariseDiff(committed: object, downloaded: object): string {
  const lines: string[] = [];
  const a = committed as Record<string, unknown>;
  const b = downloaded as Record<string, unknown>;

  const aPaths = new Set(Object.keys((a.paths as object) ?? {}));
  const bPaths = new Set(Object.keys((b.paths as object) ?? {}));

  const added = [...bPaths].filter((p) => !aPaths.has(p));
  const removed = [...aPaths].filter((p) => !bPaths.has(p));

  if (added.length) lines.push(`  + ${added.length} new path(s): ${added.slice(0, 5).join(", ")}${added.length > 5 ? " …" : ""}`);
  if (removed.length) lines.push(`  - ${removed.length} removed path(s): ${removed.slice(0, 5).join(", ")}${removed.length > 5 ? " …" : ""}`);

  const aSchemas = new Set(Object.keys((a.components as Record<string, unknown>)?.schemas as object ?? {}));
  const bSchemas = new Set(Object.keys((b.components as Record<string, unknown>)?.schemas as object ?? {}));
  const addedSchemas = [...bSchemas].filter((s) => !aSchemas.has(s));
  const removedSchemas = [...aSchemas].filter((s) => !bSchemas.has(s));

  if (addedSchemas.length) lines.push(`  + ${addedSchemas.length} new schema(s): ${addedSchemas.slice(0, 5).join(", ")}${addedSchemas.length > 5 ? " …" : ""}`);
  if (removedSchemas.length) lines.push(`  - ${removedSchemas.length} removed schema(s): ${removedSchemas.slice(0, 5).join(", ")}${removedSchemas.length > 5 ? " …" : ""}`);

  if (!lines.length) lines.push("  (content changed but path/schema sets are identical — likely description or example updates)");
  return lines.join("\n");
}

async function main() {
  console.log(`⬇  Downloading spec from ${SPEC_URL} …`);

  let downloadedText: string;
  try {
    const res = await fetch(SPEC_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
    downloadedText = await res.text();
  } catch (err) {
    console.error(`❌  Download failed: ${(err as Error).message}`);
    process.exit(1);
  }

  // Validate JSON
  let downloaded: object;
  try {
    downloaded = JSON.parse(downloadedText);
  } catch {
    console.error("❌  Downloaded spec is not valid JSON.");
    process.exit(1);
  }

  const committedText = readFileSync(COMMITTED_SPEC, "utf8");
  const committed = JSON.parse(committedText) as object;

  const committedHash = sha256(committedText);
  const downloadedNormalised = JSON.stringify(downloaded, null, 2);
  const downloadedHash = sha256(downloadedNormalised);

  if (committedHash !== downloadedHash) {
    console.error("⚠️  The live API spec has changed since the committed swagger.json.\n");
    console.error("Changes detected:");
    console.error(summariseDiff(committed, downloaded));
    console.error(
      "\nTo accept the new spec:\n" +
      "  1. Save the downloaded spec:  copy the output above or re-run and pipe to docs/audit/api/swagger.json\n" +
      "  2. Regenerate types:          pnpm api:sync (after accepting)\n" +
      "  3. Update the audit docs:     docs/audit/api/swagger-summary.md\n" +
      "  4. Commit both files.\n"
    );
    // Save a temporary copy for inspection
    const tempPath = path.resolve("docs/audit/api/swagger-downloaded.json");
    writeFileSync(tempPath, downloadedNormalised, "utf8");
    console.error(`Downloaded spec saved to: ${tempPath}`);
    process.exit(1);
  }

  console.log("✅  Spec unchanged — regenerating TypeScript types …");

  try {
    execSync(
      `node "node_modules/.bin/openapi-typescript.cmd" "${COMMITTED_SPEC}" -o "${GENERATED_TYPES}"`,
      { stdio: "inherit" }
    );
  } catch {
    // On non-Windows the .cmd won't exist; try the bare binary
    execSync(
      `node "node_modules/.bin/openapi-typescript" "${COMMITTED_SPEC}" -o "${GENERATED_TYPES}"`,
      { stdio: "inherit" }
    );
  }

  console.log(`✅  Types written to ${GENERATED_TYPES}`);
}

main();
