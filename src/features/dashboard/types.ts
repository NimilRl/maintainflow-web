/**
 * @file types.ts
 * @description Frontend TypeScript types for role-based CMMS dashboards.
 */

// ─── ADMIN DASHBOARD TYPES ───────────────────────────────────────────────────

export interface AdminKpis {
  totalAssets: number;
  openWorkOrders: number;
  overduePercentage: number;
  activeUsers: number;
  totalMaintenanceCost: number;
  costTrendPercentage: number;
}

export interface CreatedVsCompletedPoint {
  date: string;
  created: number;
  completed: number;
}

export interface WorkOrdersByTypeMonth {
  month: string;
  corrective: number;
  preventive: number;
  emergency: number;
  inspection: number;
  other: number;
}

export interface AssetStatusItem {
  status: string;
  count: number;
}

export interface CostBySiteItem {
  siteId: string;
  siteName: string;
  totalCost: number;
}

export interface RecentActivityItem {
  id: string;
  entityType: string;
  action: string;
  userName: string;
  userAvatar?: string | null;
  timestamp: string;
}

export interface AdminDashboardResponse {
  kpis: AdminKpis;
  createdVsCompleted: CreatedVsCompletedPoint[];
  workOrdersByType: WorkOrdersByTypeMonth[];
  assetStatus: AssetStatusItem[];
  costBySite: CostBySiteItem[];
  recentActivity: RecentActivityItem[];
}

// ─── MANAGER DASHBOARD TYPES ─────────────────────────────────────────────────

export interface ManagerKpis {
  pmComplianceRate: number;
  pmComplianceTarget: number;
  mttrHours: number;
  mtbfHours: number;
  backlogCount: number;
  slaBreachesCount: number;
}

export interface MttrMtbfTrendPoint {
  period: string;
  mttrHours: number;
  mtbfHours: number;
}

export interface TopAssetByDowntime {
  assetId: string;
  assetName: string;
  assetTag?: string;
  downtimeHours: number;
  incidentCount: number;
}

export interface TopAssetByCost {
  assetId: string;
  assetName: string;
  assetTag?: string;
  totalCost: number;
}

export interface TechnicianWorkloadItem {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  open: number;
  inProgress: number;
  completedThisWeek: number;
}

export interface FailureHeatmapCell {
  dayOfWeek: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  hourOfDay: number; // 0 to 23
  incidentCount: number;
}

export interface UpcomingMaintenanceItem {
  id: string;
  title: string;
  assetName?: string;
  scheduledDate: string;
  priority: string;
  assigneeName?: string;
}

export interface OverdueWorkOrderItem {
  id: string;
  woNumber: string;
  title: string;
  priority: string;
  dueDate: string;
  daysOverdue: number;
  assigneeName?: string;
}

export interface ManagerDashboardResponse {
  kpis: ManagerKpis;
  mttrMtbfTrend: MttrMtbfTrendPoint[];
  topAssetsByDowntime: TopAssetByDowntime[];
  topAssetsByCost: TopAssetByCost[];
  technicianWorkload: TechnicianWorkloadItem[];
  failureHeatmap: FailureHeatmapCell[];
  upcomingScheduledMaintenance: UpcomingMaintenanceItem[];
  overdueWorkOrders: OverdueWorkOrderItem[];
}

// ─── TECHNICIAN DASHBOARD TYPES ──────────────────────────────────────────────

export interface TechnicianKpis {
  myOpenTasks: number;
  dueToday: number;
  overdue: number;
  completedThisWeek: number;
}

export interface TechnicianTaskItem {
  id: string;
  woNumber: string;
  title: string;
  priority: string;
  status: string;
  dueDate?: string | null;
  assetName?: string | null;
  locationName?: string | null;
  categoryName?: string | null;
}

export interface CompletedTrendPoint {
  date: string;
  count: number;
}

export interface TechnicianPmItem {
  id: string;
  title: string;
  nextRunAt: string;
  assetName?: string | null;
  frequency?: string | null;
}

export interface LowStockPartForAssignedWork {
  partId: string;
  partName: string;
  sku?: string | null;
  quantityOnHand: number;
  minimumQuantity: number;
  workOrderId: string;
  workOrderNumber: string;
}

export interface TechnicianDashboardResponse {
  kpis: TechnicianKpis;
  tasks: TechnicianTaskItem[];
  completedTrend: CompletedTrendPoint[];
  upcomingPms: TechnicianPmItem[];
  lowStockPartsForAssignedWork: LowStockPartForAssignedWork[];
}

// ─── COMMON DASHBOARD FILTER STATE ──────────────────────────────────────────

export interface DashboardFilterState {
  siteId?: string | null;
  dateRange: "7d" | "30d" | "90d" | "year";
  startDate?: string;
  endDate?: string;
}

