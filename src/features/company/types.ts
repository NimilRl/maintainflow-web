/**
 * @file types.ts
 * @description Types, Zod validation schema, and regional/branding presets for Company Settings.
 */
import { z } from "zod";
import type {
  CompanyControllerGetProfile200,
  CompanyControllerGetProfile200Plan,
  UpdateCompanyDto,
} from "@/lib/api/generated/model";

export type { CompanyControllerGetProfile200, CompanyControllerGetProfile200Plan, UpdateCompanyDto };

export interface TimezoneOption {
  value: string;
  label: string;
  offset: string;
  region: string;
}

export const TIMEZONE_OPTIONS: TimezoneOption[] = [
  { value: "America/New_York", label: "Eastern Time (US & Canada)", offset: "UTC-05:00", region: "Americas" },
  { value: "America/Chicago", label: "Central Time (US & Canada)", offset: "UTC-06:00", region: "Americas" },
  { value: "America/Denver", label: "Mountain Time (US & Canada)", offset: "UTC-07:00", region: "Americas" },
  { value: "America/Los_Angeles", label: "Pacific Time (US & Canada)", offset: "UTC-08:00", region: "Americas" },
  { value: "America/Anchorage", label: "Alaska Time", offset: "UTC-09:00", region: "Americas" },
  { value: "Pacific/Honolulu", label: "Hawaii Time", offset: "UTC-10:00", region: "Pacific" },
  { value: "America/Sao_Paulo", label: "Brasília Time", offset: "UTC-03:00", region: "Americas" },
  { value: "UTC", label: "Coordinated Universal Time (UTC)", offset: "UTC+00:00", region: "Global" },
  { value: "Europe/London", label: "London / GMT", offset: "UTC+00:00", region: "Europe" },
  { value: "Europe/Paris", label: "Central European Time (Paris, Berlin, Rome)", offset: "UTC+01:00", region: "Europe" },
  { value: "Europe/Athens", label: "Eastern European Time (Athens, Cairo)", offset: "UTC+02:00", region: "Europe" },
  { value: "Asia/Dubai", label: "Gulf Standard Time (Dubai, Abu Dhabi)", offset: "UTC+04:00", region: "Middle East" },
  { value: "Asia/Kolkata", label: "India Standard Time (IST)", offset: "UTC+05:30", region: "Asia" },
  { value: "Asia/Bangkok", label: "Indochina Time (Bangkok, Jakarta)", offset: "UTC+07:00", region: "Asia" },
  { value: "Asia/Singapore", label: "Singapore / Hong Kong Time", offset: "UTC+08:00", region: "Asia" },
  { value: "Asia/Tokyo", label: "Japan Standard Time (Tokyo, Seoul)", offset: "UTC+09:00", region: "Asia" },
  { value: "Australia/Sydney", label: "Australian Eastern Time (Sydney, Melbourne)", offset: "UTC+10:00", region: "Australia" },
  { value: "Pacific/Auckland", label: "New Zealand Standard Time", offset: "UTC+12:00", region: "Pacific" },
];

export interface LocaleOption {
  value: string;
  name: string;
  nativeName: string;
  flag: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { value: "en-US", name: "English (US)", nativeName: "English (United States)", flag: "🇺🇸" },
  { value: "en-GB", name: "English (UK)", nativeName: "English (United Kingdom)", flag: "🇬🇧" },
  { value: "es-ES", name: "Spanish", nativeName: "Español", flag: "🇪🇸" },
  { value: "fr-FR", name: "French", nativeName: "Français", flag: "🇫🇷" },
  { value: "de-DE", name: "German", nativeName: "Deutsch", flag: "🇩🇪" },
  { value: "pt-BR", name: "Portuguese (Brazil)", nativeName: "Português (Brasil)", flag: "🇧🇷" },
  { value: "ja-JP", name: "Japanese", nativeName: "日本語", flag: "🇯🇵" },
  { value: "zh-CN", name: "Chinese (Simplified)", nativeName: "简体中文", flag: "🇨🇳" },
];

export interface ColorPreset {
  name: string;
  hex: string;
  description: string;
}

export const INDUSTRIAL_COLOR_PRESETS: ColorPreset[] = [
  { name: "MaintainFlow Blue", hex: "#2563EB", description: "Standard High-Contrast Primary" },
  { name: "Safety Amber", hex: "#F59E0B", description: "Industrial High-Visibility Warning" },
  { name: "Emerald Green", hex: "#059669", description: "Operational Health & Safety" },
  { name: "Industrial Navy", hex: "#1E3A8A", description: "Heavy Machinery & Fleet" },
  { name: "Tech Cyan", hex: "#0891B2", description: "Automation & Instrumentation" },
  { name: "Crimson Red", hex: "#DC2626", description: "Critical Assets & Fire Safety" },
  { name: "Slate Graphite", hex: "#475569", description: "Neutral Industrial Modern" },
  { name: "Royal Purple", hex: "#7C3AED", description: "Enterprise Premium Accent" },
];

export const companySchema = z.object({
  name: z.string().min(1, "Organization name is required").max(255, "Maximum 255 characters"),
  logoUrl: z
    .string()
    .url("Must be a valid URL (e.g. https://cdn.example.com/logo.png)")
    .optional()
    .or(z.literal("")),
  brandColor: z
    .string()
    .max(20)
    .regex(/^#[0-9A-Fa-f]{3,8}$/, "Must be a valid CSS hex color (e.g. #2563EB)")
    .optional()
    .or(z.literal("")),
  defaultTimezone: z.string().min(1, "Default timezone is required").max(50),
  defaultLocale: z.string().min(1, "Default locale is required").max(10),
});

export type CompanyFormValues = z.infer<typeof companySchema>;

