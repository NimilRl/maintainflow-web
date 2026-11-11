/**
 * @file BrandingCard.tsx
 * @description Organization branding settings: logo URL with live image preview,
 * hex color picker with industrial swatches, and live visual application preview.
 */
"use client";

import React, { useState, useEffect } from "react";
import { UseFormReturn } from "react-hook-form";
import { Palette, Image as ImageIcon, Check, RefreshCw, X } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { INDUSTRIAL_COLOR_PRESETS, type CompanyFormValues } from "../types";

interface BrandingCardProps {
  form: UseFormReturn<CompanyFormValues>;
  disabled?: boolean;
}

export function BrandingCard({ form, disabled = false }: BrandingCardProps) {
  const { register, watch, setValue, formState: { errors } } = form;

  const brandColor = watch("brandColor") || "#2563EB";
  const logoUrl = watch("logoUrl") || "";
  const companyName = watch("name") || "Your Organization";

  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [logoUrl]);

  const handleColorChange = (newHex: string) => {
    setValue("brandColor", newHex, { shouldDirty: true, shouldValidate: true });
  };

  const handleClearLogo = () => {
    setValue("logoUrl", "", { shouldDirty: true, shouldValidate: true });
  };

  // Helper to ensure valid hex for native color picker
  const safeHexForPicker = /^#[0-9A-Fa-f]{6}$/.test(brandColor) ? brandColor : "#2563EB";

  return (
    <Card className="rounded-xl border border-border shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-primary shrink-0" />
          <CardTitle className="text-sm font-semibold">Branding & Visual Identity</CardTitle>
        </div>
        <CardDescription className="text-xs">
          Customize your organization logo, accent color, and branding displayed on Work Orders, PDF exports, and notification emails.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 pt-1">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Controls Column */}
          <div className="space-y-5">
            {/* Logo URL */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="logoUrl" className="text-xs font-medium">
                  Logo URL
                </Label>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={handleClearLogo}
                    className="text-[11px] text-muted-foreground hover:text-destructive flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear logo</span>
                  </button>
                )}
              </div>
              <div className="relative">
                <Input
                  id="logoUrl"
                  {...register("logoUrl")}
                  placeholder="https://cdn.example.com/assets/logo.png"
                  className="h-9 text-xs sm:text-sm font-mono pr-8"
                  disabled={disabled}
                  type="url"
                  aria-invalid={!!errors.logoUrl}
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                  <ImageIcon className="w-3.5 h-3.5" />
                </div>
              </div>
              {errors.logoUrl && (
                <p className="text-xs text-destructive mt-1">{errors.logoUrl.message}</p>
              )}
              <p className="text-[11px] text-muted-foreground">
                Supported formats: PNG, SVG, JPG, WebP. Recommended dimensions: 240×60px with transparent background.
              </p>
            </div>

            {/* Brand Accent Color */}
            <div className="space-y-2">
              <Label htmlFor="brandColorInput" className="text-xs font-medium">
                Primary Brand Accent Color
              </Label>
              <div className="flex items-center gap-2">
                {/* Native Color Picker Swatch */}
                <div className="relative h-9 w-10 shrink-0 rounded-lg border border-border overflow-hidden shadow-2xs cursor-pointer">
                  <input
                    type="color"
                    id="brandColorPicker"
                    value={safeHexForPicker}
                    onChange={(e) => handleColorChange(e.target.value)}
                    disabled={disabled}
                    className="absolute -inset-2 h-14 w-14 cursor-pointer opacity-0"
                    title="Choose brand color"
                  />
                  <div
                    className="h-full w-full rounded-lg transition-transform hover:scale-110"
                    style={{ backgroundColor: brandColor || "#2563EB" }}
                  />
                </div>

                {/* Hex Text Input */}
                <div className="relative flex-1">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-muted-foreground select-none">
                    #
                  </span>
                  <Input
                    id="brandColorInput"
                    value={brandColor.replace(/^#/, "")}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9A-Fa-f]/g, "");
                      handleColorChange("#" + val);
                    }}
                    placeholder="2563EB"
                    className="h-9 pl-6 text-xs sm:text-sm font-mono"
                    disabled={disabled}
                    maxLength={7}
                    aria-invalid={!!errors.brandColor}
                  />
                </div>
              </div>
              {errors.brandColor && (
                <p className="text-xs text-destructive mt-1">{errors.brandColor.message}</p>
              )}

              {/* Industrial Color Presets */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] text-muted-foreground font-medium">
                  Standard Industrial Palettes:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {INDUSTRIAL_COLOR_PRESETS.map((preset) => {
                    const isSelected = brandColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => handleColorChange(preset.hex)}
                        disabled={disabled}
                        className={`group relative flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] border transition-all cursor-pointer select-none ${
                          isSelected
                            ? "border-primary bg-primary/10 text-foreground font-semibold shadow-2xs"
                            : "border-border/70 hover:border-border hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                        }`}
                        title={`${preset.name}: ${preset.description}`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: preset.hex }}
                        />
                        <span>{preset.name.split(" ")[0]}</span>
                        {isSelected && <Check className="w-3 h-3 text-primary ml-0.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Live Preview Column */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-primary" />
                Live Brand Identity Mockup
              </span>
              <Badge variant="outline" className="text-[10px] font-mono">
                {brandColor}
              </Badge>
            </div>

            {/* Mockup Card */}
            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
              {/* Preview 1: Work Order Card Header */}
              <div className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs">
                {/* Header Banner colored with brand accent */}
                <div
                  className="px-3.5 py-2.5 flex items-center justify-between transition-colors"
                  style={{ backgroundColor: brandColor || "#2563EB", color: "#ffffff" }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {logoUrl && !imageError ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoUrl}
                        alt="Logo"
                        className="h-5 max-w-[80px] object-contain brightness-0 invert"
                        onError={() => setImageError(true)}
                      />
                    ) : (
                      <span className="font-bold text-xs tracking-tight truncate">
                        {companyName.slice(0, 16)}
                      </span>
                    )}
                    <span className="opacity-75 text-[10px] font-mono">| Work Order</span>
                  </div>
                  <span className="text-[10px] font-mono bg-white/20 px-1.5 py-0.5 rounded text-white font-medium">
                    WO-0354
                  </span>
                </div>

                <div className="p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">HVAC Chiller Preventive Maintenance</span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded font-semibold text-white"
                      style={{ backgroundColor: brandColor || "#2563EB" }}
                    >
                      SCHEDULED
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-1">
                    Facility: Central Plant #2 · Due in 3 days · Priority: High
                  </p>
                </div>
              </div>

              {/* Preview 2: Notification Email Snippet */}
              <div className="rounded-lg border border-border/70 bg-card p-3 space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: brandColor || "#2563EB" }}
                  />
                  <span className="text-[11px] font-medium text-foreground">
                    Automated Notification Email Banner
                  </span>
                </div>
                <div className="rounded border border-dashed border-border/60 p-2.5 flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">From: notifications@maintainflow.com</span>
                  <button
                    type="button"
                    tabIndex={-1}
                    className="px-2 py-0.5 rounded text-[10px] font-medium text-white transition-colors"
                    style={{ backgroundColor: brandColor || "#2563EB" }}
                  >
                    View in App →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

