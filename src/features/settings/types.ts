/**
 * @file types.ts
 * @description Type definitions for the Settings feature module.
 * Covers top-level tabs, organization preferences, and notification channels.
 */

export type SettingsTabKey =
  | "general"
  | "features"
  | "teammates"
  | "customizations"
  | "billing"
  | "account";

export interface SettingsTabItem {
  id: SettingsTabKey;
  label: string;
  description: string;
}

export interface NotificationMatrixItem {
  id: string;
  category: string;
  label: string;
  email: boolean;
  inApp: boolean;
}
