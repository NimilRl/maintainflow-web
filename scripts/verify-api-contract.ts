/**
 * @file verify-api-contract.ts
 * @description Contract verification script confirming that every API function in the frontend
 * (both generated Orval clients and manual client calls) targets a valid method and path in
 * docs/audit/api/swagger.json.
 *
 * Usage: node node_modules/tsx/dist/cli.mjs scripts/verify-api-contract.ts
 */

import fs from "fs";
import path from "path";

interface SwaggerSpec {
  paths: Record<string, Record<string, unknown>>;
}

const SWAGGER_PATH = path.resolve("docs/audit/api/swagger.json");

function normalizePath(p: string): string {
  return p
    .replace(/\/\$\{[^}]+\}/g, "/{param}")
    .replace(/\/\{[^}]+\}/g, "/{param}")
    .replace(/\/+$/, "")
    .trim();
}

function loadSpecOperations(): Map<string, string[]> {
  if (!fs.existsSync(SWAGGER_PATH)) {
    console.error(`❌ Swagger spec not found at ${SWAGGER_PATH}`);
    process.exit(1);
  }

  const content = fs.readFileSync(SWAGGER_PATH, "utf8");
  const spec: SwaggerSpec = JSON.parse(content);

  // Map normalized path -> list of HTTP methods (uppercase)
  const specMap = new Map<string, string[]>();

  for (const [rawPath, methodMap] of Object.entries(spec.paths)) {
    const norm = normalizePath(rawPath);
    const methods = Object.keys(methodMap)
      .filter((m) => ["get", "post", "put", "patch", "delete"].includes(m.toLowerCase()))
      .map((m) => m.toUpperCase());

    if (!specMap.has(norm)) {
      specMap.set(norm, []);
    }
    specMap.get(norm)!.push(...methods);
  }

  return specMap;
}

interface DiscoveredCall {
  file: string;
  line: number;
  fnName: string;
  method: string;
  rawPath: string;
  normalizedPath: string;
}

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== ".next" && entry.name !== "__tests__") {
        results.push(...collectSourceFiles(fullPath));
      }
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".d.ts")) {
      results.push(fullPath);
    }
  }

  return results;
}

