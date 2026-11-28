import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { AppError } from '../middleware/errorHandler';
import { WorkOrder, ProductionBatch, QualityInspection, User } from '../types';

export class ProductionService {
  static getAll(): WorkOrder[] {
    return Array.from(db.workOrders.values());
  }

  static getById(id: string): WorkOrder {
    const wo = db.workOrders.get(id);
    if (!wo) {
      throw new AppError(`Work order ${id} not found`, 404, 'WORK_ORDER_NOT_FOUND');
    }
    return wo;
  }

  static create(data: {
    bomId: string;
    warehouseId: string;
    targetQuantity: number;
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    plannedStartDate: string;
    plannedEndDate: string;
    notes?: string;
  }, user: User): WorkOrder {
    const bom = db.boms.get(data.bomId);
    if (!bom || !bom.isActive) {
      throw new AppError(`Active BOM ${data.bomId} not found`, 404, 'BOM_NOT_FOUND');
    }

    if (data.targetQuantity <= 0) {
      throw new AppError('Target quantity must be greater than zero', 400, 'INVALID_QUANTITY');
    }

    const woId = uuidv4();
    const woCount = db.workOrders.size + 1;
    const woNumber = `WO-${new Date().getFullYear()}-${String(woCount).padStart(4, '0')}`;

    const workOrder: WorkOrder = {
      id: woId,
      woNumber,
      bomId: bom.id,
      itemId: bom.itemId,
      warehouseId: data.warehouseId,
      targetQuantity: data.targetQuantity,
      producedQuantity: 0,
      scrappedQuantity: 0,
      status: 'DRAFT',
      priority: data.priority || 'MEDIUM',
      plannedStartDate: data.plannedStartDate,
      plannedEndDate: data.plannedEndDate,
      assignedPlannerId: user.id,
      notes: data.notes,
      reservations: []
    };

    db.workOrders.set(workOrder.id, workOrder);
    db.logAudit(user.id, 'CREATE', 'WORK_ORDER', woId, null, workOrder);
    return workOrder;
  }

  /**
   * Release Work Order & Atomically Reserve Raw Materials:
   * Prevents race conditions and over-allocation when multiple work orders compete for stock.
   */
  static async releaseAndReserve(woId: string, user: User): Promise<WorkOrder> {
    const wo = this.getById(woId);
    if (wo.status !== 'DRAFT') {
      throw new AppError(`Cannot release work order in status '${wo.status}'`, 400, 'INVALID_STATUS');
    }

    const bom = db.boms.get(wo.bomId);
    if (!bom) {
      throw new AppError(`BOM not found for work order ${wo.woNumber}`, 404, 'BOM_NOT_FOUND');
    }

    // Calculate required components based on target quantity and scrap factor
    const requirements = bom.components.map(c => ({
      itemId: c.componentItemId,
      quantity: wo.targetQuantity * c.quantityPerUnit * (1.0 + c.scrapFactor)
    }));

    // Perform atomic reservation check and mutex lock
    const reservations = await db.reserveMaterialsAtomic(wo.id, wo.warehouseId, requirements);

    wo.reservations = reservations;
    wo.status = 'RESERVED';
    wo.actualStartDate = new Date().toISOString();

    db.logAudit(user.id, 'RELEASE_AND_RESERVE', 'WORK_ORDER', wo.id, null, { status: 'RESERVED', reservations });
    return wo;
  }

  /**
   * Issue Reserved Materials into Production Floor:
   * Consumes inventory, writes double-entry ledger entries, and transitions to IN_PROGRESS.
   */
  static issueMaterials(woId: string, user: User): WorkOrder {
    const wo = this.getById(woId);
    if (wo.status !== 'RESERVED') {
      throw new AppError(`Cannot issue materials for work order in status '${wo.status}'. Must be RESERVED.`, 400, 'INVALID_STATUS');
    }

    for (const res of wo.reservations) {
      if (res.status === 'RESERVED') {
        const item = db.items.get(res.itemId);
        // Find corresponding batch to deduct
        let remainingToDeduct = res.reservedQuantity;

        for (const bal of db.inventoryBalances.values()) {
          if (bal.itemId === res.itemId && bal.warehouseId === res.warehouseId && remainingToDeduct > 0) {
            const deduct = Math.min(bal.reservedQuantity, remainingToDeduct);
            if (deduct > 0) {
              bal.reservedQuantity -= deduct;
              // Deduct from physical on hand and write to stock ledger
              db.recordStockMovement({
                transactionType: 'WORK_ORDER_ISSUE',
                itemId: res.itemId,
                warehouseId: res.warehouseId,
                binId: bal.binId,
                batchNumber: bal.batchNumber,
                quantityDelta: -deduct,
                unitCost: item?.standardCost || 0,
                referenceId: wo.id,
                referenceType: 'WORK_ORDER',
                reason: `Material issued for production run ${wo.woNumber}`,
                userId: user.id
              });
              remainingToDeduct -= deduct;
            }
          }
        }

        res.issuedQuantity = res.reservedQuantity;
        res.status = 'ISSUED';
      }
    }

    wo.status = 'IN_PROGRESS';
    db.logAudit(user.id, 'ISSUE_MATERIALS', 'WORK_ORDER', wo.id, null, { status: 'IN_PROGRESS' });
    return wo;
  }

