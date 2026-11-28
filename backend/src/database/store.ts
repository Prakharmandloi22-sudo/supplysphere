import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import {
  User, Warehouse, Bin, UnitOfMeasure, Item, Supplier,
  PurchaseOrder, PurchaseLine, GoodsReceipt, GoodsReceiptLine,
  StockLedgerEntry, InventoryBalance, BillOfMaterials, BOMComponent,
  WorkOrder, MaterialReservation, ProductionBatch,
  QualityInspection, QualityTestParameter, Dispatch, DispatchItem,
  AuditLog
} from '../types';
import { AppError } from '../middleware/errorHandler';

class DatabaseStore {
  public users: Map<string, User> = new Map();
  public warehouses: Map<string, Warehouse> = new Map();
  public bins: Map<string, Bin> = new Map();
  public uoms: Map<string, UnitOfMeasure> = new Map();
  public items: Map<string, Item> = new Map();
  public suppliers: Map<string, Supplier> = new Map();
  public purchaseOrders: Map<string, PurchaseOrder> = new Map();
  public goodsReceipts: Map<string, GoodsReceipt> = new Map();
  public stockLedger: StockLedgerEntry[] = [];
  public inventoryBalances: Map<string, InventoryBalance> = new Map(); // key: `${itemId}_${warehouseId}_${batchNumber}`
  public boms: Map<string, BillOfMaterials> = new Map();
  public workOrders: Map<string, WorkOrder> = new Map();
  public productionBatches: Map<string, ProductionBatch> = new Map();
  public qualityInspections: Map<string, QualityInspection> = new Map();
  public dispatches: Map<string, Dispatch> = new Map();
  public auditLogs: AuditLog[] = [];
  public stockAdjustments: any[] = [];

  // Concurrency mutex lock for atomic reservation & ledger updates
  private reservationMutex: Map<string, Promise<void>> = new Map();

  constructor() {
    this.seedInitialData();
  }

  public resetToSeed() {
    this.users.clear();
    this.warehouses.clear();
    this.bins.clear();
    this.uoms.clear();
    this.items.clear();
    this.suppliers.clear();
    this.purchaseOrders.clear();
    this.goodsReceipts.clear();
    this.stockLedger = [];
    this.inventoryBalances.clear();
    this.boms.clear();
    this.workOrders.clear();
    this.productionBatches.clear();
    this.qualityInspections.clear();
    this.dispatches.clear();
    this.auditLogs = [];
    this.stockAdjustments = [];
    this.seedInitialData();
  }

