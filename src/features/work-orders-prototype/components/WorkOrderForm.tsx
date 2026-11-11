/**
 * @file WorkOrderForm.tsx
 * @description Advanced manufacturing Work Order form for both Create and Edit operations.
 * Implements 7 collapsible sections per specification:
 * 1. Basic Information
 * 2. Equipment and Production (with instant asset specification card)
 * 3. Failure Information
 * 4. Scheduling and Assignment
 * 5. Safety Requirements (LOTO, permits, PPE checklist)
 * 6. Parts and Resources (interactive line-item allocation)
 * 7. Attachments (mock drag-and-drop file uploader & preview)
 */
"use client";

import React, { useState, useMemo } from "react";
import {
  Info,
  Wrench,
  AlertTriangle,
  Calendar,
  Shield,
  Package,
  Paperclip,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  UploadCloud,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  CreatePrototypeWorkOrderInput,
  PrototypePriority,
  PrototypeUrgency,
  PrototypeWorkType,
  PrototypeCategory,
  PrototypeEquipmentStatus,
  PrototypeProductionImpact,
  PrototypePartItem,
  PrototypeAttachment,
} from "../types";
import {
  MOCK_ASSETS,
  MOCK_LOCATIONS,
  MOCK_PRODUCTION_LINES,
  MOCK_SITES,
  MOCK_TECHNICIANS,
  MOCK_PARTS_CATALOG,
  MOCK_VENDORS,
} from "../mock-data";

export interface WorkOrderFormProps {
  initialValues?: Partial<CreatePrototypeWorkOrderInput>;
  isEdit?: boolean;
  workOrderNumber?: string;
  onSubmit: (values: CreatePrototypeWorkOrderInput) => Promise<void> | void;
  onCancel: () => void;
  submitLabel?: string;
}

const PPE_OPTIONS = [
  "Safety Glasses",
  "Hard Hat",
  "Steel Toe Boots",
  "Arc Flash Suit",
  "Chemical Gloves",
  "Vapor Respirator",
  "Ear Protection",
  "Cut-Resistant Gloves",
];

const SKILL_OPTIONS = [
  "Electrical 480V",
  "PLC Programming",
  "Millwright Level 3",
  "Hydraulics Specialist",
  "Vibration Analysis",
  "Optical Sensors",
  "LOTO Certified",
  "Working at Heights",
  "Preventive Maintenance",
];