  /**
   * Complete Work Order:
   * Registers output finished goods into a new production batch (quarantined for QC),
   * records stock receipt ledger entry, and creates finished good inspection.
   */
  static completeWorkOrder(data: {
    workOrderId: string;
    producedQuantity: number;
    scrappedQuantity?: number;
    binId?: string;
  }, user: User) {
    const wo = this.getById(data.workOrderId);
    if (wo.status !== 'IN_PROGRESS') {
      throw new AppError(`Cannot complete work order in status '${wo.status}'. Must be IN_PROGRESS.`, 400, 'INVALID_STATUS');
    }

    if (data.producedQuantity <= 0) {
      throw new AppError('Produced quantity must be greater than zero', 400, 'INVALID_QUANTITY');
    }

    const item = db.items.get(wo.itemId);
    const batchId = uuidv4();
    const batchNumber = `BAT-FG-${Date.now().toString().slice(-6)}`;
    const binId = data.binId || 'bin-a1-02';

    // 1. Create Production Batch in QUARANTINE status
    const batch: ProductionBatch = {
      id: batchId,
      batchNumber,
      workOrderId: wo.id,
      itemId: wo.itemId,
      quantity: data.producedQuantity,
      status: 'QUARANTINE',
      manufacturingDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]
    };
    db.productionBatches.set(batch.id, batch);

    // 2. Record finished goods receipt in stock ledger (quarantine hold)
    db.recordStockMovement({
      transactionType: 'WORK_ORDER_RECEIPT',
      itemId: wo.itemId,
      warehouseId: wo.warehouseId,
      binId,
      batchNumber,
      quantityDelta: data.producedQuantity,
      unitCost: item?.standardCost || 0,
      referenceId: wo.id,
      referenceType: 'WORK_ORDER',
      reason: `Production output completed for ${wo.woNumber}`,
      userId: user.id,
      isQuarantine: true
    });

    // 3. Automated Finished Good Release Quality Inspection
    const qcId = uuidv4();
    const qc: QualityInspection = {
      id: qcId,
      inspectionNumber: `QC-FG-${Date.now().toString().slice(-6)}`,
      inspectionType: 'FINISHED_GOOD_RELEASE',
      referenceId: batch.id,
      referenceType: 'PRODUCTION_BATCH',
      itemId: wo.itemId,
      batchNumber,
      inspectorId: user.id,
      sampleSize: Math.max(1, Math.ceil(data.producedQuantity * 0.05)),
      status: 'PENDING',
      remarks: `Pre-release QA inspection for finished good ${item?.name}`,
      parameters: [
        { id: uuidv4(), inspectionId: qcId, parameterName: 'Dimensional & Calibration Tolerance', targetValue: '100% within Spec', passFail: true },
        { id: uuidv4(), inspectionId: qcId, parameterName: 'Firmware & Telemetry Ping Test', targetValue: 'Online 200 OK', passFail: true }
      ]
    };
    db.qualityInspections.set(qc.id, qc);

    wo.producedQuantity = data.producedQuantity;
    wo.scrappedQuantity = data.scrappedQuantity || 0;
    wo.status = 'QUALITY_HOLD';
    wo.actualEndDate = new Date().toISOString();

    db.logAudit(user.id, 'COMPLETE', 'WORK_ORDER', wo.id, null, {
      producedQuantity: data.producedQuantity,
      batchNumber,
      status: 'QUALITY_HOLD'
    });

    return { workOrder: wo, batch, qualityInspection: qc };
  }
}