  private seedInitialData() {
    // 1. UOMs
    const uomKg: UnitOfMeasure = { id: 'uom-kg', code: 'KG', name: 'Kilogram', baseUnit: 'KG', conversionFactor: 1.0, category: 'WEIGHT' };
    const uomL: UnitOfMeasure = { id: 'uom-l', code: 'L', name: 'Liter', baseUnit: 'L', conversionFactor: 1.0, category: 'VOLUME' };
    const uomPcs: UnitOfMeasure = { id: 'uom-pcs', code: 'PCS', name: 'Pieces', baseUnit: 'PCS', conversionFactor: 1.0, category: 'COUNT' };
    [uomKg, uomL, uomPcs].forEach(u => this.uoms.set(u.id, u));

    // 2. Warehouses & Bins
    const wh1: Warehouse = {
      id: 'wh-main-01',
      code: 'WH-MAIN-01',
      name: 'Central Industrial Warehouse',
      location: 'Detroit, MI',
      address: '100 Industrial Parkway, Detroit, MI 48201',
      capacitySqft: 50000,
      isActive: true
    };
    const wh2: Warehouse = {
      id: 'wh-east-02',
      code: 'WH-EAST-02',
      name: 'East Coast Distribution Center',
      location: 'Newark, NJ',
      address: '45 Logistics Way, Newark, NJ 07101',
      capacitySqft: 35000,
      isActive: true
    };
    [wh1, wh2].forEach(w => this.warehouses.set(w.id, w));

    const bin1: Bin = { id: 'bin-a1-01', warehouseId: 'wh-main-01', binCode: 'BIN-A1-01', aisle: 'A1', rack: 'R1', shelf: 'S1', binType: 'STANDARD', maxWeightKg: 1000, isActive: true };
    const bin2: Bin = { id: 'bin-a1-02', warehouseId: 'wh-main-01', binCode: 'BIN-A1-02', aisle: 'A1', rack: 'R1', shelf: 'S2', binType: 'STANDARD', maxWeightKg: 1000, isActive: true };
    [bin1, bin2].forEach(b => this.bins.set(b.id, b));

    // 3. Suppliers
    const sup1: Supplier = {
      id: 'sup-apex',
      code: 'SUP-APEX',
      name: 'Apex Precision Metals Inc',
      contactEmail: 'supplier.rep@apexmetals.com',
      phone: '+1-555-019-2834',
      address: '12 Metallurgy Blvd, Cleveland, OH',
      rating: 4.85,
      paymentTerms: 'NET_30',
      leadTimeDays: 5,
      status: 'ACTIVE'
    };
    const sup2: Supplier = {
      id: 'sup-poly',
      code: 'SUP-POLY',
      name: 'PolymerTech Global',
      contactEmail: 'sales@polymertech.com',
      phone: '+1-555-014-9921',
      address: '800 Chemical Park, Wilmington, DE',
      rating: 4.60,
      paymentTerms: 'NET_45',
      leadTimeDays: 7,
      status: 'ACTIVE'
    };
    [sup1, sup2].forEach(s => this.suppliers.set(s.id, s));

    // 4. Users (hash for 'password123')
    const pwdHash = bcrypt.hashSync('password123', 10);
    const usersList: User[] = [
      { id: 'usr-admin', email: 'admin@supplysphere.internal', passwordHash: pwdHash, fullName: 'System Administrator', role: 'ADMIN', plantId: 'PLANT-01', warehouseId: 'wh-main-01', department: 'Operations', approvalLimit: 1000000, isActive: true, createdAt: new Date().toISOString() },
      { id: 'usr-proc', email: 'procurement@supplysphere.internal', passwordHash: pwdHash, fullName: 'Sarah Jenkins', role: 'PROCUREMENT_OFFICER', plantId: 'PLANT-01', warehouseId: 'wh-main-01', department: 'Procurement', approvalLimit: 25000, isActive: true, createdAt: new Date().toISOString() },
      { id: 'usr-wh', email: 'warehouse@supplysphere.internal', passwordHash: pwdHash, fullName: 'Carlos Rodriguez', role: 'WAREHOUSE_OPERATOR', plantId: 'PLANT-01', warehouseId: 'wh-main-01', department: 'Warehouse', approvalLimit: 5000, isActive: true, createdAt: new Date().toISOString() },
      { id: 'usr-plan', email: 'planner@supplysphere.internal', passwordHash: pwdHash, fullName: 'Dr. Elena Rostova', role: 'PRODUCTION_PLANNER', plantId: 'PLANT-01', warehouseId: 'wh-main-01', department: 'Production', approvalLimit: 50000, isActive: true, createdAt: new Date().toISOString() },
      { id: 'usr-qc', email: 'quality@supplysphere.internal', passwordHash: pwdHash, fullName: 'Marcus Chen', role: 'QUALITY_INSPECTOR', plantId: 'PLANT-01', warehouseId: 'wh-main-01', department: 'Quality', approvalLimit: 10000, isActive: true, createdAt: new Date().toISOString() },
      { id: 'usr-fin', email: 'finance@supplysphere.internal', passwordHash: pwdHash, fullName: 'David Sterling', role: 'FINANCE_OFFICER', plantId: 'PLANT-01', warehouseId: 'wh-main-01', department: 'Finance', approvalLimit: 250000, isActive: true, createdAt: new Date().toISOString() },
      { id: 'usr-sup', email: 'supplier.rep@apexmetals.com', passwordHash: pwdHash, fullName: 'Alex Vance', role: 'SUPPLIER', plantId: 'PLANT-01', department: 'External Sales', approvalLimit: 0, supplierId: 'sup-apex', isActive: true, createdAt: new Date().toISOString() }
    ];
    usersList.forEach(u => this.users.set(u.id, u));

    // 5. Items
    const item1: Item = { id: 'item-alum', sku: 'RM-ALUM-6061', name: 'Aluminum Alloy 6061-T6 Bar', description: 'Aerospace grade extruded bar', category: 'RAW_MATERIAL', uomId: 'uom-kg', minStock: 200, reorderPoint: 500, safetyStock: 150, standardCost: 18.50, leadTimeDays: 5, isActive: true };
    const item2: Item = { id: 'item-poly', sku: 'RM-POLY-HDPE', name: 'HDPE Granules Grade A', description: 'High density polymer resin', category: 'RAW_MATERIAL', uomId: 'uom-kg', minStock: 300, reorderPoint: 600, safetyStock: 200, standardCost: 4.25, leadTimeDays: 7, isActive: true };
    const item3: Item = { id: 'item-mcu', sku: 'COMP-MCU-32', name: 'Microcontroller 32-bit ARM Cortex', description: 'Automotive rated SoC', category: 'RAW_MATERIAL', uomId: 'uom-pcs', minStock: 100, reorderPoint: 250, safetyStock: 80, standardCost: 12.00, leadTimeDays: 14, isActive: true };
    const item4: Item = { id: 'item-box', sku: 'PKG-BOX-CORR', name: 'Reinforced Corrugated Box 40x30x20', description: 'Double wall shipping carton', category: 'PACKAGING', uomId: 'uom-pcs', minStock: 500, reorderPoint: 1000, safetyStock: 300, standardCost: 1.80, leadTimeDays: 3, isActive: true };
    const item5: Item = { id: 'item-fg', sku: 'FG-SENS-CTRL-X1', name: 'SphereSense Industrial Telemetry Unit', description: 'IoT Edge Sensor Hub and Controller', category: 'FINISHED_GOOD', uomId: 'uom-pcs', minStock: 20, reorderPoint: 50, safetyStock: 15, standardCost: 145.00, leadTimeDays: 2, isActive: true };
    [item1, item2, item3, item4, item5].forEach(i => this.items.set(i.id, i));

    // 6. Initial Balances & Stock Ledger
    this.setBalanceAndLedger(item1.id, 'wh-main-01', 'bin-a1-01', 'BAT-ALUM-2026-001', 850, 100, 18.50, 'Initial Opening Balance');
    this.setBalanceAndLedger(item2.id, 'wh-main-01', 'bin-a1-01', 'BAT-POLY-2026-001', 1200, 200, 4.25, 'Initial Opening Balance');
    this.setBalanceAndLedger(item3.id, 'wh-main-01', 'bin-a1-02', 'BAT-MCU-2026-001', 400, 50, 12.00, 'Initial Opening Balance');
    this.setBalanceAndLedger(item4.id, 'wh-main-01', 'bin-a1-02', 'BAT-PKG-2026-001', 1500, 50, 1.80, 'Initial Opening Balance');
    this.setBalanceAndLedger(item5.id, 'wh-main-01', 'bin-a1-02', 'BAT-FG-2026-001', 45, 10, 145.00, 'Initial Opening Balance', 5);

    // 7. BOM
    const bom: BillOfMaterials = {
      id: 'bom-sens-x1-v1',
      itemId: 'item-fg',
      bomCode: 'BOM-SENS-X1-V1',
      version: '1.0',
      description: 'SphereSense Controller standard assembly v1.0',
      batchSize: 1.0,
      yieldPercentage: 98.5,
      isActive: true,
      components: [
        { id: 'bc-1', bomId: 'bom-sens-x1-v1', componentItemId: 'item-alum', quantityPerUnit: 2.5, scrapFactor: 0.02, uomId: 'uom-kg', notes: 'Milled chassis' },
        { id: 'bc-2', bomId: 'bom-sens-x1-v1', componentItemId: 'item-poly', quantityPerUnit: 1.2, scrapFactor: 0.015, uomId: 'uom-kg', notes: 'Molded housing' },
        { id: 'bc-3', bomId: 'bom-sens-x1-v1', componentItemId: 'item-mcu', quantityPerUnit: 1.0, scrapFactor: 0.005, uomId: 'uom-pcs', notes: 'SMD Controller Board' },
        { id: 'bc-4', bomId: 'bom-sens-x1-v1', componentItemId: 'item-box', quantityPerUnit: 1.0, scrapFactor: 0.0, uomId: 'uom-pcs', notes: 'Packaging' }
      ]
    };
    this.boms.set(bom.id, bom);

    // 8. Purchase Order
    const po: PurchaseOrder = {
      id: 'po-2026-001',
      poNumber: 'PO-2026-001',
      supplierId: 'sup-apex',
      warehouseId: 'wh-main-01',
      status: 'APPROVED',
      totalAmount: 9250.00,
      currency: 'USD',
      approvalLimitTier: 'STANDARD',
      approvedBy: 'usr-proc',
      approvedAt: new Date().toISOString(),
      expectedDeliveryDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
      createdBy: 'usr-proc',
      createdAt: new Date().toISOString(),
      lines: [
        {
          id: 'pol-1',
          poId: 'po-2026-001',
          itemId: 'item-alum',
          quantityOrdered: 500,
          quantityReceived: 0,
          unitPrice: 18.50,
          lineTotal: 9250.00,
          status: 'PENDING'
        }
      ]
    };
    this.purchaseOrders.set(po.id, po);

    // 9. Work Order
    const wo: WorkOrder = {
      id: 'wo-2026-001',
      woNumber: 'WO-2026-001',
      bomId: 'bom-sens-x1-v1',
      itemId: 'item-fg',
      warehouseId: 'wh-main-01',
      targetQuantity: 40,
      producedQuantity: 0,
      scrappedQuantity: 0,
      status: 'RESERVED',
      priority: 'HIGH',
      plannedStartDate: new Date().toISOString().split('T')[0],
      plannedEndDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      assignedPlannerId: 'usr-plan',
      reservations: [
        { id: 'res-1', workOrderId: 'wo-2026-001', itemId: 'item-alum', warehouseId: 'wh-main-01', reservedQuantity: 100, issuedQuantity: 0, status: 'RESERVED' },
        { id: 'res-2', workOrderId: 'wo-2026-001', itemId: 'item-poly', warehouseId: 'wh-main-01', reservedQuantity: 48, issuedQuantity: 0, status: 'RESERVED' },
        { id: 'res-3', workOrderId: 'wo-2026-001', itemId: 'item-mcu', warehouseId: 'wh-main-01', reservedQuantity: 40, issuedQuantity: 0, status: 'RESERVED' },
        { id: 'res-4', workOrderId: 'wo-2026-001', itemId: 'item-box', warehouseId: 'wh-main-01', reservedQuantity: 40, issuedQuantity: 0, status: 'RESERVED' }
      ]
    };
    this.workOrders.set(wo.id, wo);
  }

