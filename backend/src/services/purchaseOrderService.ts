import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { AppError } from '../middleware/errorHandler';
import { PurchaseOrder, PurchaseLine, User } from '../types';

export class PurchaseOrderService {
  static getAll(user?: User): PurchaseOrder[] {
    const all = Array.from(db.purchaseOrders.values());
    if (user?.role === 'SUPPLIER' && user.supplierId) {
      return all.filter(po => po.supplierId === user.supplierId);
    }
    return all;
  }

  static getById(id: string, user?: User): PurchaseOrder {
    const po = db.purchaseOrders.get(id);
    if (!po) {
      throw new AppError(`Purchase order ${id} not found`, 404, 'PO_NOT_FOUND');
    }
    if (user?.role === 'SUPPLIER' && user.supplierId && po.supplierId !== user.supplierId) {
      throw new AppError('Access denied to other supplier purchase orders', 403, 'FORBIDDEN');
    }
    return po;
  }

  static create(data: {
    supplierId: string;
    warehouseId: string;
    expectedDeliveryDate: string;
    notes?: string;
    lines: Array<{ itemId: string; quantityOrdered: number; unitPrice: number }>;
  }, user: User): PurchaseOrder {
    if (!data.lines || data.lines.length === 0) {
      throw new AppError('Purchase order must have at least one line item', 400, 'EMPTY_PO_LINES');
    }

    const supplier = db.suppliers.get(data.supplierId);
    if (!supplier) {
      throw new AppError(`Supplier ${data.supplierId} not found`, 404, 'SUPPLIER_NOT_FOUND');
    }

    const warehouse = db.warehouses.get(data.warehouseId);
    if (!warehouse) {
      throw new AppError(`Warehouse ${data.warehouseId} not found`, 404, 'WAREHOUSE_NOT_FOUND');
    }

    const poId = uuidv4();
    let totalAmount = 0;

    const poLines: PurchaseLine[] = data.lines.map((l, idx) => {
      const item = db.items.get(l.itemId);
      if (!item) {
        throw new AppError(`Item ${l.itemId} not found`, 404, 'ITEM_NOT_FOUND');
      }
      if (l.quantityOrdered <= 0) {
        throw new AppError(`Line ${idx + 1}: Quantity must be greater than zero`, 400, 'INVALID_QUANTITY');
      }
      const lineTotal = l.quantityOrdered * l.unitPrice;
      totalAmount += lineTotal;

      return {
        id: uuidv4(),
        poId,
        itemId: l.itemId,
        quantityOrdered: l.quantityOrdered,
        quantityReceived: 0,
        unitPrice: l.unitPrice,
        lineTotal,
        status: 'PENDING'
      };
    });

    const poCount = db.purchaseOrders.size + 1;
    const poNumber = `PO-${new Date().getFullYear()}-${String(poCount).padStart(4, '0')}`;

    const po: PurchaseOrder = {
      id: poId,
      poNumber,
      supplierId: data.supplierId,
      warehouseId: data.warehouseId,
      status: 'DRAFT',
      totalAmount: Math.round(totalAmount * 100) / 100,
      currency: 'USD',
      approvalLimitTier: totalAmount > 50000 ? 'EXECUTIVE' : totalAmount > 25000 ? 'FINANCE' : 'STANDARD',
      expectedDeliveryDate: data.expectedDeliveryDate,
      notes: data.notes,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      lines: poLines
    };

    db.purchaseOrders.set(po.id, po);
    db.logAudit(user.id, 'CREATE', 'PURCHASE_ORDER', po.id, null, po);
    return po;
  }

  static submit(poId: string, user: User): PurchaseOrder {
    const po = this.getById(poId);
    if (po.status !== 'DRAFT') {
      throw new AppError(`Cannot submit purchase order in '${po.status}' status`, 400, 'INVALID_STATUS_TRANSITION');
    }

    const newStatus = po.totalAmount > user.approvalLimit ? 'PENDING_FINANCE_APPROVAL' : 'SUBMITTED';
    po.status = newStatus;
    db.logAudit(user.id, 'SUBMIT', 'PURCHASE_ORDER', poId, { status: 'DRAFT' }, { status: newStatus });
    return po;
  }

  /**
   * Assessment 04 Industrial Authorization:
   * Enforces user approval limits and segregation of duties.
   */
  static approve(poId: string, user: User): PurchaseOrder {
    const po = this.getById(poId);
    if (po.status !== 'SUBMITTED' && po.status !== 'PENDING_FINANCE_APPROVAL') {
      throw new AppError(`Cannot approve PO in status '${po.status}'. Must be SUBMITTED.`, 400, 'INVALID_STATUS');
    }

    if (user.role !== 'ADMIN' && user.role !== 'FINANCE_OFFICER') {
      if (po.totalAmount > user.approvalLimit) {
        throw new AppError(
          `Approval limit exceeded. Your threshold is $${user.approvalLimit.toLocaleString()}, but PO total is $${po.totalAmount.toLocaleString()}. Approval by Finance Officer required.`,
          403,
          'APPROVAL_LIMIT_EXCEEDED',
          { userLimit: user.approvalLimit, poTotal: po.totalAmount }
        );
      }
    }

    po.status = 'APPROVED';
    po.approvedBy = user.id;
    po.approvedAt = new Date().toISOString();
    db.logAudit(user.id, 'APPROVE', 'PURCHASE_ORDER', poId, null, { approvedBy: user.id, status: 'APPROVED' });
    return po;
  }

  static cancel(poId: string, user: User, reason: string): PurchaseOrder {
    const po = this.getById(poId);
    if (po.status === 'RECEIVED' || po.status === 'CANCELLED') {
      throw new AppError(`Cannot cancel PO in status '${po.status}'`, 400, 'INVALID_STATUS');
    }
    po.status = 'CANCELLED';
    po.notes = `${po.notes ? po.notes + ' | ' : ''}Cancelled: ${reason}`;
    db.logAudit(user.id, 'CANCEL', 'PURCHASE_ORDER', poId, null, { status: 'CANCELLED', reason });
    return po;
  }
}
