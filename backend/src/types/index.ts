export type UserRole =
  | 'ADMIN'
  | 'PROCUREMENT_OFFICER'
  | 'SUPPLIER'
  | 'WAREHOUSE_OPERATOR'
  | 'PRODUCTION_PLANNER'
  | 'QUALITY_INSPECTOR'
  | 'FINANCE_OFFICER';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  plantId: string;
  warehouseId?: string;
  department: string;
  approvalLimit: number;
  supplierId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface UnitOfMeasure {
  id: string;
  code: string;
  name: string;
  baseUnit: string;
  conversionFactor: number;
  category: 'WEIGHT' | 'VOLUME' | 'COUNT' | 'LENGTH';
}

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  location: string;
  address: string;
  capacitySqft: number;
  isActive: boolean;
}

export interface Bin {
  id: string;
  warehouseId: string;
  binCode: string;
  aisle: string;
  rack: string;
  shelf: string;
  binType: string;
  maxWeightKg: number;
  isActive: boolean;
}

export interface Item {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: 'RAW_MATERIAL' | 'WIP' | 'FINISHED_GOOD' | 'PACKAGING';
  uomId: string;
  minStock: number;
  reorderPoint: number;
  safetyStock: number;
  standardCost: number;
  leadTimeDays: number;
  isActive: boolean;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactEmail: string;
  phone: string;
  address: string;
  rating: number;
  paymentTerms: string;
  leadTimeDays: number;
  status: 'ACTIVE' | 'ON_HOLD' | 'SUSPENDED';
}

export type POStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PENDING_FINANCE_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'CANCELLED';

export interface PurchaseLine {
  id: string;
  poId: string;
  itemId: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitPrice: number;
  lineTotal: number;
  status: 'PENDING' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  status: POStatus;
  totalAmount: number;
  currency: string;
  approvalLimitTier: string;
  approvedBy?: string;
  approvedAt?: string;
  expectedDeliveryDate: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  lines: PurchaseLine[];
}

export interface GoodsReceiptLine {
  id: string;
  receiptId: string;
  purchaseLineId: string;
  itemId: string;
  binId?: string;
  quantityReceived: number;
  batchNumber: string;
  expiryDate?: string;
  unitCost: number;
}

export interface GoodsReceipt {
  id: string;
  receiptNumber: string;
  poId: string;
  supplierId: string;
  warehouseId: string;
  carrier?: string;
  trackingNumber?: string;
  status: 'RECEIVED' | 'INSPECTION_PENDING' | 'ACCEPTED' | 'REJECTED';
  receivedBy: string;
  receivedAt: string;
  idempotencyKey?: string;
  notes?: string;
  lines: GoodsReceiptLine[];
}

export interface StockLedgerEntry {
  id: string;
  transactionType:
    | 'PURCHASE_RECEIPT'
    | 'WORK_ORDER_ISSUE'
    | 'WORK_ORDER_RECEIPT'
    | 'QUALITY_HOLD'
    | 'QUALITY_RELEASE'
    | 'STOCK_ADJUSTMENT'
    | 'DISPATCH';
  itemId: string;
  warehouseId: string;
  binId?: string;
  batchNumber?: string;
  quantityDelta: number;
  balanceAfter: number;
  unitCost: number;
  referenceId?: string;
  referenceType?: string;
  reason?: string;
  createdBy?: string;
  createdAt: string;
}

export interface InventoryBalance {
  id: string;
  itemId: string;
  warehouseId: string;
  binId?: string;
  batchNumber: string;
  onHandQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  quarantineQuantity: number;
  lastUpdated: string;
}

export interface BOMComponent {
  id: string;
  bomId: string;
  componentItemId: string;
  quantityPerUnit: number;
  scrapFactor: number;
  uomId: string;
  notes?: string;
}

export interface BillOfMaterials {
  id: string;
  itemId: string;
  bomCode: string;
  version: string;
  description: string;
  batchSize: number;
  yieldPercentage: number;
  isActive: boolean;
  components: BOMComponent[];
}

export type WorkOrderStatus =
  | 'DRAFT'
  | 'RELEASED'
  | 'RESERVED'
  | 'IN_PROGRESS'
  | 'QUALITY_HOLD'
  | 'COMPLETED'
  | 'CANCELLED';

export interface MaterialReservation {
  id: string;
  workOrderId: string;
  itemId: string;
  warehouseId: string;
  reservedQuantity: number;
  issuedQuantity: number;
  status: 'RESERVED' | 'PARTIALLY_ISSUED' | 'ISSUED' | 'RELEASED';
}

export interface WorkOrder {
  id: string;
  woNumber: string;
  bomId: string;
  itemId: string;
  warehouseId: string;
  targetQuantity: number;
  producedQuantity: number;
  scrappedQuantity: number;
  status: WorkOrderStatus;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate?: string;
  actualEndDate?: string;
  assignedPlannerId?: string;
  notes?: string;
  reservations: MaterialReservation[];
}

export interface ProductionBatch {
  id: string;
  batchNumber: string;
  workOrderId: string;
  itemId: string;
  quantity: number;
  status: 'QUARANTINE' | 'RELEASED' | 'REJECTED';
  manufacturingDate: string;
  expiryDate?: string;
}

export interface QualityTestParameter {
  id: string;
  inspectionId: string;
  parameterName: string;
  targetValue: string;
  minTolerance?: number;
  maxTolerance?: number;
  measuredValue?: number;
  passFail: boolean;
  notes?: string;
}

export interface QualityInspection {
  id: string;
  inspectionNumber: string;
  inspectionType: 'RECEIPT_INSPECTION' | 'IN_PROCESS' | 'FINISHED_GOOD_RELEASE';
  referenceId: string;
  referenceType: string;
  itemId: string;
  batchNumber: string;
  inspectorId: string;
  sampleSize: number;
  status: 'PENDING' | 'PASSED' | 'FAILED' | 'CONDITIONAL';
  remarks?: string;
  inspectedAt?: string;
  parameters: QualityTestParameter[];
}

export interface DispatchItem {
  id: string;
  dispatchId: string;
  itemId: string;
  batchNumber: string;
  quantity: number;
  unitPrice: number;
}

export interface Dispatch {
  id: string;
  dispatchNumber: string;
  customerName: string;
  destinationAddress: string;
  warehouseId: string;
  status: 'PREPARING' | 'PACKED' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED';
  carrier?: string;
  trackingNumber?: string;
  dispatchDate?: string;
  createdBy?: string;
  createdAt: string;
  items: DispatchItem[];
}

export interface AuditLog {
  id: string;
  userId?: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues?: any;
  newValues?: any;
  ipAddress?: string;
  createdAt: string;
}
