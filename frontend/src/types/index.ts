export type UserRole =
  | 'ADMIN'
  | 'PROCUREMENT_OFFICER'
  | 'SUPPLIER'
  | 'WAREHOUSE_OPERATOR'
  | 'PRODUCTION_PLANNER'
  | 'QUALITY_INSPECTOR'
  | 'FINANCE_OFFICER';

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  plantId: string;
  warehouseId?: string;
  department: string;
  approvalLimit: number;
  token?: string;
}

export const DEMO_USERS: Record<UserRole, { email: string; name: string; role: UserRole; limit: number; desc: string }> = {
  ADMIN: { email: 'admin@supplysphere.internal', name: 'System Administrator', role: 'ADMIN', limit: 1000000, desc: 'Full System Control & Override' },
  PROCUREMENT_OFFICER: { email: 'procurement@supplysphere.internal', name: 'Sarah Jenkins', role: 'PROCUREMENT_OFFICER', limit: 25000, desc: 'Creates POs, Approvals up to $25k' },
  FINANCE_OFFICER: { email: 'finance@supplysphere.internal', name: 'David Sterling', role: 'FINANCE_OFFICER', limit: 250000, desc: 'High Tier PO & Adjustment Approvals' },
  PRODUCTION_PLANNER: { email: 'planner@supplysphere.internal', name: 'Dr. Elena Rostova', role: 'PRODUCTION_PLANNER', limit: 50000, desc: 'BOMs, Work Orders & MRP' },
  WAREHOUSE_OPERATOR: { email: 'warehouse@supplysphere.internal', name: 'Carlos Rodriguez', role: 'WAREHOUSE_OPERATOR', limit: 5000, desc: 'Receipts, Stock Movement & Dispatch' },
  QUALITY_INSPECTOR: { email: 'quality@supplysphere.internal', name: 'Marcus Chen', role: 'QUALITY_INSPECTOR', limit: 10000, desc: 'QA Testing, Batch Release & Hold' },
  SUPPLIER: { email: 'supplier.rep@apexmetals.com', name: 'Alex Vance (Apex Metals)', role: 'SUPPLIER', limit: 0, desc: 'External Supplier Portal Access' }
};