export function WorkOrderForm({
  initialValues,
  isEdit = false,
  workOrderNumber,
  onSubmit,
  onCancel,
  submitLabel = isEdit ? "Save Changes" : "Create Work Order",
}: WorkOrderFormProps) {
  // Collapsible section open states
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
    6: true,
    7: true,
  });

  const toggleSection = (section: number) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const expandAll = () => {
    setOpenSections({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true });
  };

  const collapseAll = () => {
    setOpenSections({ 1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false });
  };

  // ─── Section 1: Basic Information ─────────────────────────
  const [title, setTitle] = useState(initialValues?.title || "");
  const [description, setDescription] = useState(initialValues?.description || "");
  const [workType, setWorkType] = useState<PrototypeWorkType>(
    initialValues?.workType || "corrective"
  );
  const [priority, setPriority] = useState<PrototypePriority>(
    initialValues?.priority || "medium"
  );
  const [urgency, setUrgency] = useState<PrototypeUrgency>(
    initialValues?.urgency || "medium"
  );
  const [category, setCategory] = useState<PrototypeCategory>(
    initialValues?.category || "mechanical"
  );
  const [requestedBy, setRequestedBy] = useState(
    initialValues?.requestedBy || "Current User"
  );
  const [department, setDepartment] = useState(
    initialValues?.department || "Assembly"
  );

  // ─── Section 2: Equipment & Production ────────────────────
  const [site, setSite] = useState(initialValues?.site || MOCK_SITES[0]);
  const [location, setLocation] = useState(initialValues?.location || MOCK_LOCATIONS[0]);
  const [productionLine, setProductionLine] = useState(
    initialValues?.productionLine || MOCK_PRODUCTION_LINES[0]
  );
  const [assetId, setAssetId] = useState(initialValues?.assetId || MOCK_ASSETS[0].id);
  const [equipmentStatus, setEquipmentStatus] = useState<PrototypeEquipmentStatus>(
    initialValues?.equipmentStatus || "running"
  );
  const [productionImpact, setProductionImpact] =
    useState<PrototypeProductionImpact>(
      initialValues?.productionImpact || "no_impact"
    );
  const [isProductionStopped, setIsProductionStopped] = useState(
    initialValues?.isProductionStopped || false
  );
  const [expectedDowntimeHours, setExpectedDowntimeHours] = useState(
    initialValues?.expectedDowntimeHours?.toString() || "0"
  );

  // Auto-lookup selected asset details
  const selectedAsset = useMemo(() => {
    return MOCK_ASSETS.find((a) => a.id === assetId) || MOCK_ASSETS[0];
  }, [assetId]);

  const handleAssetChange = (newAssetId: string) => {
    setAssetId(newAssetId);
    const found = MOCK_ASSETS.find((a) => a.id === newAssetId);
    if (found) {
      setLocation(found.location);
      setProductionLine(found.productionLine);
      setEquipmentStatus(found.status);
    }
  };

  // ─── Section 3: Failure Information ───────────────────────
  const [failureType, setFailureType] = useState(
    initialValues?.failureType || "Mechanical Fatigue"
  );
  const [problemCode, setProblemCode] = useState(
    initialValues?.problemCode || "ERR-MECH-01"
  );
  const [failureDescription, setFailureDescription] = useState(
    initialValues?.failureDescription || ""
  );
  const [symptomsText, setSymptomsText] = useState(
    (initialValues?.symptoms || []).join(", ") || "Abnormal noise, elevated vibration"
  );
  const [previousFailureReference, setPreviousFailureReference] = useState(
    initialValues?.previousFailureReference || ""
  );
  const [isRecurring, setIsRecurring] = useState(
    initialValues?.isRecurring || false
  );

  // ─── Section 4: Scheduling & Assignment ───────────────────
  const [requestedDate, setRequestedDate] = useState(
    initialValues?.requestedDate?.slice(0, 10) || new Date().toISOString().slice(0, 10)
  );
  const [scheduledStart, setScheduledStart] = useState(
    initialValues?.scheduledStart?.slice(0, 16) || ""
  );
  const [scheduledEnd, setScheduledEnd] = useState(
    initialValues?.scheduledEnd?.slice(0, 16) || ""
  );
  const [dueDate, setDueDate] = useState(
    initialValues?.dueDate?.slice(0, 10) ||
      new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)
  );
  const [estimatedLaborHours, setEstimatedLaborHours] = useState(
    initialValues?.estimatedLaborHours?.toString() || "2.0"
  );
  const [assignedTechnicianIds, setAssignedTechnicianIds] = useState<string[]>(
    initialValues?.assignedTechnicianIds || [MOCK_TECHNICIANS[0].id]
  );
  const [requiredSkills, setRequiredSkills] = useState<string[]>(
    initialValues?.requiredSkills || ["Millwright Level 3", "LOTO Certified"]
  );

  // ─── Section 5: Safety Requirements ───────────────────────
  const [lotoRequired, setLotoRequired] = useState(
    initialValues?.lotoRequired ?? true
  );
  const [permitRequired, setPermitRequired] = useState<
    "none" | "hot_work" | "confined_space" | "working_at_heights" | "chemical"
  >(initialValues?.permitRequired || "none");
  const [ppeRequirements, setPpeRequirements] = useState<string[]>(
    initialValues?.ppeRequirements || ["Safety Glasses", "Steel Toe Boots"]
  );
  const [hazardAssessment, setHazardAssessment] = useState(
    initialValues?.hazardAssessment ||
      "Verify zero electrical and mechanical stored pressure before beginning disassembly."
  );
  const [safetyInstructions, setSafetyInstructions] = useState(
    initialValues?.safetyInstructions ||
      "Apply lockout locks on main disconnect and tag with technician ID."
  );

  // Work Instructions
  const [repairInstructions, setRepairInstructions] = useState(
    initialValues?.repairInstructions || ""
  );
  const [maintenanceNotes, setMaintenanceNotes] = useState(
    initialValues?.maintenanceNotes || ""
  );

  // ─── Section 6: Parts and Resources ───────────────────────
  const [parts, setParts] = useState<Array<Omit<PrototypePartItem, "id" | "totalCost">>>(
    (initialValues?.parts as Array<Omit<PrototypePartItem, "id" | "totalCost">>) || [
      {
        partNumber: MOCK_PARTS_CATALOG[0].partNumber,
        partName: MOCK_PARTS_CATALOG[0].partName,
        quantity: 1,
        unitCost: MOCK_PARTS_CATALOG[0].unitCost,
        status: "required",
        vendorName: MOCK_VENDORS[0],
      },
    ]
  );

  const [contractorsVendors, setContractorsVendors] = useState<string[]>(
    initialValues?.contractorsVendors || []
  );
  const [estimatedExternalCost, setEstimatedExternalCost] = useState(
    initialValues?.estimatedExternalCost?.toString() || "0"
  );

  const calculatedMaterialCost = useMemo(() => {
    return parts.reduce((sum, p) => sum + p.quantity * p.unitCost, 0);
  }, [parts]);

  const handleAddPartRow = () => {
    const first = MOCK_PARTS_CATALOG[0];
    setParts((prev) => [
      ...prev,
      {
        partNumber: first.partNumber,
        partName: first.partName,
        quantity: 1,
        unitCost: first.unitCost,
        status: "required",
        vendorName: MOCK_VENDORS[0],
      },
    ]);
  };

  const handleRemovePartRow = (index: number) => {
    setParts((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdatePartRow = (
    index: number,
    field: string,
    value: string | number
  ) => {
    setParts((prev) => {
      const next = [...prev];
      if (field === "partNumber") {
        const found = MOCK_PARTS_CATALOG.find((p) => p.partNumber === value);
        if (found) {
          next[index] = {
            ...next[index],
            partNumber: found.partNumber,
            partName: found.partName,
            unitCost: found.unitCost,
          };
        }
      } else {
        next[index] = {
          ...next[index],
          [field]: value,
        };
      }
      return next;
    });
  };

  // ─── Section 7: Attachments ───────────────────────────────
  const [attachments, setAttachments] = useState<
    Array<Omit<PrototypeAttachment, "id">>
  >(
    (initialValues?.attachments as Array<Omit<PrototypeAttachment, "id">>) || [
      {
        name: "equipment-schematic-m101.pdf",
        sizeBytes: 1540000,
        type: "drawing",
        url: "/mock/schematic.pdf",
        uploadedAt: new Date().toISOString(),
        uploadedBy: "Current User",
      },
    ]
  );

  const handleMockUpload = () => {
    const mockFileNames = [
      "inspection-photo-front.jpg",
      "bearing-housing-crack.png",
      "manufacturer-torque-spec.pdf",
      "thermal-ir-scan-result.png",
    ];
    const picked = mockFileNames[Math.floor(Math.random() * mockFileNames.length)];

    setAttachments((prev) => [
      ...prev,
      {
        name: picked,
        sizeBytes: Math.floor(Math.random() * 2000000) + 500000,
        type: picked.endsWith(".pdf") ? "manual" : "photo_before",
        url: `/mock/${picked}`,
        uploadedAt: new Date().toISOString(),
        uploadedBy: requestedBy || "Current User",
      },
    ]);
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  // ─── Validation & Submission ──────────────────────────────
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) {
      newErrors.title = "Work order title is required.";
    }

    if (!priority) {
      newErrors.priority = "Priority must have a valid value.";
    }

    if (!dueDate) {
      newErrors.dueDate = "Due date is mandatory.";
    }

    const estHours = parseFloat(estimatedLaborHours);
    if (isNaN(estHours) || estHours <= 0) {
      newErrors.estimatedLaborHours = "Estimated labor hours must be greater than 0.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      // Auto-open first section with errors
      setOpenSections((prev) => ({ ...prev, 1: true }));
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedSymptoms = symptomsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: CreatePrototypeWorkOrderInput = {
        title: title.trim(),
        description: description.trim(),
        workType,
        priority,
        urgency,
        category,
        requestedBy: requestedBy.trim(),
        department: department.trim(),

        site,
        location,
        productionLine,
        assetId,
        equipmentStatus,
        productionImpact,
        isProductionStopped,
        expectedDowntimeHours: parseFloat(expectedDowntimeHours) || 0,

        failureType,
        problemCode,
        failureDescription: failureDescription.trim(),
        symptoms: parsedSymptoms,
        previousFailureReference: previousFailureReference.trim() || undefined,
        isRecurring,

        requestedDate,
        scheduledStart: scheduledStart || undefined,
        scheduledEnd: scheduledEnd || undefined,
        dueDate,
        estimatedLaborHours: parseFloat(estimatedLaborHours) || 1,
        assignedTechnicianIds,
        requiredSkills,

        lotoRequired,
        permitRequired,
        ppeRequirements,
        hazardAssessment: hazardAssessment.trim(),
        safetyInstructions: safetyInstructions.trim(),

        repairInstructions: repairInstructions.trim() || undefined,
        maintenanceNotes: maintenanceNotes.trim() || undefined,

        parts,
        contractorsVendors,
        estimatedMaterialCost: calculatedMaterialCost,
        estimatedExternalCost: parseFloat(estimatedExternalCost) || 0,

        attachments,
      };

      await onSubmit(payload);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-5xl mx-auto">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-border bg-card">
        <div>
          <h2 className="text-base font-bold text-foreground">
            {isEdit
              ? `Edit Work Order ${workOrderNumber ? `(${workOrderNumber})` : ""}`
              : "New Manufacturing Work Order"}
          </h2>
          <p className="text-xs text-muted-foreground">
            Fill in detailed production, equipment, failure, safety, and assignment data.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={expandAll}
            className="text-xs h-8 text-muted-foreground hover:text-foreground"
          >
            Expand All
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={collapseAll}
            className="text-xs h-8 text-muted-foreground hover:text-foreground"
          >
            Collapse All
          </Button>
        </div>
      </div>

      {/* ─── SECTION 1: Basic Information ───────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection(1)}
          className="flex items-center justify-between w-full p-3.5 text-left bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Info className="w-4 h-4 text-primary" />
            <span>1. Basic Information</span>
          </div>
          {openSections[1] ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {openSections[1] && (
          <div className="p-4 space-y-3.5 border-t border-border">
            {/* Title */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Work Order Title <span className="text-danger">*</span>
              </label>
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
                }}
                placeholder="e.g. Conveyor Motor M-101 Bearing Overheating & High Vibration"
                className="text-xs sm:text-sm bg-card border-border"
              />
              {errors.title && (
                <p className="text-xs text-danger font-medium">{errors.title}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Description</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Comprehensive description of the mechanical, electrical, or operational problem..."
                rows={3}
                className="text-xs sm:text-sm bg-card border-border"
              />
            </div>

            {/* Type, Priority, Urgency, Category Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Work Order Type</label>
                <Select
                  value={workType}
                  onValueChange={(val) => {
                    if (val) setWorkType(val as PrototypeWorkType);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="corrective">Corrective</SelectItem>
                    <SelectItem value="preventive">Preventive</SelectItem>
                    <SelectItem value="predictive">Predictive</SelectItem>
                    <SelectItem value="inspection">Inspection</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                    <SelectItem value="calibration">Calibration</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Priority</label>
                <Select
                  value={priority}
                  onValueChange={(val) => {
                    if (val) setPriority(val as PrototypePriority);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Urgency</label>
                <Select
                  value={urgency}
                  onValueChange={(val) => {
                    if (val) setUrgency(val as PrototypeUrgency);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Category</label>
                <Select
                  value={category}
                  onValueChange={(val) => {
                    if (val) setCategory(val as PrototypeCategory);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mechanical">Mechanical</SelectItem>
                    <SelectItem value="electrical">Electrical</SelectItem>
                    <SelectItem value="hydraulic">Hydraulic</SelectItem>
                    <SelectItem value="pneumatic">Pneumatic</SelectItem>
                    <SelectItem value="instrumentation">Instrumentation</SelectItem>
                    <SelectItem value="hvac">HVAC</SelectItem>
                    <SelectItem value="plumbing">Plumbing</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Requested By & Department */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Requested By</label>
                <Input
                  value={requestedBy}
                  onChange={(e) => setRequestedBy(e.target.value)}
                  placeholder="e.g. Line Supervisor / Production Lead"
                  className="h-9 text-xs bg-card border-border"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Department</label>
                <Input
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Assembly, Stamping, Finishing, Packaging"
                  className="h-9 text-xs bg-card border-border"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── SECTION 2: Equipment and Production ─────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection(2)}
          className="flex items-center justify-between w-full p-3.5 text-left bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Wrench className="w-4 h-4 text-primary" />
            <span>2. Equipment and Production</span>
          </div>
          {openSections[2] ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {openSections[2] && (
          <div className="p-4 space-y-3.5 border-t border-border">
            {/* Site, Location, Line */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Site / Facility</label>
                <Select
                  value={site}
                  onValueChange={(val) => {
                    if (val) setSite(val);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MOCK_SITES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Location</label>
                <Select
                  value={location}
                  onValueChange={(val) => {
                    if (val) setLocation(val);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MOCK_LOCATIONS.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Production Line</label>
                <Select
                  value={productionLine}
                  onValueChange={(val) => {
                    if (val) setProductionLine(val);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MOCK_PRODUCTION_LINES.map((pl) => (
                      <SelectItem key={pl} value={pl}>
                        {pl}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Asset Selection */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Target Asset / Equipment Unit <span className="text-danger">*</span>
              </label>
              <Select
                value={assetId}
                onValueChange={(val) => {
                  if (val) handleAssetChange(val);
                }}
              >
                <SelectTrigger className="h-9 text-xs bg-card border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MOCK_ASSETS.map((asset) => (
                    <SelectItem key={asset.id} value={asset.id}>
                      {asset.name} ({asset.assetNumber}) — {asset.location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Instant Asset Information Card */}
            {selectedAsset && (
              <Card className="border border-border/80 bg-muted/30">
                <CardContent className="p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Asset Name:</span>
                    <strong className="text-foreground font-semibold">{selectedAsset.name}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Asset Tag / Number:</span>
                    <span className="font-mono text-foreground font-medium">{selectedAsset.assetNumber}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Manufacturer & Model:</span>
                    <span className="text-foreground">{selectedAsset.manufacturer} {selectedAsset.model}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Criticality:</span>
                    <Badge variant="outline" className="text-[10px] uppercase font-bold text-danger border-danger/30">
                      {selectedAsset.criticality}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Equipment Status, Production Impact, Is Production Stopped?, Expected Downtime */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Equipment Status</label>
                <Select
                  value={equipmentStatus}
                  onValueChange={(val) => {
                    if (val) setEquipmentStatus(val as PrototypeEquipmentStatus);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="stopped">Stopped</SelectItem>
                    <SelectItem value="degraded">Degraded</SelectItem>
                    <SelectItem value="under_maintenance">Under Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Production Impact</label>
                <Select
                  value={productionImpact}
                  onValueChange={(val) => {
                    if (val) setProductionImpact(val as PrototypeProductionImpact);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no_impact">No Impact</SelectItem>
                    <SelectItem value="reduced_production">Reduced Production</SelectItem>
                    <SelectItem value="production_stopped">Production Stopped</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Expected Downtime (hrs)</label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  value={expectedDowntimeHours}
                  onChange={(e) => setExpectedDowntimeHours(e.target.value)}
                  className="h-9 text-xs bg-card border-border"
                />
              </div>

              <div className="flex items-center justify-between p-2 rounded border border-border bg-card self-end h-9">
                <span className="text-xs font-semibold text-foreground">Production Stopped?</span>
                <Switch
                  checked={isProductionStopped}
                  onCheckedChange={setIsProductionStopped}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── SECTION 3: Failure Information ─────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection(3)}
          className="flex items-center justify-between w-full p-3.5 text-left bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <AlertTriangle className="w-4 h-4 text-warning" />
            <span>3. Failure Information</span>
          </div>
          {openSections[3] ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {openSections[3] && (
          <div className="p-4 space-y-3.5 border-t border-border">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Failure Type</label>
                <Input
                  value={failureType}
                  onChange={(e) => setFailureType(e.target.value)}
                  placeholder="e.g. Bearing Seizure, Hydraulic Seal Leak, Electrical Fault"
                  className="h-9 text-xs bg-card border-border"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Problem Code</label>
                <Input
                  value={problemCode}
                  onChange={(e) => setProblemCode(e.target.value)}
                  placeholder="e.g. ERR-MECH-BRG-01, HYD-LOW-P"
                  className="h-9 text-xs bg-card border-border font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Failure Description</label>
              <Textarea
                value={failureDescription}
                onChange={(e) => setFailureDescription(e.target.value)}
                placeholder="What exactly failed, how did it happen, and what was the immediate result?"
                rows={2}
                className="text-xs bg-card border-border"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Observed Symptoms</label>
              <Input
                value={symptomsText}
                onChange={(e) => setSymptomsText(e.target.value)}
                placeholder="Comma separated: Abnormal grinding noise, 98C temperature spike, overload relay trip"
                className="h-9 text-xs bg-card border-border"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Previous Failure Reference</label>
                <Input
                  value={previousFailureReference}
                  onChange={(e) => setPreviousFailureReference(e.target.value)}
                  placeholder="e.g. WO-2026-0042"
                  className="h-9 text-xs bg-card border-border font-mono"
                />
              </div>

              <div className="flex items-center justify-between p-2 rounded border border-border bg-card self-end h-9">
                <span className="text-xs font-semibold text-foreground">Is Recurring Failure?</span>
                <Switch
                  checked={isRecurring}
                  onCheckedChange={setIsRecurring}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── SECTION 4: Scheduling and Assignment ───────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection(4)}
          className="flex items-center justify-between w-full p-3.5 text-left bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Calendar className="w-4 h-4 text-primary" />
            <span>4. Scheduling and Assignment</span>
          </div>
          {openSections[4] ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {openSections[4] && (
          <div className="p-4 space-y-3.5 border-t border-border">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Requested Date</label>
                <Input
                  type="date"
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="h-9 text-xs bg-card border-border font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Scheduled Start</label>
                <Input
                  type="datetime-local"
                  value={scheduledStart}
                  onChange={(e) => setScheduledStart(e.target.value)}
                  className="h-9 text-xs bg-card border-border font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Scheduled End</label>
                <Input
                  type="datetime-local"
                  value={scheduledEnd}
                  onChange={(e) => setScheduledEnd(e.target.value)}
                  className="h-9 text-xs bg-card border-border font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Due Date <span className="text-danger">*</span>
                </label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: "" }));
                  }}
                  className="h-9 text-xs bg-card border-border font-mono"
                />
                {errors.dueDate && (
                  <p className="text-xs text-danger font-medium">{errors.dueDate}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Estimated Labor Hours</label>
                <Input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={estimatedLaborHours}
                  onChange={(e) => {
                    setEstimatedLaborHours(e.target.value);
                    if (errors.estimatedLaborHours) setErrors((prev) => ({ ...prev, estimatedLaborHours: "" }));
                  }}
                  className="h-9 text-xs bg-card border-border"
                />
                {errors.estimatedLaborHours && (
                  <p className="text-xs text-danger font-medium">{errors.estimatedLaborHours}</p>
                )}
              </div>

              {/* Multi-select Technicians */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Assigned Maintenance Technicians (Multiple)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {MOCK_TECHNICIANS.map((tech) => {
                    const isChecked = assignedTechnicianIds.includes(tech.id);
                    return (
                      <label
                        key={tech.id}
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-md border text-xs cursor-pointer select-none transition-colors",
                          isChecked
                            ? "border-primary bg-primary/10 text-foreground font-medium"
                            : "border-border hover:bg-muted/40 text-muted-foreground"
                        )}
                      >
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => {
                            setAssignedTechnicianIds((prev) =>
                              prev.includes(tech.id)
                                ? prev.filter((id) => id !== tech.id)
                                : [...prev, tech.id]
                            );
                          }}
                        />
                        <span className="truncate">{tech.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Required Skills Checklist */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold text-foreground">Required Trade Skills</label>
              <div className="flex flex-wrap gap-1.5">
                {SKILL_OPTIONS.map((skill) => {
                  const isSelected = requiredSkills.includes(skill);
                  return (
                    <button
                      type="button"
                      key={skill}
                      onClick={() => {
                        setRequiredSkills((prev) =>
                          prev.includes(skill)
                            ? prev.filter((s) => s !== skill)
                            : [...prev, skill]
                        );
                      }}
                      className={cn(
                        "px-2.5 py-1 rounded text-xs transition-colors cursor-pointer border",
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary font-medium"
                          : "bg-muted text-muted-foreground border-border hover:text-foreground"
                      )}
                    >
                      {isSelected ? "✓ " : "+ "}
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── SECTION 5: Safety Requirements ─────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection(5)}
          className="flex items-center justify-between w-full p-3.5 text-left bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Shield className="w-4 h-4 text-primary" />
            <span>5. Safety Requirements & Compliance</span>
          </div>
          {openSections[5] ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {openSections[5] && (
          <div className="p-4 space-y-3.5 border-t border-border">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card">
                <div>
                  <div className="text-xs font-semibold text-foreground">Lockout / Tagout (LOTO) Required?</div>
                  <div className="text-[11px] text-muted-foreground">Mandatory zero-energy state verification</div>
                </div>
                <Switch checked={lotoRequired} onCheckedChange={setLotoRequired} />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Special Safety Permit Required</label>
                <Select
                  value={permitRequired}
                  onValueChange={(val) => {
                    if (val) setPermitRequired(val as typeof permitRequired);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None / Standard Shop Rules</SelectItem>
                    <SelectItem value="hot_work">Hot Work Permit (Welding / Torch)</SelectItem>
                    <SelectItem value="confined_space">Confined Space Entry Permit</SelectItem>
                    <SelectItem value="working_at_heights">Working at Heights Permit</SelectItem>
                    <SelectItem value="chemical">Chemical / Hazardous Material Permit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* PPE Multi-select */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Personal Protective Equipment (PPE)</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PPE_OPTIONS.map((item) => {
                  const isChecked = ppeRequirements.includes(item);
                  return (
                    <label
                      key={item}
                      className={cn(
                        "flex items-center gap-2 p-2 rounded-md border text-xs cursor-pointer select-none",
                        isChecked
                          ? "border-primary bg-primary/10 text-foreground font-medium"
                          : "border-border hover:bg-muted/40 text-muted-foreground"
                      )}
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => {
                          setPpeRequirements((prev) =>
                            prev.includes(item)
                              ? prev.filter((i) => i !== item)
                              : [...prev, item]
                          );
                        }}
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Hazard Assessment</label>
              <Textarea
                value={hazardAssessment}
                onChange={(e) => setHazardAssessment(e.target.value)}
                placeholder="Identify mechanical pinch points, 480V arc flash, hydraulic pressure lines, or thermal hazards..."
                rows={2}
                className="text-xs bg-card border-border"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Specific Safety Instructions</label>
              <Textarea
                value={safetyInstructions}
                onChange={(e) => setSafetyInstructions(e.target.value)}
                placeholder="e.g. Padlock MCC 14-C; verify zero potential with Fluke 87V meter before opening junction box..."
                rows={2}
                className="text-xs bg-card border-border"
              />
            </div>
          </div>
        )}
      </div>

      {/* ─── SECTION 6: Parts and Resources ─────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection(6)}
          className="flex items-center justify-between w-full p-3.5 text-left bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Package className="w-4 h-4 text-primary" />
            <span>6. Parts and Material Resources</span>
          </div>
          {openSections[6] ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {openSections[6] && (
          <div className="p-4 space-y-3.5 border-t border-border">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">Allocated Spare Parts</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddPartRow}
                className="h-7 text-xs border-border bg-card hover:bg-muted"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Part Line
              </Button>
            </div>

            {parts.length === 0 ? (
              <div className="text-xs text-muted-foreground italic p-4 text-center border border-dashed rounded-lg">
                No spare parts allocated yet. Click &quot;Add Part Line&quot; to reserve materials.
              </div>
            ) : (
              <div className="space-y-2">
                {parts.map((part, index) => (
                  <div
                    key={index}
                    className="p-3 rounded-lg border border-border bg-muted/30 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center text-xs"
                  >
                    <div className="sm:col-span-4 space-y-1">
                      <span className="text-[11px] text-muted-foreground block">Select Catalog Item</span>
                      <Select
                        value={part.partNumber}
                        onValueChange={(val) => {
                          if (val) handleUpdatePartRow(index, "partNumber", val);
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs bg-card border-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MOCK_PARTS_CATALOG.map((item) => (
                            <SelectItem key={item.partNumber} value={item.partNumber}>
                              {item.partName} (${item.unitCost.toFixed(2)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <span className="text-[11px] text-muted-foreground block">Quantity</span>
                      <Input
                        type="number"
                        min="1"
                        value={part.quantity}
                        onChange={(e) =>
                          handleUpdatePartRow(index, "quantity", parseInt(e.target.value, 10) || 1)
                        }
                        className="h-8 text-xs bg-card border-border"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <span className="text-[11px] text-muted-foreground block">Unit Cost ($)</span>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={part.unitCost}
                        onChange={(e) =>
                          handleUpdatePartRow(index, "unitCost", parseFloat(e.target.value) || 0)
                        }
                        className="h-8 text-xs bg-card border-border"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <span className="text-[11px] text-muted-foreground block">Line Total</span>
                      <div className="h-8 flex items-center font-mono font-bold text-foreground">
                        ${(part.quantity * part.unitCost).toFixed(2)}
                      </div>
                    </div>

                    <div className="sm:col-span-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemovePartRow(index)}
                        className="h-8 w-8 text-muted-foreground hover:text-danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Total Cost Summary Ledger */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-lg border border-border bg-card flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Estimated Total Material Cost:</div>
                  <div className="text-lg font-bold font-mono text-foreground">
                    ${calculatedMaterialCost.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-border bg-card space-y-1">
                <label className="text-xs text-muted-foreground block">
                  Estimated External Contractor Cost ($)
                </label>
                <Input
                  type="number"
                  min="0"
                  step="50"
                  value={estimatedExternalCost}
                  onChange={(e) => setEstimatedExternalCost(e.target.value)}
                  className="h-8 text-xs bg-card border-border font-mono"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── SECTION 7: Attachments ─────────────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection(7)}
          className="flex items-center justify-between w-full p-3.5 text-left bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Paperclip className="w-4 h-4 text-primary" />
            <span>7. Technical Documents & Media Attachments</span>
          </div>
          {openSections[7] ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {openSections[7] && (
          <div className="p-4 space-y-3.5 border-t border-border">
            {/* Mock Drag & Drop Upload Area */}
            <div
              onClick={handleMockUpload}
              className="border-2 border-dashed border-border hover:border-primary/60 rounded-lg p-6 text-center bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <UploadCloud className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm font-semibold text-foreground">
                Click to attach mock files (drawings, photos, equipment manuals)
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Supports PDF, DWG, JPG, PNG, MP4 up to 50MB (Mock Upload System)
              </p>
            </div>

            {/* Attachments Preview List */}
            {attachments.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {attachments.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {file.type === "photo_before" || file.type === "photo_after" ? (
                        <ImageIcon className="w-4 h-4 text-info shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 text-primary shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-medium text-foreground truncate">{file.name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {(file.sizeBytes / 1024 / 1024).toFixed(2)} MB • {file.type}
                        </div>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveAttachment(idx)}
                      className="h-7 w-7 text-muted-foreground hover:text-danger"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="text-xs h-9"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="text-xs h-9 bg-primary text-primary-foreground font-semibold px-5"
        >
          {isSubmitting ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
