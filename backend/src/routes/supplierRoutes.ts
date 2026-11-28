import { Router } from 'express';
import { z } from 'zod';
import { SupplierService } from '../services/supplierService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

const createSupplierSchema = z.object({
  code: z.string().min(2),
  name: z.string().min(2),
  contactEmail: z.string().email(),
  phone: z.string().optional().default(''),
  address: z.string().optional().default(''),
  rating: z.number().min(1).max(5).optional().default(5.0),
  paymentTerms: z.string().optional().default('NET_30'),
  leadTimeDays: z.number().int().min(1).optional().default(7),
  status: z.enum(['ACTIVE', 'ON_HOLD', 'SUSPENDED']).optional().default('ACTIVE')
});

router.get('/', authenticate, (req, res, next) => {
  try {
    const suppliers = SupplierService.getAll(req.user?.role, req.user?.supplierId);
    res.json({ success: true, data: suppliers });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const supplier = SupplierService.getById(req.params.id);
    res.json({ success: true, data: supplier });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN', 'PROCUREMENT_OFFICER'), (req, res, next) => {
  try {
    const validated = createSupplierSchema.parse(req.body);
    const supplier = SupplierService.create(validated, req.user!.id);
    res.status(201).json({ success: true, data: supplier });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, authorize('ADMIN', 'PROCUREMENT_OFFICER'), (req, res, next) => {
  try {
    const updated = SupplierService.update(req.params.id, req.body, req.user!.id);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