function scanAllApiFunctions(): DiscoveredCall[] {
  const files = collectSourceFiles(path.resolve("src"));
  const calls: DiscoveredCall[] = [];

  for (const file of files) {
    const relFile = path.relative(process.cwd(), file);
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split("\n");

    // 1. Orval generated files: look for get...Url definitions
    const getUrlRegex = /export\s+const\s+(get([A-Za-z0-9_]+)Url)\s*=\s*\([^)]*\)\s*=>\s*\{([\s\S]*?)\n\};?/g;
    let match: RegExpExecArray | null;

    while ((match = getUrlRegex.exec(content)) !== null) {
      const baseName = match[2]; // e.g. AssetsControllerCreate
      const fnBody = match[3];

      // Extract path from return statement: return `...` or return '...'
      const pathMatch = /return\s+[^`'"]*[`'"](\/api\/v1\/[^`'"]+)[`'"]/.exec(fnBody);
      if (!pathMatch) continue;

      const rawPath = pathMatch[1].split("?")[0];
      const normalizedPath = normalizePath(rawPath);

      // Find line number of the getFnName
      const lineIndex = content.slice(0, match.index).split("\n").length;

      // In Orval, the executor function is named with the first letter lowercased:
      // e.g. getAssetsControllerCreateUrl -> assetsControllerCreate
      const executorName = baseName.charAt(0).toLowerCase() + baseName.slice(1);

      let method = "GET";
      const executorPattern = `export const ${executorName} = async`;
      const executorIdx = content.indexOf(executorPattern);
      if (executorIdx !== -1) {
        // Find end of executor function (stop before get...MutationKey or get...QueryKey or use...)
        const searchRegion = content.slice(executorIdx, executorIdx + 3000);
        const methodMatch = /method:\s*['"](GET|POST|PUT|PATCH|DELETE)['"]/i.exec(searchRegion);
        if (methodMatch) {
          method = methodMatch[1].toUpperCase();
        }
      }

      calls.push({
        file: relFile,
        line: lineIndex,
        fnName: executorName,
        method,
        rawPath,
        normalizedPath,
      });
    }

    // 2. Direct calls to customInstance or buildUrl outside generated Orval files
    if (!file.includes("generated")) {
      const directRegex = /(?:customInstance(?:<[^>]+>)?|buildUrl)\(\s*[`'"](\/api\/v1\/[^`'"]+)[`'"]/g;
      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        let directMatch: RegExpExecArray | null;
        directRegex.lastIndex = 0;
        while ((directMatch = directRegex.exec(lineText)) !== null) {
          const rawPath = directMatch[1].split("?")[0];
          const norm = normalizePath(rawPath);

          let method = "GET";
          const window = lines.slice(Math.max(0, i - 5), Math.min(lines.length, i + 8)).join(" ");
          const methodMatch = /method:\s*['"](GET|POST|PUT|PATCH|DELETE)['"]/i.exec(window);
          if (methodMatch) {
            method = methodMatch[1].toUpperCase();
          } else if (/DELETE/i.test(lineText)) {
            method = "DELETE";
          } else if (/POST/i.test(lineText)) {
            method = "POST";
          } else if (/PATCH/i.test(lineText)) {
            method = "PATCH";
          }

          calls.push({
            file: relFile,
            line: i + 1,
            fnName: "directCall",
            method,
            rawPath,
            normalizedPath: norm,
          });
        }
      }
    }
  }

  return calls;
}

function main() {
  console.log("🔍 Verifying frontend API calls against docs/audit/api/swagger.json …\n");

  const specOps = loadSpecOperations();
  const frontendCalls = scanAllApiFunctions();

  console.log(`Loaded ${specOps.size} unique endpoint paths from OpenAPI spec.`);
  console.log(`Found ${frontendCalls.length} API call sites across frontend source code.\n`);

  const uniqueCalls = new Map<string, DiscoveredCall[]>();
  for (const call of frontendCalls) {
    const key = `${call.method} ${call.normalizedPath}`;
    if (!uniqueCalls.has(key)) {
      uniqueCalls.set(key, []);
    }
    uniqueCalls.get(key)!.push(call);
  }

  console.log(`Unique operation signatures in frontend: ${uniqueCalls.size}`);

  const mismatches: { key: string; calls: DiscoveredCall[]; reason: string }[] = [];
  const verified: string[] = [];

  for (const [key, callList] of uniqueCalls.entries()) {
    const [method, normPath] = key.split(" ");
    const allowedMethods = specOps.get(normPath);

    if (!allowedMethods) {
      mismatches.push({
        key,
        calls: callList,
        reason: `Path "${normPath}" does not exist in swagger.json`,
      });
    } else if (!allowedMethods.includes(method)) {
      mismatches.push({
        key,
        calls: callList,
        reason: `Method ${method} not permitted for "${normPath}" (allowed: ${allowedMethods.join(", ")})`,
      });
    } else {
      verified.push(key);
    }
  }

  if (mismatches.length > 0) {
    console.error(`❌ Found ${mismatches.length} contract mismatch(es):\n`);
    for (const m of mismatches) {
      console.error(`  - ${m.key}`);
      console.error(`    Reason: ${m.reason}`);
      console.error(`    Call sites:`);
      for (const c of m.calls.slice(0, 3)) {
        console.error(`      at ${c.file}:${c.line} (${c.fnName})`);
      }
      if (m.calls.length > 3) {
        console.error(`      ... and ${m.calls.length - 3} more`);
      }
      console.error("");
    }
    process.exit(1);
  }

  console.log(`✅ All ${verified.length} unique frontend API operations match the OpenAPI spec contract!\n`);
  console.log("Verified operations across modules (sample 25):");
  for (const op of verified.slice(0, 25)) {
    console.log(`  ✓ ${op}`);
  }
  if (verified.length > 25) {
    console.log(`  ... and ${verified.length - 25} more verified operations.`);
  }
}

main();
