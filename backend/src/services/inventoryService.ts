import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { AppError } from '../middleware/errorHandler';
import { InventoryBalance, StockLedgerEntry, User } from '../types';

export class InventoryService {
  static getBalances(filters?: { itemId?: string; warehouseId?: string }): InventoryBalance[] {
    let balances = Array.from(db.inventoryBalances.values());
    if (filters?.itemId) {
      balances = balances.filter(b => b.itemId === filters.itemId);
    }
    if (filters?.warehouseId) {
      balances = balances.filter(b => b.warehouseId === filters.warehouseId);
    }
    return balances;
  }

  static getStockLedger(filters?: { itemId?: string; warehouseId?: string }): StockLedgerEntry[] {
    let ledger = [...db.stockLedger];
    if (filters?.itemId) {
      ledger = ledger.filter(l => l.itemId === filters.itemId);
    }
    if (filters?.warehouseId) {
      ledger = ledger.filter(l => l.warehouseId === filters.warehouseId);
    }
    return ledger.reverse(); // latest first
  }

  static getItems() {
    return Array.from(db.items.values());
  }

  static getWarehouses() {
    return Array.from(db.warehouses.values());
  }

  static getBins(warehouseId?: string) {
    const bins = Array.from(db.bins.values());
    return warehouseId ? bins.filter(b => b.warehouseId === warehouseId) : bins;
  }

  /**
   * Assessment 04: Auditable Stock Adjustments
   * Adjustments exceeding limits require Manager/Finance approval.
   */
  static adjustStock(data: {
    warehouseId: string;
    itemId: string;
    binId?: string;
    batchNumber: string;
    quantityAdjusted: number; // positive or negative
    reasonCode: string; // e.g. CYCLE_COUNT_DISCREPANCY, DAMAGE, WRITE_OFF
    notes?: string;
  }, user: User) {
    const absQty = Math.abs(data.quantityAdjusted);
    const item = db.items.get(data.itemId);
    if (!item) {
      throw new AppError(`Item ${data.itemId} not found`, 404, 'ITEM_NOT_FOUND');
    }

    const valueImpact = absQty * item.standardCost;

    // Authorization limit check for adjustments
    if (user.role !== 'ADMIN' && user.role !== 'FINANCE_OFFICER') {
      if (absQty > 50 || valueImpact > 1000) {
        throw new AppError(
          `Stock adjustment exceeds operational threshold (Max 50 units / $1,000 value). Requested: ${absQty} units ($${valueImpact.toFixed(2)}). Approval by Finance Officer required.`,
          403,
          'ADJUSTMENT_LIMIT_EXCEEDED'
        );
      }
    }

    const adjustmentId = uuidv4();
    const adjNumber = `ADJ-${Date.now().toString().slice(-6)}`;

    // Record double-entry stock movement
    const ledgerEntry = db.recordStockMovement({
      transactionType: 'STOCK_ADJUSTMENT',
      itemId: data.itemId,
      warehouseId: data.warehouseId,
      binId: data.binId,
      batchNumber: data.batchNumber,
      quantityDelta: data.quantityAdjusted,
      unitCost: item.standardCost,
      referenceId: adjustmentId,
      referenceType: 'STOCK_ADJUSTMENT',
      reason: `${data.reasonCode}: ${data.notes || 'Manual cycle count discrepancy reconciliation'}`,
      userId: user.id
    });

    const adjustmentRecord = {
      id: adjustmentId,
      adjustmentNumber: adjNumber,
      warehouseId: data.warehouseId,
      itemId: data.itemId,
      binId: data.binId,
      batchNumber: data.batchNumber,
      quantityAdjusted: data.quantityAdjusted,
      reasonCode: data.reasonCode,
      notes: data.notes,
      requestedBy: user.id,
      approvedBy: user.id,
      status: 'APPROVED',
      createdAt: new Date().toISOString()
    };

    db.stockAdjustments.push(adjustmentRecord);
    db.logAudit(user.id, 'ADJUST', 'STOCK_ADJUSTMENT', adjustmentId, null, adjustmentRecord);

    return { adjustment: adjustmentRecord, ledgerEntry };
  }
}
