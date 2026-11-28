import { Router } from 'express';
import { z } from 'zod';
import { InventoryService } from '../services/inventoryService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/balances', authenticate, (req, res, next) => {
  try {
    const { itemId, warehouseId } = req.query as { itemId?: string; warehouseId?: string };
    const balances = InventoryService.getBalances({ itemId, warehouseId });
    res.json({ success: true, data: balances });
  } catch (err) {
    next(err);
  }
});

router.get('/ledger', authenticate, (req, res, next) => {
  try {
    const { itemId, warehouseId } = req.query as { itemId?: string; warehouseId?: string };
    const ledger = InventoryService.getStockLedger({ itemId, warehouseId });
    res.json({ success: true, data: ledger });
  } catch (err) {
    next(err);
  }
});

router.get('/items', authenticate, (req, res, next) => {
  try {
    const items = InventoryService.getItems();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.get('/warehouses', authenticate, (req, res, next) => {
  try {
    const warehouses = InventoryService.getWarehouses();
    res.json({ success: true, data: warehouses });
  } catch (err) {
    next(err);
  }
});

router.get('/bins', authenticate, (req, res, next) => {
  try {
    const { warehouseId } = req.query as { warehouseId?: string };
    const bins = InventoryService.getBins(warehouseId);
    res.json({ success: true, data: bins });
  } catch (err) {
    next(err);
  }
});

const adjustSchema = z.object({
  warehouseId: z.string(),
  itemId: z.string(),
  binId: z.string().optional(),
  batchNumber: z.string(),
  quantityAdjusted: z.number(),
  reasonCode: z.string().min(2),
  notes: z.string().optional()
});

router.post('/adjust', authenticate, authorize('ADMIN', 'WAREHOUSE_OPERATOR', 'FINANCE_OFFICER'), (req, res, next) => {
  try {
    const validated = adjustSchema.parse(req.body);
    const result = InventoryService.adjustStock(validated, req.user!);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