  private setBalanceAndLedger(
    itemId: string,
    warehouseId: string,
    binId: string,
    batchNumber: string,
    onHand: number,
    reserved: number,
    cost: number,
    reason: string,
    quarantine: number = 0
  ) {
    const key = `${itemId}_${warehouseId}_${batchNumber}`;
    const balance: InventoryBalance = {
      id: uuidv4(),
      itemId,
      warehouseId,
      binId,
      batchNumber,
      onHandQuantity: onHand,
      reservedQuantity: reserved,
      availableQuantity: Math.max(0, onHand - reserved),
      quarantineQuantity: quarantine,
      lastUpdated: new Date().toISOString()
    };
    this.inventoryBalances.set(key, balance);

    this.stockLedger.push({
      id: uuidv4(),
      transactionType: 'PURCHASE_RECEIPT',
      itemId,
      warehouseId,
      binId,
      batchNumber,
      quantityDelta: onHand,
      balanceAfter: onHand,
      unitCost: cost,
      reason,
      createdAt: new Date().toISOString()
    });
  }

  // --- Capstone Domain Challenge: Atomic Material Reservation ---
  // Multiple concurrent production orders competing for limited raw materials.
  // Must prevent over-allocation and preserve stock ledger accuracy.
  public async reserveMaterialsAtomic(
    workOrderId: string,
    warehouseId: string,
    requirements: { itemId: string; quantity: number }[]
  ): Promise<MaterialReservation[]> {
    const lockKey = `lock_reservation_${warehouseId}`;
    
    // Acquire mutex to ensure sequential isolation during inventory reservation checks
    while (this.reservationMutex.has(lockKey)) {
      await this.reservationMutex.get(lockKey);
    }

    let releaseLock: () => void = () => {};
    const lockPromise = new Promise<void>(resolve => { releaseLock = resolve; });
    this.reservationMutex.set(lockKey, lockPromise);

    try {
      // Step 1: Pre-flight atomic check across ALL required items
      for (const req of requirements) {
        let totalAvailable = 0;
        for (const bal of this.inventoryBalances.values()) {
          if (bal.itemId === req.itemId && bal.warehouseId === warehouseId) {
            totalAvailable += (bal.onHandQuantity - bal.reservedQuantity);
          }
        }

        if (totalAvailable < req.quantity) {
          const item = this.items.get(req.itemId);
          throw new AppError(
            `Over-allocation prevented! Insufficient stock for ${item?.name || req.itemId}. Required: ${req.quantity}, Available: ${totalAvailable}`,
            409,
            'INSUFFICIENT_STOCK_FOR_RESERVATION',
            { itemId: req.itemId, required: req.quantity, available: totalAvailable }
          );
        }
      }

      // Step 2: Atomic allocation & reservation increment
      const createdReservations: MaterialReservation[] = [];

      for (const req of requirements) {
        let remainingToReserve = req.quantity;

        for (const bal of this.inventoryBalances.values()) {
          if (bal.itemId === req.itemId && bal.warehouseId === warehouseId && remainingToReserve > 0) {
            const availInThisBatch = bal.onHandQuantity - bal.reservedQuantity;
            if (availInThisBatch > 0) {
              const toTake = Math.min(availInThisBatch, remainingToReserve);
              bal.reservedQuantity += toTake;
              bal.availableQuantity = bal.onHandQuantity - bal.reservedQuantity;
              bal.lastUpdated = new Date().toISOString();
              remainingToReserve -= toTake;
            }
          }
        }

        const resObj: MaterialReservation = {
          id: uuidv4(),
          workOrderId,
          itemId: req.itemId,
          warehouseId,
          reservedQuantity: req.quantity,
          issuedQuantity: 0,
          status: 'RESERVED'
        };
        createdReservations.push(resObj);
      }

      return createdReservations;
    } finally {
      this.reservationMutex.delete(lockKey);
      releaseLock();
    }
  }

