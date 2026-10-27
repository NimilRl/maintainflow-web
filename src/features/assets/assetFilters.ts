/**
 * @file assetFilters.ts
 * @description Validates the status / criticality filters of the Assets list (?status=&criticality=).
 * Both are sent to GET /assets as server-side params, so a value that is not a real backend enum member
 * is dropped instead of being forwarded (the server would answer 400 and the whole list would error).
 */
import { AssetStatus, AssetCriticality } from "@/lib/api/generated/model";

export function parseAssetStatus(raw: string | null | undefined): AssetStatus | undefined {
  return (Object.values(AssetStatus) as string[]).includes(raw ?? "") ? (raw as AssetStatus) : undefined;
}

export function parseAssetCriticality(raw: string | null | undefined): AssetCriticality | undefined {
  return (Object.values(AssetCriticality) as string[]).includes(raw ?? "") ? (raw as AssetCriticality) : undefined;
}
