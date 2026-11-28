import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { AppError } from '../middleware/errorHandler';
import { GoodsReceipt, GoodsReceiptLine, QualityInspection, User } from '../types';

export class GoodsReceiptService {
  static getAll(): GoodsReceipt[] {
    return Array.from(db.goodsReceipts.values());
  }

  static getById(id: string): GoodsReceipt {
    const gr = db.goodsReceipts.get(id);
    if (!gr) {
      throw new AppError(`Goods receipt ${id} not found`, 404, 'RECEIPT_NOT_FOUND');
    }
    return gr;
  }

  /**
   * Assessment 08 & Assessment 12:
   * Idempotency, tolerance limits (max 10% over-delivery), double-entry ledger balance updates,
   * batch assignment, and automated quality hold triggering.
   */
  static create(data: {
    poId: string;
    carrier?: string;
    trackingNumber?: string;
    idempotencyKey?: string;
    notes?: string;
    lines: Array<{
      purchaseLineId: string;
      quantityReceived: number;
      binId?: string;
      customBatchNumber?: string;
      expiryDate?: string;
    }>;
  }, user: User): GoodsReceipt {
    // 1. Idempotency Check
    if (data.idempotencyKey) {
      const existing = Array.from(db.goodsReceipts.values()).find(
        g => g.idempotencyKey === data.idempotencyKey
      );
      if (existing) {
        return existing; // Return existing idempotent result safely without duplicate posting
      }
    }

    const po = db.purchaseOrders.get(data.poId);
    if (!po) {
      throw new AppError(`Purchase order ${data.poId} not found`, 404, 'PO_NOT_FOUND');
    }
    if (po.status !== 'APPROVED' && po.status !== 'PARTIALLY_RECEIVED') {
      throw new AppError(`Cannot receive goods for PO in '${po.status}' status. PO must be APPROVED.`, 400, 'INVALID_PO_STATUS');
    }

    const receiptId = uuidv4();
    const receiptLines: GoodsReceiptLine[] = [];

    for (const lineInput of data.lines) {
      const poLine = po.lines.find(l => l.id === lineInput.purchaseLineId);
      if (!poLine) {
        throw new AppError(`Purchase line ${lineInput.purchaseLineId} not found in PO ${po.poNumber}`, 404, 'LINE_NOT_FOUND');
      }

      if (lineInput.quantityReceived <= 0) {
        throw new AppError('Received quantity must be greater than zero', 400, 'INVALID_QUANTITY');
      }

      // Over-delivery tolerance enforcement (Max 10% excess allowed)
      const maxAllowed = (poLine.quantityOrdered * 1.10) - poLine.quantityReceived;
      if (lineInput.quantityReceived > maxAllowed) {
        throw new AppError(
          `Over-delivery tolerance exceeded for line item! Allowed max: ${maxAllowed.toFixed(2)}, Received: ${lineInput.quantityReceived}`,
          400,
          'OVER_DELIVERY_REJECTED'
        );
      }

      const item = db.items.get(poLine.itemId);
      const batchNumber = lineInput.customBatchNumber || `BAT-${item?.sku || 'GEN'}-${Date.now().toString().slice(-6)}`;
      const binId = lineInput.binId || 'bin-a1-01';

      const receiptLine: GoodsReceiptLine = {
        id: uuidv4(),
        receiptId,
        purchaseLineId: poLine.id,
        itemId: poLine.itemId,
        binId,
        quantityReceived: lineInput.quantityReceived,
        batchNumber,
        expiryDate: lineInput.expiryDate,
        unitCost: poLine.unitPrice
      };
      receiptLines.push(receiptLine);

      // Update PO Line progress
      poLine.quantityReceived += lineInput.quantityReceived;
      if (poLine.quantityReceived >= poLine.quantityOrdered) {
        poLine.status = 'RECEIVED';
      } else {
        poLine.status = 'PARTIALLY_RECEIVED';
      }

      // Record double-entry stock ledger credit & update inventory balance (quarantine hold for QC)
      db.recordStockMovement({
        transactionType: 'PURCHASE_RECEIPT',
        itemId: poLine.itemId,
        warehouseId: po.warehouseId,
        binId,
        batchNumber,
        quantityDelta: lineInput.quantityReceived,
        unitCost: poLine.unitPrice,
        referenceId: receiptId,
        referenceType: 'GOODS_RECEIPT',
        reason: `Receipt from PO ${po.poNumber}`,
        userId: user.id,
        isQuarantine: true // Holds new receipts in quarantine pending quality inspection
      });

      // Automated Quality Inspection creation for received lot
      const qcId = uuidv4();
      const inspectionNumber = `QC-REC-${Date.now().toString().slice(-6)}`;
      const inspection: QualityInspection = {
        id: qcId,
        inspectionNumber,
        inspectionType: 'RECEIPT_INSPECTION',
        referenceId: receiptId,
        referenceType: 'GOODS_RECEIPT',
        itemId: poLine.itemId,
        batchNumber,
        inspectorId: user.id,
        sampleSize: Math.max(1, Math.min(10, Math.ceil(lineInput.quantityReceived * 0.05))),
        status: 'PENDING',
        remarks: `Automated QC hold for receipt of ${item?.name}`,
        parameters: [
          { id: uuidv4(), inspectionId: qcId, parameterName: 'Physical Integrity & Packaging', targetValue: 'Intact', passFail: true },
          { id: uuidv4(), inspectionId: qcId, parameterName: 'Certificate of Analysis (CoA) Match', targetValue: 'Compliant', passFail: true }
        ]
      };
      db.qualityInspections.set(qcId, inspection);
    }

    // Update overall PO status
    const allLinesReceived = po.lines.every(l => l.status === 'RECEIVED');
    po.status = allLinesReceived ? 'RECEIVED' : 'PARTIALLY_RECEIVED';

    const grCount = db.goodsReceipts.size + 1;
    const receiptNumber = `GR-${new Date().getFullYear()}-${String(grCount).padStart(4, '0')}`;

    const goodsReceipt: GoodsReceipt = {
      id: receiptId,
      receiptNumber,
      poId: po.id,
      supplierId: po.supplierId,
      warehouseId: po.warehouseId,
      carrier: data.carrier,
      trackingNumber: data.trackingNumber,
      status: 'RECEIVED',
      receivedBy: user.id,
      receivedAt: new Date().toISOString(),
      idempotencyKey: data.idempotencyKey,
      notes: data.notes,
      lines: receiptLines
    };

    db.goodsReceipts.set(goodsReceipt.id, goodsReceipt);
    db.logAudit(user.id, 'RECEIVE', 'GOODS_RECEIPT', goodsReceipt.id, null, goodsReceipt);
    return goodsReceipt;
  }
}
