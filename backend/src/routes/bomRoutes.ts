import { Router } from 'express';
import { z } from 'zod';
import { BOMService } from '../services/bomService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

const createBOMSchema = z.object({
  itemId: z.string(),
  bomCode: z.string().min(2),
  version: z.string().optional().default('1.0'),
  description: z.string().optional().default(''),
  batchSize: z.number().positive().optional().default(1.0),
  yieldPercentage: z.number().min(1).max(100).optional().default(100.0),
  components: z.array(
    z.object({
      componentItemId: z.string(),
      quantityPerUnit: z.number().positive(),
      scrapFactor: z.number().min(0).max(1).optional().default(0),
      uomId: z.string(),
      notes: z.string().optional()
    })
  ).min(1)
});

router.get('/', authenticate, (req, res, next) => {
  try {
    const boms = BOMService.getAll();
    res.json({ success: true, data: boms });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const bom = BOMService.getById(req.params.id);
    res.json({ success: true, data: bom });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN', 'PRODUCTION_PLANNER'), (req, res, next) => {
  try {
    const validated = createBOMSchema.parse(req.body);
    const bom = BOMService.create(validated, req.user!);
    res.status(201).json({ success: true, data: bom });
  } catch (err) {
    next(err);
  }
});

export default router;
