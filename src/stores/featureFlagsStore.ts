"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface FeatureFlags {
  requestPortals: boolean;
  purchaseOrders: boolean;
  partsInventory: boolean;
  meters: boolean;
  vendors: boolean;
  workOrderTemplates: boolean;
  automations: boolean;
  workstationMode: boolean;
}

export interface EntityLabel {
  singular: string;
  plural: string;
}

export interface FeatureLabels {
  workOrder: EntityLabel;
  asset: EntityLabel;
  location: EntityLabel;
  request: EntityLabel;
  part: EntityLabel;
  meter: EntityLabel;
  team: EntityLabel;
  vendor: EntityLabel;
}

interface FeatureFlagsState {
  flags: FeatureFlags;
  labels: FeatureLabels;
  toggleFlag: (flag: keyof FeatureFlags) => void;
  setFlag: (flag: keyof FeatureFlags, value: boolean) => void;
  updateLabel: (entity: keyof FeatureLabels, label: Partial<EntityLabel>) => void;
  resetToDefaults: () => void;
}

const DEFAULT_FLAGS: FeatureFlags = {
  requestPortals: true,
  purchaseOrders: false,
  partsInventory: true,
  meters: true,
  vendors: true,
  workOrderTemplates: true,
  automations: true,
  workstationMode: false,
};

const DEFAULT_LABELS: FeatureLabels = {
  workOrder: { singular: "Work Order", plural: "Work Orders" },
  asset: { singular: "Asset", plural: "Assets" },
  location: { singular: "Location", plural: "Locations" },
  request: { singular: "Request", plural: "Requests" },
  part: { singular: "Part", plural: "Parts" },
  meter: { singular: "Meter", plural: "Meters" },
  team: { singular: "Team", plural: "Teams" },
  vendor: { singular: "Vendor", plural: "Vendors" },
};

export const useFeatureFlagsStore = create<FeatureFlagsState>()(
  persist(
    (set) => ({
      flags: DEFAULT_FLAGS,
      labels: DEFAULT_LABELS,
      toggleFlag: (flag) =>
        set((state) => ({
          flags: { ...state.flags, [flag]: !state.flags[flag] },
        })),
      setFlag: (flag, value) =>
        set((state) => ({
          flags: { ...state.flags, [flag]: value },
        })),
      updateLabel: (entity, label) =>
        set((state) => ({
          labels: {
            ...state.labels,
            [entity]: { ...state.labels[entity], ...label },
          },
        })),
      resetToDefaults: () =>
        set({
          flags: DEFAULT_FLAGS,
          labels: DEFAULT_LABELS,
        }),
    }),
    {
      name: "maintainflow_feature_flags",
    }
  )
);

export default useFeatureFlagsStore;
