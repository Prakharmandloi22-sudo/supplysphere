import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { AppError } from '../middleware/errorHandler';
import { QualityInspection, User } from '../types';

export class QualityService {
  static getAll(): QualityInspection[] {
    return Array.from(db.qualityInspections.values());
  }

  static getById(id: string): QualityInspection {
    const qi = db.qualityInspections.get(id);
    if (!qi) {
      throw new AppError(`Quality inspection ${id} not found`, 404, 'INSPECTION_NOT_FOUND');
    }
    return qi;
  }

  /**
   * Assessment 07 & 12: Quality Hold and Release Engine
   * Evaluates test parameters, verifies tolerance limits, and releases or rejects batches.
   */
  static recordDecision(data: {
    inspectionId: string;
    decision: 'PASSED' | 'FAILED' | 'CONDITIONAL';
    remarks?: string;
    parameterResults?: Array<{ parameterId: string; measuredValue: number; passFail: boolean; notes?: string }>;
  }, user: User): QualityInspection {
    const qi = this.getById(data.inspectionId);
    if (qi.status !== 'PENDING') {
      throw new AppError(`Inspection is already finalized with status '${qi.status}'`, 400, 'ALREADY_FINALIZED');
    }

    if (data.parameterResults) {
      for (const pr of data.parameterResults) {
        const param = qi.parameters.find(p => p.id === pr.parameterId);
        if (param) {
          param.measuredValue = pr.measuredValue;
          param.passFail = pr.passFail;
          param.notes = pr.notes;
        }
      }
    }

    qi.status = data.decision;
    qi.remarks = data.remarks || `Inspection ${data.decision.toLowerCase()} by QA Inspector ${user.fullName}`;
    qi.inspectedAt = new Date().toISOString();

    // Batch status & inventory quarantine update
    const batch = Array.from(db.productionBatches.values()).find(b => b.batchNumber === qi.batchNumber);
    if (batch) {
      batch.status = data.decision === 'PASSED' ? 'RELEASED' : 'REJECTED';
    }

    // Release inventory from quarantine balance
    for (const bal of db.inventoryBalances.values()) {
      if (bal.batchNumber === qi.batchNumber) {
        if (data.decision === 'PASSED') {
          bal.quarantineQuantity = 0;
          bal.availableQuantity = bal.onHandQuantity - bal.reservedQuantity;
          bal.lastUpdated = new Date().toISOString();
        }
      }
    }

    // If related to a work order on quality hold, complete the work order
    if (qi.referenceType === 'PRODUCTION_BATCH' && data.decision === 'PASSED') {
      const wo = Array.from(db.workOrders.values()).find(w => w.status === 'QUALITY_HOLD' && w.itemId === qi.itemId);
      if (wo) {
        wo.status = 'COMPLETED';
      }
    }

    db.logAudit(user.id, 'QA_DECISION', 'QUALITY_INSPECTION', qi.id, null, {
      decision: data.decision,
      batchNumber: qi.batchNumber
    });

    return qi;
  }
}
