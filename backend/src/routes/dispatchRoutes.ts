import { Router } from 'express';
import { z } from 'zod';
import { DispatchService } from '../services/dispatchService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

const createDispatchSchema = z.object({
  customerName: z.string().min(2),
  destinationAddress: z.string().min(5),
  warehouseId: z.string(),
  carrier: z.string().optional(),
  items: z.array(
    z.object({
      itemId: z.string(),
      batchNumber: z.string(),
      quantity: z.number().positive(),
      unitPrice: z.number().optional()
    })
  ).min(1)
});

router.get('/', authenticate, (req, res, next) => {
  try {
    const dispatches = DispatchService.getAll();
    res.json({ success: true, data: dispatches });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const dispatch = DispatchService.getById(req.params.id);
    res.json({ success: true, data: dispatch });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN', 'WAREHOUSE_OPERATOR', 'PRODUCTION_PLANNER'), (req, res, next) => {
  try {
    const validated = createDispatchSchema.parse(req.body);
    const dispatch = DispatchService.create(validated, req.user!);
    res.status(201).json({ success: true, data: dispatch });
  } catch (err) {
    next(err);
  }
});

export default router;
