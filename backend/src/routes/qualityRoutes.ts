import { Router } from 'express';
import { z } from 'zod';
import { QualityService } from '../services/qualityService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/inspections', authenticate, (req, res, next) => {
  try {
    const inspections = QualityService.getAll();
    res.json({ success: true, data: inspections });
  } catch (err) {
    next(err);
  }
});

router.get('/inspections/:id', authenticate, (req, res, next) => {
  try {
    const inspection = QualityService.getById(req.params.id);
    res.json({ success: true, data: inspection });
  } catch (err) {
    next(err);
  }
});

const decideSchema = z.object({
  decision: z.enum(['PASSED', 'FAILED', 'CONDITIONAL']),
  remarks: z.string().optional(),
  parameterResults: z.array(
    z.object({
      parameterId: z.string(),
      measuredValue: z.number(),
      passFail: z.boolean(),
      notes: z.string().optional()
    })
  ).optional()
});

router.post('/inspections/:id/decide', authenticate, authorize('ADMIN', 'QUALITY_INSPECTOR'), (req, res, next) => {
  try {
    const validated = decideSchema.parse(req.body);
    const result = QualityService.recordDecision({
      inspectionId: req.params.id,
      ...validated
    }, req.user!);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
