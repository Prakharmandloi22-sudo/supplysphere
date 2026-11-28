import { Router } from 'express';
import { IncidentService } from '../services/incidentService';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Assessment 15 Incident 1: Stock Mismatch & Ledger Reconciliation
router.get('/audit-stock-ledger', authenticate, (req, res, next) => {
  try {
    const report = IncidentService.auditStockLedgerReconciliation();
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
});

// Assessment 15 Incident 2 & Capstone Challenge: Race condition simulation on limited raw materials
router.post('/simulate-race-condition', authenticate, authorize('ADMIN', 'PRODUCTION_PLANNER'), async (req, res, next) => {
  try {
    const simulationResult = await IncidentService.simulateRaceConditionOverAllocation(req.user!);
    res.json({ success: true, data: simulationResult });
  } catch (err) {
    next(err);
  }
});

// Assessment 15 Incident 3: Duplicate goods receipt replay test
router.post('/simulate-duplicate-receipt', authenticate, (req, res, next) => {
  try {
    const { poId, idempotencyKey } = req.body;
    const result = IncidentService.simulateDuplicateReceiptReplay(poId, idempotencyKey, req.user!);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
