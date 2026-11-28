import { Router } from 'express';
import { z } from 'zod';
import { ProductionService } from '../services/productionService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

const createWOSchema = z.object({
  bomId: z.string(),
  warehouseId: z.string(),
  targetQuantity: z.number().positive(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional().default('MEDIUM'),
  plannedStartDate: z.string(),
  plannedEndDate: z.string(),
  notes: z.string().optional()
});

router.get('/', authenticate, (req, res, next) => {
  try {
    const wos = ProductionService.getAll();
    res.json({ success: true, data: wos });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const wo = ProductionService.getById(req.params.id);
    res.json({ success: true, data: wo });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN', 'PRODUCTION_PLANNER'), (req, res, next) => {
  try {
    const validated = createWOSchema.parse(req.body);
    const wo = ProductionService.create(validated, req.user!);
    res.status(201).json({ success: true, data: wo });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/release', authenticate, authorize('ADMIN', 'PRODUCTION_PLANNER'), async (req, res, next) => {
  try {
    const wo = await ProductionService.releaseAndReserve(req.params.id, req.user!);
    res.json({ success: true, data: wo });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/issue', authenticate, authorize('ADMIN', 'PRODUCTION_PLANNER', 'WAREHOUSE_OPERATOR'), (req, res, next) => {
  try {
    const wo = ProductionService.issueMaterials(req.params.id, req.user!);
    res.json({ success: true, data: wo });
  } catch (err) {
    next(err);
  }
});

const completeWOSchema = z.object({
  producedQuantity: z.number().positive(),
  scrappedQuantity: z.number().nonnegative().optional().default(0),
  binId: z.string().optional()
});

router.post('/:id/complete', authenticate, authorize('ADMIN', 'PRODUCTION_PLANNER'), (req, res, next) => {
  try {
    const validated = completeWOSchema.parse(req.body);
    const result = ProductionService.completeWorkOrder({
      workOrderId: req.params.id,
      ...validated
    }, req.user!);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
