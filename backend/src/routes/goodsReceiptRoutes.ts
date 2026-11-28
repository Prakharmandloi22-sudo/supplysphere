import { Router } from 'express';
import { z } from 'zod';
import { GoodsReceiptService } from '../services/goodsReceiptService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

const createReceiptSchema = z.object({
  poId: z.string(),
  carrier: z.string().optional(),
  trackingNumber: z.string().optional(),
  idempotencyKey: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(
    z.object({
      purchaseLineId: z.string(),
      quantityReceived: z.number().positive(),
      binId: z.string().optional(),
      customBatchNumber: z.string().optional(),
      expiryDate: z.string().optional()
    })
  ).min(1)
});

router.get('/', authenticate, (req, res, next) => {
  try {
    const receipts = GoodsReceiptService.getAll();
    res.json({ success: true, data: receipts });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const receipt = GoodsReceiptService.getById(req.params.id);
    res.json({ success: true, data: receipt });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN', 'WAREHOUSE_OPERATOR', 'PROCUREMENT_OFFICER'), (req, res, next) => {
  try {
    // If idempotency key provided in headers or body
    const idempotencyKey = (req.headers['idempotency-key'] as string) || req.body.idempotencyKey;
    const validated = createReceiptSchema.parse({ ...req.body, idempotencyKey });
    const receipt = GoodsReceiptService.create(validated, req.user!);
    res.status(201).json({ success: true, data: receipt });
  } catch (err) {
    next(err);
  }
});

export default router;
