import request from 'supertest';
import app from '../app';
import { db } from '../database/store';

describe('Assessment 04: Industrial Authorization & RBAC', () => {
  beforeEach(() => {
    db.resetToSeed();
  });

  it('authenticates user and returns JWT with role and approval limit', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'procurement@supplysphere.internal', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('PROCUREMENT_OFFICER');
    expect(res.body.data.user.approvalLimit).toBe(25000);
  });

  it('rejects invalid credentials with 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'procurement@supplysphere.internal', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('prevents procurement officer from approving PO exceeding approval limit', async () => {
    // 1. Login as procurement officer (limit $25,000)
    const procLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'procurement@supplysphere.internal', password: 'password123' });
    const procToken = procLogin.body.data.token;

    // 2. Create a large PO ($37,000 > $25,000)
    const createRes = await request(app)
      .post('/api/v1/purchase-orders')
      .set('Authorization', `Bearer ${procToken}`)
      .send({
        supplierId: 'sup-apex',
        warehouseId: 'wh-main-01',
        expectedDeliveryDate: '2026-12-15',
        lines: [
          { itemId: 'item-alum', quantityOrdered: 2000, unitPrice: 18.50 } // $37,000
        ]
      });
    expect(createRes.status).toBe(201);
    const poId = createRes.body.data.id;

    // 3. Submit PO
    await request(app)
      .post(`/api/v1/purchase-orders/${poId}/submit`)
      .set('Authorization', `Bearer ${procToken}`);

    // 4. Procurement officer attempts to approve -> Should be REJECTED with 403 APPROVAL_LIMIT_EXCEEDED
    const approveFail = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/approve`)
      .set('Authorization', `Bearer ${procToken}`);

    expect(approveFail.status).toBe(403);
    expect(approveFail.body.error.code).toBe('APPROVAL_LIMIT_EXCEEDED');

    // 5. Finance officer logs in and approves successfully
    const finLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'finance@supplysphere.internal', password: 'password123' });
    const finToken = finLogin.body.data.token;

    const finApprove = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/approve`)
      .set('Authorization', `Bearer ${finToken}`);

    expect(finApprove.status).toBe(200);
    expect(finApprove.body.data.status).toBe('APPROVED');
  });
});
