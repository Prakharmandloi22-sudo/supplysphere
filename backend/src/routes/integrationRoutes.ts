import { Router } from 'express';
import { z } from 'zod';
import { IntegrationService } from '../services/integrationService';
import { authenticate } from '../middleware/auth';

const router = Router();

// 1. Mock Supplier API (Assessment 08)
router.post('/supplier-mock/receive-po', authenticate, (req, res, next) => {
  try {
    const poId = req.body.poId;
    const response = IntegrationService.mockSupplierReceivePO(poId);
    res.json({ success: true, data: response });
  } catch (err) {
    next(err);
  }
});

// 2. Shipping Provider Sandbox (Assessment 08)
const shippingRateSchema = z.object({
  originZip: z.string().min(3),
  destinationZip: z.string().min(3),
  weightKg: z.number().positive()
});

router.post('/shipping-quote', authenticate, (req, res, next) => {
  try {
    const validated = shippingRateSchema.parse(req.body);
    const quote = IntegrationService.calculateShippingRate(validated);
    res.json({ success: true, data: quote });
  } catch (err) {
    next(err);
  }
});

// 3. Barcode / QR Scanning Interface (Assessment 08)
router.post('/barcode-scan', authenticate, (req, res, next) => {
  try {
    const rawCode = req.body.rawCode;
    const result = IntegrationService.scanBarcode(rawCode);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// 4. CSV / EDI-like Purchase Lines parser (Assessment 08)
router.post('/edi-parse', authenticate, (req, res, next) => {
  try {
    const rawCsv = req.body.rawCsv || '';
    const result = IntegrationService.parseEdiPurchaseLines(rawCsv);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
