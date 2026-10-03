import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function getNavConfig() {
  const filePath = path.join(__dirname, "../src/components/layout/navConfig.ts");
  const content = fs.readFileSync(filePath, "utf8");

  const itemMatches = [
    ...content.matchAll(
      /\{\s*id:\s*"([^"]+)",\s*labelKey:\s*"[^"]*",\s*label:\s*"([^"]+)",[\s\S]*?href:\s*"([^"]+)",\s*section:\s*"([^"]+)",[\s\S]*?status:\s*"([^"]+)",\s*\}/g
    ),
  ];

  const allItems = itemMatches.map((m) => ({
    id: m[1],
    label: m[2],
    href: m[3],
    section: m[4],
    status: m[5],
  }));

  const liveItems = allItems.filter((i) => i.status === "live");
  const soonItems = allItems.filter((i) => i.status === "soon");

  return { allItems, liveItems, soonItems };
}
