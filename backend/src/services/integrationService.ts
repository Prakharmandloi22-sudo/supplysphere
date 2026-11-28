import crypto from 'crypto';
import { db } from '../database/store';
import { config } from '../config';
import { AppError } from '../middleware/errorHandler';

export class IntegrationService {
  /**
   * Assessment 08: Mock Supplier API
   * Simulates an external supplier ERP receiving and confirming orders.
   */
  static mockSupplierReceivePO(poId: string) {
    const po = db.purchaseOrders.get(poId);
    if (!po) {
      throw new AppError(`PO ${poId} not found`, 404, 'PO_NOT_FOUND');
    }

    return {
      supplierConfirmationCode: `SUP-CONF-${Date.now().toString().slice(-6)}`,
      poNumber: po.poNumber,
      status: 'ACKNOWLEDGED',
      estimatedShipmentDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      warehouseDestination: po.warehouseId,
      lineItemsCount: po.lines.length
    };
  }

  /**
   * Assessment 08: Shipping Provider Sandbox
   * Generates shipping labels, calculates freight quotes, and verifies webhooks.
   */
  static calculateShippingRate(data: {
    originZip: string;
    destinationZip: string;
    weightKg: number;
  }) {
    const baseRate = 25.00;
    const distanceFactor = 15.50;
    const weightRate = data.weightKg * 1.85;
    const totalFreight = Math.round((baseRate + distanceFactor + weightRate) * 100) / 100;

    return {
      carrier: 'GlobalFreight Express Sandbox',
      serviceLevel: 'STANDARD_GROUND',
      estimatedDeliveryDays: 3,
      totalFreightUsd: totalFreight,
      currency: 'USD'
    };
  }

  static verifyShippingWebhook(payload: any, signatureHeader?: string): boolean {
    if (!signatureHeader) return false;
    const computedHmac = crypto
      .createHmac('sha256', config.shippingWebhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex');
    return computedHmac === signatureHeader;
  }

  /**
   * Assessment 08: Barcode / QR Scanning Interface
   * Decodes and validates barcode data: format 'SKU|BATCH|BIN'
   */
  static scanBarcode(rawCode: string) {
    const parts = rawCode.trim().split('|');
    if (parts.length < 2) {
      throw new AppError('Invalid barcode format. Expected: SKU|BATCH or SKU|BATCH|BIN', 400, 'INVALID_BARCODE');
    }

    const sku = parts[0];
    const batchNumber = parts[1];
    const binCode = parts[2];

    const item = Array.from(db.items.values()).find(i => i.sku === sku);
    if (!item) {
      throw new AppError(`Scanned SKU '${sku}' does not exist in inventory catalog`, 404, 'SKU_NOT_FOUND');
    }

    const matchingBalances = Array.from(db.inventoryBalances.values()).filter(
      b => b.itemId === item.id && b.batchNumber === batchNumber
    );

    return {
      isValid: true,
      sku: item.sku,
      itemName: item.name,
      category: item.category,
      batchNumber,
      binCode: binCode || 'DEFAULT',
      balancesFound: matchingBalances.map(b => ({
        warehouseId: b.warehouseId,
        onHand: b.onHandQuantity,
        available: b.availableQuantity,
        quarantine: b.quarantineQuantity
      }))
    };
  }

  /**
   * Assessment 08: CSV / EDI-like Import
   * Parses and validates raw lines for bulk PO / item imports.
   */
  static parseEdiPurchaseLines(rawCsv: string) {
    const lines = rawCsv.trim().split('\n');
    const parsed = [];
    const errors = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#') || line.toLowerCase().startsWith('sku')) continue;

      const [sku, qtyStr, priceStr] = line.split(',').map(s => s.trim());
      const item = Array.from(db.items.values()).find(it => it.sku === sku);

      if (!item) {
        errors.push({ lineIndex: i + 1, error: `SKU '${sku}' not found` });
        continue;
      }

      const qty = parseFloat(qtyStr);
      const price = parseFloat(priceStr);

      if (isNaN(qty) || qty <= 0) {
        errors.push({ lineIndex: i + 1, error: `Invalid quantity '${qtyStr}'` });
        continue;
      }

      parsed.push({
        itemId: item.id,
        sku: item.sku,
        name: item.name,
        quantityOrdered: qty,
        unitPrice: isNaN(price) ? item.standardCost : price
      });
    }

    return {
      success: errors.length === 0,
      recordsParsed: parsed.length,
      items: parsed,
      errors
    };
  }
}
