import { Router } from 'express';
import { z } from 'zod';
import { PurchaseOrderService } from '../services/purchaseOrderService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

const createPOSchema = z.object({
  supplierId: z.string(),
  warehouseId: z.string(),
  expectedDeliveryDate: z.string(),
  notes: z.string().optional(),
  lines: z.array(
    z.object({
      itemId: z.string(),
      quantityOrdered: z.number().positive(),
      unitPrice: z.number().nonnegative()
    })
  ).min(1)
});

router.get('/', authenticate, (req, res, next) => {
  try {
    const pos = PurchaseOrderService.getAll(req.user);
    res.json({ success: true, data: pos });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const po = PurchaseOrderService.getById(req.params.id, req.user);
    res.json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN', 'PROCUREMENT_OFFICER'), (req, res, next) => {
  try {
    const validated = createPOSchema.parse(req.body);
    const po = PurchaseOrderService.create(validated, req.user!);
    res.status(201).json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/submit', authenticate, authorize('ADMIN', 'PROCUREMENT_OFFICER'), (req, res, next) => {
  try {
    const po = PurchaseOrderService.submit(req.params.id, req.user!);
    res.json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/approve', authenticate, authorize('ADMIN', 'PROCUREMENT_OFFICER', 'FINANCE_OFFICER'), (req, res, next) => {
  try {
    const po = PurchaseOrderService.approve(req.params.id, req.user!);
    res.json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', authenticate, authorize('ADMIN', 'PROCUREMENT_OFFICER'), (req, res, next) => {
  try {
    const reason = req.body.reason || 'Cancelled by procurement user';
    const po = PurchaseOrderService.cancel(req.params.id, req.user!, reason);
    res.json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
});

export default router;
