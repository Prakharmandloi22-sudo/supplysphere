import request from 'supertest';
import app from '../app';
import { db } from '../database/store';

describe('Assessment 08 & Assessment 15: Integrations & Incident Simulations', () => {
  let adminToken: string;

  beforeEach(async () => {
    db.resetToSeed();

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@supplysphere.internal', password: 'password123' });
    adminToken = adminLogin.body.data.token;
  });

  it('scans and parses industrial barcode/QR code format SKU|BATCH|BIN', async () => {
    const scanRes = await request(app)
      .post('/api/v1/integrations/barcode-scan')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ rawCode: 'RM-ALUM-6061|BAT-ALUM-2026-001|BIN-A1-01' });

    expect(scanRes.status).toBe(200);
    expect(scanRes.body.data.isValid).toBe(true);
    expect(scanRes.body.data.sku).toBe('RM-ALUM-6061');
    expect(scanRes.body.data.batchNumber).toBe('BAT-ALUM-2026-001');
    expect(scanRes.body.data.balancesFound.length).toBeGreaterThan(0);
  });

  it('calculates shipping quotes through the shipping provider sandbox', async () => {
    const quoteRes = await request(app)
      .post('/api/v1/integrations/shipping-quote')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ originZip: '48201', destinationZip: '07101', weightKg: 15.5 });

    expect(quoteRes.status).toBe(200);
    expect(quoteRes.body.data.totalFreightUsd).toBeGreaterThan(0);
    expect(quoteRes.body.data.carrier).toContain('GlobalFreight');
  });

  it('runs stock ledger audit and verifies mathematical balance invariant', async () => {
    const auditRes = await request(app)
      .get('/api/v1/incidents/audit-stock-ledger')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.status).toBe('HEALTHY');
    expect(auditRes.body.data.discrepanciesCount).toBe(0);
  });
});
