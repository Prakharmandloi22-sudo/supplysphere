-- SupplySphere Database Indexes & Performance Optimization
-- Assessment 03: Supply chain database

-- 1. Indexing Foreign Keys and lookup paths
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_plant ON users(plant_id);

CREATE INDEX IF NOT EXISTS idx_bins_warehouse ON bins(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_items_sku ON items(sku);
CREATE INDEX IF NOT EXISTS idx_items_category ON items(category);

-- 2. Purchase Orders & Purchase Lines
CREATE INDEX IF NOT EXISTS idx_po_supplier ON purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_po_warehouse ON purchase_orders(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_po_status ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_po_created_at ON purchase_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_lines_po ON purchase_lines(po_id);
CREATE INDEX IF NOT EXISTS idx_purchase_lines_item ON purchase_lines(item_id);

-- 3. Goods Receipts
CREATE INDEX IF NOT EXISTS idx_goods_receipts_po ON goods_receipts(po_id);
CREATE INDEX IF NOT EXISTS idx_goods_receipts_supplier ON goods_receipts(supplier_id);
CREATE INDEX IF NOT EXISTS idx_goods_receipts_idempotency ON goods_receipts(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_goods_receipt_lines_receipt ON goods_receipt_lines(receipt_id);
CREATE INDEX IF NOT EXISTS idx_goods_receipt_lines_batch ON goods_receipt_lines(batch_number);

-- 4. Stock Ledger (High-throughput query paths: composite index for balance checks & chronological ledger history)
CREATE INDEX IF NOT EXISTS idx_stock_ledger_item_wh ON stock_ledger(item_id, warehouse_id);
CREATE INDEX IF NOT EXISTS idx_stock_ledger_created ON stock_ledger(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_ledger_batch ON stock_ledger(batch_number);
CREATE INDEX IF NOT EXISTS idx_stock_ledger_ref ON stock_ledger(reference_type, reference_id);

-- 5. Inventory Balances (Fast O(1) stock lookup by item and warehouse)
CREATE INDEX IF NOT EXISTS idx_inv_balances_lookup ON inventory_balances(item_id, warehouse_id);
CREATE INDEX IF NOT EXISTS idx_inv_balances_avail ON inventory_balances(available_quantity);

-- 6. BOM & Production
CREATE INDEX IF NOT EXISTS idx_bom_item_active ON bills_of_materials(item_id, is_active);
CREATE INDEX IF NOT EXISTS idx_bom_items_bom ON bom_items(bom_id);
CREATE INDEX IF NOT EXISTS idx_bom_items_comp ON bom_items(component_item_id);

CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_item ON work_orders(item_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_dates ON work_orders(planned_start_date, planned_end_date);
CREATE INDEX IF NOT EXISTS idx_material_reservations_wo ON material_reservations(work_order_id);
CREATE INDEX IF NOT EXISTS idx_material_reservations_item ON material_reservations(item_id);
CREATE INDEX IF NOT EXISTS idx_batches_item_status ON production_batches(item_id, status);

-- 7. Quality & Dispatch
CREATE INDEX IF NOT EXISTS idx_quality_status ON quality_inspections(status);
CREATE INDEX IF NOT EXISTS idx_quality_batch ON quality_inspections(batch_number);
CREATE INDEX IF NOT EXISTS idx_dispatch_status ON dispatches(status);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
