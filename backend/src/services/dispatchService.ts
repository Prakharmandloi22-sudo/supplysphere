import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { AppError } from '../middleware/errorHandler';
import { Dispatch, DispatchItem, User } from '../types';

export class DispatchService {
  static getAll(): Dispatch[] {
    return Array.from(db.dispatches.values());
  }

  static getById(id: string): Dispatch {
    const d = db.dispatches.get(id);
    if (!d) {
      throw new AppError(`Dispatch ${id} not found`, 404, 'DISPATCH_NOT_FOUND');
    }
    return d;
  }

  /**
   * Assessment 07: Dispatch Readiness & Quality Hold Enforcement
   * Prohibits dispatching batches currently in QUARANTINE or REJECTED status!
   */
  static create(data: {
    customerName: string;
    destinationAddress: string;
    warehouseId: string;
    carrier?: string;
    items: Array<{
      itemId: string;
      batchNumber: string;
      quantity: number;
      unitPrice?: number;
    }>;
  }, user: User): Dispatch {
    if (!data.items || data.items.length === 0) {
      throw new AppError('Dispatch must contain at least one item', 400, 'EMPTY_DISPATCH_ITEMS');
    }

    const dispatchId = uuidv4();
    const dispatchItems: DispatchItem[] = [];

    for (const itemInput of data.items) {
      // 1. Quality Hold Verification
      const batch = Array.from(db.productionBatches.values()).find(b => b.batchNumber === itemInput.batchNumber);
      if (batch && batch.status !== 'RELEASED') {
        throw new AppError(
          `Dispatch blocked! Batch ${itemInput.batchNumber} has status '${batch.status}'. Only RELEASED batches can be dispatched.`,
          409,
          'QUALITY_HOLD_DISPATCH_BLOCKED',
          { batchNumber: itemInput.batchNumber, status: batch.status }
        );
      }

      // 2. Stock Verification
      const balanceKey = `${itemInput.itemId}_${data.warehouseId}_${itemInput.batchNumber}`;
      const bal = db.inventoryBalances.get(balanceKey);
      if (!bal || bal.availableQuantity < itemInput.quantity) {
        throw new AppError(
          `Insufficient available stock for batch ${itemInput.batchNumber}. Available: ${bal?.availableQuantity || 0}, Requested: ${itemInput.quantity}`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      // 3. Issue from stock ledger
      const item = db.items.get(itemInput.itemId);
      db.recordStockMovement({
        transactionType: 'DISPATCH',
        itemId: itemInput.itemId,
        warehouseId: data.warehouseId,
        binId: bal.binId,
        batchNumber: itemInput.batchNumber,
        quantityDelta: -itemInput.quantity,
        unitCost: item?.standardCost || 0,
        referenceId: dispatchId,
        referenceType: 'DISPATCH',
        reason: `Customer dispatch for ${data.customerName}`,
        userId: user.id
      });

      dispatchItems.push({
        id: uuidv4(),
        dispatchId,
        itemId: itemInput.itemId,
        batchNumber: itemInput.batchNumber,
        quantity: itemInput.quantity,
        unitPrice: itemInput.unitPrice || 0
      });
    }

    const dCount = db.dispatches.size + 1;
    const dispatchNumber = `DSP-${new Date().getFullYear()}-${String(dCount).padStart(4, '0')}`;
    const trackingNumber = `TRK-SPHERE-${Date.now().toString().slice(-8)}`;

    const dispatch: Dispatch = {
      id: dispatchId,
      dispatchNumber,
      customerName: data.customerName,
      destinationAddress: data.destinationAddress,
      warehouseId: data.warehouseId,
      status: 'DISPATCHED',
      carrier: data.carrier || 'FedEx Supply Chain Logistics',
      trackingNumber,
      dispatchDate: new Date().toISOString().split('T')[0],
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      items: dispatchItems
    };

    db.dispatches.set(dispatch.id, dispatch);
    db.logAudit(user.id, 'DISPATCH', 'DISPATCH', dispatch.id, null, dispatch);
    return dispatch;
  }
}
