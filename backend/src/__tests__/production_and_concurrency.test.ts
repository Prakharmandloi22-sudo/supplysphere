import request from 'supertest';
import app from '../app';
import { db } from '../database/store';

describe('Assessment 07 & 12 & Domain Capstone: Production Workflow & Concurrency Control', () => {
  let plannerToken: string;
  let qcToken: string;
  let whToken: string;

  beforeEach(async () => {
    db.resetToSeed();

    const planLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'planner@supplysphere.internal', password: 'password123' });
    plannerToken = planLogin.body.data.token;

    const qcLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'quality@supplysphere.internal', password: 'password123' });
    qcToken = qcLogin.body.data.token;

    const whLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'warehouse@supplysphere.internal', password: 'password123' });
    whToken = whLogin.body.data.token;
  });

  it('progresses work order through release, issue, completion, and quality hold', async () => {
    // 1. Create Work Order
    const woCreate = await request(app)
      .post('/api/v1/work-orders')
      .set('Authorization', `Bearer ${plannerToken}`)
      .send({
        bomId: 'bom-sens-x1-v1',
        warehouseId: 'wh-main-01',
        targetQuantity: 10,
        plannedStartDate: '2026-12-01',
        plannedEndDate: '2026-12-05'
      });
    expect(woCreate.status).toBe(201);
    const woId = woCreate.body.data.id;

    // 2. Release & Reserve
    const woRelease = await request(app)
      .post(`/api/v1/work-orders/${woId}/release`)
      .set('Authorization', `Bearer ${plannerToken}`);
    expect(woRelease.status).toBe(200);
    expect(woRelease.body.data.status).toBe('RESERVED');
    expect(woRelease.body.data.reservations.length).toBeGreaterThan(0);

    // 3. Issue Materials
    const woIssue = await request(app)
      .post(`/api/v1/work-orders/${woId}/issue`)
      .set('Authorization', `Bearer ${plannerToken}`);
    expect(woIssue.status).toBe(200);
    expect(woIssue.body.data.status).toBe('IN_PROGRESS');

    // 4. Complete Production -> Triggers Finished Goods Quality Hold
    const woComplete = await request(app)
      .post(`/api/v1/work-orders/${woId}/complete`)
      .set('Authorization', `Bearer ${plannerToken}`)
      .send({ producedQuantity: 10, scrappedQuantity: 0 });

    expect(woComplete.status).toBe(200);
    expect(woComplete.body.data.workOrder.status).toBe('QUALITY_HOLD');
    expect(woComplete.body.data.batch.status).toBe('QUARANTINE');

    const qcId = woComplete.body.data.qualityInspection.id;

    // 5. Attempt dispatch before QA release -> MUST BE BLOCKED
    const dispatchFail = await request(app)
      .post('/api/v1/dispatches')
      .set('Authorization', `Bearer ${whToken}`)
      .send({
        customerName: 'MegaCorp Industries',
        destinationAddress: '55 Industrial Blvd, Chicago IL',
        warehouseId: 'wh-main-01',
        items: [
          {
            itemId: 'item-fg',
            batchNumber: woComplete.body.data.batch.batchNumber,
            quantity: 5
          }
        ]
      });
    expect(dispatchFail.status).toBe(409);
    expect(dispatchFail.body.error.code).toBe('QUALITY_HOLD_DISPATCH_BLOCKED');

    // 6. Quality Inspector records QA PASSED decision
    const qcDecide = await request(app)
      .post(`/api/v1/quality/inspections/${qcId}/decide`)
      .set('Authorization', `Bearer ${qcToken}`)
      .send({ decision: 'PASSED', remarks: 'Batch 100% compliant with calibration spec.' });

    expect(qcDecide.status).toBe(200);
    expect(qcDecide.body.data.status).toBe('PASSED');

    // 7. Dispatch now succeeds
    const dispatchSuccess = await request(app)
      .post('/api/v1/dispatches')
      .set('Authorization', `Bearer ${whToken}`)
      .send({
        customerName: 'MegaCorp Industries',
        destinationAddress: '55 Industrial Blvd, Chicago IL',
        warehouseId: 'wh-main-01',
        items: [
          {
            itemId: 'item-fg',
            batchNumber: woComplete.body.data.batch.batchNumber,
            quantity: 5
          }
        ]
      });

    expect(dispatchSuccess.status).toBe(201);
    expect(dispatchSuccess.body.data.status).toBe('DISPATCHED');
  });

  it('CAPSTONE CHALLENGE: prevents over-allocation when concurrent work orders compete for limited stock', async () => {
    // Run the race condition simulation endpoint
    const simRes = await request(app)
      .post('/api/v1/incidents/simulate-race-condition')
      .set('Authorization', `Bearer ${plannerToken}`);

    expect(simRes.status).toBe(200);
    expect(simRes.body.data.preventedOverAllocation).toBe(true);
    expect(simRes.body.data.verdict).toContain('PASSED');
  });
});
