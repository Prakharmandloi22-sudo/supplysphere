import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { AppError } from '../middleware/errorHandler';
import { BillOfMaterials, BOMComponent, User } from '../types';

export class BOMService {
  static getAll(): BillOfMaterials[] {
    return Array.from(db.boms.values());
  }

  static getById(id: string): BillOfMaterials {
    const bom = db.boms.get(id);
    if (!bom) {
      throw new AppError(`BOM ${id} not found`, 404, 'BOM_NOT_FOUND');
    }
    return bom;
  }

  static getByItemId(itemId: string): BillOfMaterials | undefined {
    return Array.from(db.boms.values()).find(b => b.itemId === itemId && b.isActive);
  }

  static create(data: {
    itemId: string;
    bomCode: string;
    version: string;
    description: string;
    batchSize: number;
    yieldPercentage: number;
    components: Array<{
      componentItemId: string;
      quantityPerUnit: number;
      scrapFactor?: number;
      uomId: string;
      notes?: string;
    }>;
  }, user: User): BillOfMaterials {
    const item = db.items.get(data.itemId);
    if (!item) {
      throw new AppError(`Item ${data.itemId} not found`, 404, 'ITEM_NOT_FOUND');
    }
    if (item.category !== 'FINISHED_GOOD' && item.category !== 'WIP') {
      throw new AppError('BOM can only be defined for Finished Goods or WIP subassemblies', 400, 'INVALID_ITEM_CATEGORY');
    }

    if (!data.components || data.components.length === 0) {
      throw new AppError('BOM must contain at least one component', 400, 'EMPTY_COMPONENTS');
    }

    // Circular dependency check: Finished good cannot be its own component
    for (const comp of data.components) {
      if (comp.componentItemId === data.itemId) {
        throw new AppError('Circular dependency detected: item cannot be a component of itself', 400, 'CIRCULAR_DEPENDENCY');
      }
      const compItem = db.items.get(comp.componentItemId);
      if (!compItem) {
        throw new AppError(`Component item ${comp.componentItemId} not found`, 404, 'COMPONENT_NOT_FOUND');
      }
    }

    const bomId = uuidv4();
    const components: BOMComponent[] = data.components.map(c => ({
      id: uuidv4(),
      bomId,
      componentItemId: c.componentItemId,
      quantityPerUnit: c.quantityPerUnit,
      scrapFactor: c.scrapFactor || 0.0,
      uomId: c.uomId,
      notes: c.notes
    }));

    const bom: BillOfMaterials = {
      id: bomId,
      itemId: data.itemId,
      bomCode: data.bomCode,
      version: data.version || '1.0',
      description: data.description,
      batchSize: data.batchSize || 1.0,
      yieldPercentage: data.yieldPercentage || 100.0,
      isActive: true,
      components
    };

    db.boms.set(bom.id, bom);
    db.logAudit(user.id, 'CREATE', 'BOM', bom.id, null, bom);
    return bom;
  }
}