  // --- Double-Entry Stock Ledger Movement ---
  public recordStockMovement(params: {
    transactionType: StockLedgerEntry['transactionType'];
    itemId: string;
    warehouseId: string;
    binId?: string;
    batchNumber: string;
    quantityDelta: number; // + for receipt/return, - for issue/dispatch
    unitCost?: number;
    referenceId?: string;
    referenceType?: string;
    reason?: string;
    userId?: string;
    isQuarantine?: boolean;
  }): StockLedgerEntry {
    const key = `${params.itemId}_${params.warehouseId}_${params.batchNumber}`;
    let bal = this.inventoryBalances.get(key);

    if (!bal) {
      if (params.quantityDelta < 0) {
        throw new AppError(`Cannot issue stock for non-existent inventory balance (${key})`, 400, 'INSUFFICIENT_BALANCE');
      }
      bal = {
        id: uuidv4(),
        itemId: params.itemId,
        warehouseId: params.warehouseId,
        binId: params.binId,
        batchNumber: params.batchNumber,
        onHandQuantity: 0,
        reservedQuantity: 0,
        availableQuantity: 0,
        quarantineQuantity: 0,
        lastUpdated: new Date().toISOString()
      };
      this.inventoryBalances.set(key, bal);
    }

    const newOnHand = bal.onHandQuantity + params.quantityDelta;
    if (newOnHand < 0) {
      throw new AppError(
        `Negative inventory balance prohibited! Current: ${bal.onHandQuantity}, Delta: ${params.quantityDelta}`,
        400,
        'NEGATIVE_STOCK_VIOLATION'
      );
    }

    bal.onHandQuantity = newOnHand;
    if (params.isQuarantine) {
      bal.quarantineQuantity = Math.max(0, bal.quarantineQuantity + params.quantityDelta);
    }
    bal.availableQuantity = Math.max(0, bal.onHandQuantity - bal.reservedQuantity);
    bal.lastUpdated = new Date().toISOString();

    const ledgerEntry: StockLedgerEntry = {
      id: uuidv4(),
      transactionType: params.transactionType,
      itemId: params.itemId,
      warehouseId: params.warehouseId,
      binId: params.binId,
      batchNumber: params.batchNumber,
      quantityDelta: params.quantityDelta,
      balanceAfter: newOnHand,
      unitCost: params.unitCost || 0,
      referenceId: params.referenceId,
      referenceType: params.referenceType,
      reason: params.reason,
      createdBy: params.userId,
      createdAt: new Date().toISOString()
    };

    this.stockLedger.push(ledgerEntry);
    return ledgerEntry;
  }

  public logAudit(userId: string | undefined, action: string, entityType: string, entityId: string, oldValues?: any, newValues?: any, ip?: string) {
    this.auditLogs.push({
      id: uuidv4(),
      userId,
      action,
      entityType,
      entityId,
      oldValues,
      newValues,
      ipAddress: ip,
      createdAt: new Date().toISOString()
    });
  }
}

export const db = new DatabaseStore();
