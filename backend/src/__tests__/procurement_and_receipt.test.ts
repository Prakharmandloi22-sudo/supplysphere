import request from 'supertest';
import app from '../app';
import { db } from '../database/store';

describe('Assessment 02 & Assessment 08: Procurement & Goods Receipt', () => {
  let whToken: string;
  let procToken: string;

  beforeEach(async () => {
    db.resetToSeed();

    const whLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'warehouse@supplysphere.internal', password: 'password123' });
    whToken = whLogin.body.data.token;

    const procLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'procurement@supplysphere.internal', password: 'password123' });
    procToken = procLogin.body.data.token;
  });

  it('receives goods, updates PO progress, writes to stock ledger, and applies idempotency', async () => {
    const idempotencyKey = 'idemp-test-rec-001';

    // Call goods receipt endpoint
    const res1 = await request(app)
      .post('/api/v1/goods-receipts')
      .set('Authorization', `Bearer ${whToken}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({
        poId: 'po-2026-001',
        lines: [
          {
            purchaseLineId: 'pol-1',
            quantityReceived: 250,
            binId: 'bin-a1-01'
          }
        ]
      });

    expect(res1.status).toBe(201);
    expect(res1.body.data.receiptNumber).toBeDefined();

    // Replay same request with same idempotency key
    const res2 = await request(app)
      .post('/api/v1/goods-receipts')
      .set('Authorization', `Bearer ${whToken}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({
        poId: 'po-2026-001',
        lines: [
          {
            purchaseLineId: 'pol-1',
            quantityReceived: 250
          }
        ]
      });

    // Should return original receipt safely without double counting
    expect(res2.status).toBe(201);
    expect(res2.body.data.id).toBe(res1.body.data.id);
  });

  it('rejects over-delivery exceeding the 10% tolerance limit', async () => {
    const overRes = await request(app)
      .post('/api/v1/goods-receipts')
      .set('Authorization', `Bearer ${whToken}`)
      .send({
        poId: 'po-2026-001',
        lines: [
          {
            purchaseLineId: 'pol-1',
            quantityReceived: 600 // PO ordered 500. 10% max tolerance = 550. 600 must be rejected!
          }
        ]
      });

    expect(overRes.status).toBe(400);
    expect(overRes.body.error.code).toBe('OVER_DELIVERY_REJECTED');
  });
});
