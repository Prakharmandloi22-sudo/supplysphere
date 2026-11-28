import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { AppError } from '../middleware/errorHandler';
import { Supplier } from '../types';

export class SupplierService {
  static getAll(role?: string, supplierId?: string): Supplier[] {
    // If supplier user, only return their own supplier organization
    if (role === 'SUPPLIER' && supplierId) {
      const sup = db.suppliers.get(supplierId);
      return sup ? [sup] : [];
    }
    return Array.from(db.suppliers.values());
  }

  static getById(id: string): Supplier {
    const sup = db.suppliers.get(id);
    if (!sup) {
      throw new AppError(`Supplier ${id} not found`, 404, 'SUPPLIER_NOT_FOUND');
    }
    return sup;
  }

  static create(data: Omit<Supplier, 'id'>, userId: string): Supplier {
    const existing = Array.from(db.suppliers.values()).find(s => s.code === data.code);
    if (existing) {
      throw new AppError(`Supplier code ${data.code} already exists`, 409, 'DUPLICATE_CODE');
    }

    const supplier: Supplier = {
      id: uuidv4(),
      ...data
    };
    db.suppliers.set(supplier.id, supplier);
    db.logAudit(userId, 'CREATE', 'SUPPLIER', supplier.id, null, supplier);
    return supplier;
  }

  static update(id: string, updates: Partial<Supplier>, userId: string): Supplier {
    const supplier = this.getById(id);
    const updated = { ...supplier, ...updates };
    db.suppliers.set(id, updated);
    db.logAudit(userId, 'UPDATE', 'SUPPLIER', id, supplier, updated);
    return updated;
  }
}
