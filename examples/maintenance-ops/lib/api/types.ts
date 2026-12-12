// Response shapes of /api/v1, as described in openapi.yaml. Dates are ISO 8601 strings.
import type {
  AssetType,
  Priority,
  TenantBranding,
  TenantFeatures,
  TenantLabels,
  UserRole,
  WorkOrderStatus,
} from "../db/schema";

export interface TenantSettings {
  id: string;
  name: string;
  branding: TenantBranding;
  features: TenantFeatures;
  labels: TenantLabels;
}

export interface UserSummary {
  id: string;
  name: string;
  role: UserRole;
  siteId: string | null;
}

export interface Session {
  user: UserSummary | null;
}

export interface SiteSummary {
  id: string;
  name: string;
  city: string;
  assetCount: number;
  openWorkOrders: number;
  inProgressWorkOrders: number;
  overdueWorkOrders: number;
  overduePlans: number;
}

export interface AssetSummary {
  id: string;
  siteId: string;
  siteName: string;
  name: string;
  type: AssetType;
  serialNumber: string;
  odometerKm: number | null;
}

export interface MaintenancePlanItem {
  id: string;
  assetId: string;
  assetName: string;
  assetType: AssetType;
  siteId: string;
  siteName: string;
  task: string;
  intervalDays: number;
  lastDoneAt: string;
  nextDueAt: string;
  overdue: boolean;
}

export interface WorkOrderItem {
  id: string;
  title: string;
  status: WorkOrderStatus;
  priority: Priority;
  assetId: string;
  assetName: string;
  assetType: AssetType;
  siteId: string;
  siteName: string;
  /** Technician's name only: contact details never leave the database. */
  assignedTechName: string | null;
  createdAt: string;
  dueAt: string;
  closedAt: string | null;
  overdue: boolean;
}

export interface AssetDetail extends AssetSummary {
  maintenancePlans: MaintenancePlanItem[];
  workOrders: WorkOrderItem[];
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
