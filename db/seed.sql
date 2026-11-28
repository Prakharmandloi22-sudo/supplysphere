-- SupplySphere Demo & Seed Data
-- Comprehensive sample dataset across all user roles and supply chain entities

-- 1. Insert Standard Units of Measure
INSERT INTO units_of_measure (id, code, name, base_unit, conversion_factor, category) VALUES
('11111111-1111-1111-1111-111111111101', 'KG', 'Kilogram', 'KG', 1.0, 'WEIGHT'),
('11111111-1111-1111-1111-111111111102', 'G', 'Gram', 'KG', 0.001, 'WEIGHT'),
('11111111-1111-1111-1111-111111111103', 'L', 'Liter', 'L', 1.0, 'VOLUME'),
('11111111-1111-1111-1111-111111111104', 'ML', 'Milliliter', 'L', 0.001, 'VOLUME'),
('11111111-1111-1111-1111-111111111105', 'PCS', 'Pieces', 'PCS', 1.0, 'COUNT'),
('11111111-1111-1111-1111-111111111106', 'M', 'Meter', 'M', 1.0, 'LENGTH')
ON CONFLICT (id) DO NOTHING;

-- 2. Warehouses & Bins
INSERT INTO warehouses (id, code, name, location, address, capacity_sqft) VALUES
('22222222-2222-2222-2222-222222222201', 'WH-MAIN-01', 'Central Industrial Warehouse', 'Detroit, MI', '100 Industrial Parkway, Detroit, MI 48201', 50000.00),
('22222222-2222-2222-2222-222222222202', 'WH-EAST-02', 'East Coast Distribution Center', 'Newark, NJ', '45 Logistics Way, Newark, NJ 07101', 35000.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO bins (id, warehouse_id, bin_code, aisle, rack, shelf, bin_type, max_weight_kg) VALUES
('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'BIN-A1-01', 'A1', 'R1', 'S1', 'STANDARD', 1000.00),
('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', 'BIN-A1-02', 'A1', 'R1', 'S2', 'STANDARD', 1000.00),
('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222201', 'BIN-COLD-01', 'C1', 'R1', 'S1', 'REFRIGERATED', 500.00)
ON CONFLICT (id) DO NOTHING;

-- 3. Users across all 6 business roles + Admin
-- Passwords are hashed with bcrypt for "password123": $2b$10$wT0XzR7fO5hX8hKq1nF3QeYvQ.LkVzJ4qB9bF4I4aGkYg2gQ2Dq.G
INSERT INTO users (id, email, password_hash, full_name, role, plant_id, warehouse_id, department, approval_limit) VALUES
('44444444-4444-4444-4444-444444444401', 'admin@supplysphere.internal', '$2b$10$wT0XzR7fO5hX8hKq1nF3QeYvQ.LkVzJ4qB9bF4I4aGkYg2gQ2Dq.G', 'System Administrator', 'ADMIN', 'PLANT-01', '22222222-2222-2222-2222-222222222201', 'Operations', 1000000.00),
('44444444-4444-4444-4444-444444444402', 'procurement@supplysphere.internal', '$2b$10$wT0XzR7fO5hX8hKq1nF3QeYvQ.LkVzJ4qB9bF4I4aGkYg2gQ2Dq.G', 'Sarah Jenkins', 'PROCUREMENT_OFFICER', 'PLANT-01', '22222222-2222-2222-2222-222222222201', 'Procurement', 25000.00),
('44444444-4444-4444-4444-444444444403', 'warehouse@supplysphere.internal', '$2b$10$wT0XzR7fO5hX8hKq1nF3QeYvQ.LkVzJ4qB9bF4I4aGkYg2gQ2Dq.G', 'Carlos Rodriguez', 'WAREHOUSE_OPERATOR', 'PLANT-01', '22222222-2222-2222-2222-222222222201', 'Warehouse', 5000.00),
('44444444-4444-4444-4444-444444444404', 'planner@supplysphere.internal', '$2b$10$wT0XzR7fO5hX8hKq1nF3QeYvQ.LkVzJ4qB9bF4I4aGkYg2gQ2Dq.G', 'Dr. Elena Rostova', 'PRODUCTION_PLANNER', 'PLANT-01', '22222222-2222-2222-2222-222222222201', 'Production', 50000.00),
('44444444-4444-4444-4444-444444444405', 'quality@supplysphere.internal', '$2b$10$wT0XzR7fO5hX8hKq1nF3QeYvQ.LkVzJ4qB9bF4I4aGkYg2gQ2Dq.G', 'Marcus Chen', 'QUALITY_INSPECTOR', 'PLANT-01', '22222222-2222-2222-2222-222222222201', 'Quality Assurance', 10000.00),
('44444444-4444-4444-4444-444444444406', 'finance@supplysphere.internal', '$2b$10$wT0XzR7fO5hX8hKq1nF3QeYvQ.LkVzJ4qB9bF4I4aGkYg2gQ2Dq.G', 'David Sterling', 'FINANCE_OFFICER', 'PLANT-01', '22222222-2222-2222-2222-222222222201', 'Finance', 250000.00),
('44444444-4444-4444-4444-444444444407', 'supplier.rep@apexmetals.com', '$2b$10$wT0XzR7fO5hX8hKq1nF3QeYvQ.LkVzJ4qB9bF4I4aGkYg2gQ2Dq.G', 'Alex Vance', 'SUPPLIER', 'PLANT-01', NULL, 'External Sales', 0.00)
ON CONFLICT (id) DO NOTHING;

-- 4. Suppliers
INSERT INTO suppliers (id, code, name, contact_email, phone, address, rating, payment_terms, lead_time_days, status) VALUES
('55555555-5555-5555-5555-555555555501', 'SUP-APEX', 'Apex Precision Metals Inc', 'supplier.rep@apexmetals.com', '+1-555-019-2834', '12 Metallurgy Blvd, Cleveland, OH', 4.85, 'NET_30', 5, 'ACTIVE'),
('55555555-5555-5555-5555-555555555502', 'SUP-POLY', 'PolymerTech Global', 'sales@polymertech.com', '+1-555-014-9921', '800 Chemical Park, Wilmington, DE', 4.60, 'NET_45', 7, 'ACTIVE'),
('55555555-5555-5555-5555-555555555503', 'SUP-ELECTRO', 'SiliconCore Electronics', 'orders@siliconcore.io', '+1-555-018-7712', '45 Semiconductor Way, San Jose, CA', 4.20, 'NET_15', 14, 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

-- 5. Items (Raw materials, components, and finished goods)
INSERT INTO items (id, sku, name, description, category, uom_id, min_stock, reorder_point, safety_stock, standard_cost, lead_time_days) VALUES
('66666666-6666-6666-6666-666666666601', 'RM-ALUM-6061', 'Aluminum Alloy 6061-T6 Bar', 'Aerospace grade extruded bar', 'RAW_MATERIAL', '11111111-1111-1111-1111-111111111101', 200.0, 500.0, 150.0, 18.50, 5),
('66666666-6666-6666-6666-666666666602', 'RM-POLY-HDPE', 'HDPE Granules Grade A', 'High density polymer resin', 'RAW_MATERIAL', '11111111-1111-1111-1111-111111111101', 300.0, 600.0, 200.0, 4.25, 7),
('66666666-6666-6666-6666-666666666603', 'COMP-MCU-32', 'Microcontroller 32-bit ARM Cortex', 'Automotive rated SoC', 'RAW_MATERIAL', '11111111-1111-1111-1111-111111111105', 100.0, 250.0, 80.0, 12.00, 14),
('66666666-6666-6666-6666-666666666604', 'PKG-BOX-CORR', 'Reinforced Corrugated Box 40x30x20', 'Double wall shipping carton', 'PACKAGING', '11111111-1111-1111-1111-111111111105', 500.0, 1000.0, 300.0, 1.80, 3),
('66666666-6666-6666-6666-666666666605', 'FG-SENS-CTRL-X1', 'SphereSense Industrial Telemetry Unit', 'IoT Edge Sensor Hub and Controller', 'FINISHED_GOOD', '11111111-1111-1111-1111-111111111105', 20.0, 50.0, 15.0, 145.00, 2)
ON CONFLICT (id) DO NOTHING;

-- 6. Initial Inventory Balances & Stock Ledger Entries
INSERT INTO inventory_balances (id, item_id, warehouse_id, bin_id, batch_number, on_hand_quantity, reserved_quantity, quarantine_quantity) VALUES
('77777777-7777-7777-7777-777777777701', '66666666-6666-6666-6666-666666666601', '22222222-2222-2222-2222-222222222201', '33333333-3333-3333-3333-333333333301', 'BAT-ALUM-2026-001', 850.0000, 100.0000, 0.0000),
('77777777-7777-7777-7777-777777777702', '66666666-6666-6666-6666-666666666602', '22222222-2222-2222-2222-222222222201', '33333333-3333-3333-3333-333333333301', 'BAT-POLY-2026-001', 1200.0000, 200.0000, 0.0000),
('77777777-7777-7777-7777-777777777703', '66666666-6666-6666-6666-666666666603', '22222222-2222-2222-2222-222222222201', '33333333-3333-3333-3333-333333333302', 'BAT-MCU-2026-001', 400.0000, 50.0000, 0.0000),
('77777777-7777-7777-7777-777777777704', '66666666-6666-6666-6666-666666666604', '22222222-2222-2222-2222-222222222201', '33333333-3333-3333-3333-333333333302', 'BAT-PKG-2026-001', 1500.0000, 50.0000, 0.0000),
('77777777-7777-7777-7777-777777777705', '66666666-6666-6666-6666-666666666605', '22222222-2222-2222-2222-222222222201', '33333333-3333-3333-3333-333333333302', 'BAT-FG-2026-001', 45.0000, 10.0000, 5.0000)
ON CONFLICT (id) DO NOTHING;

INSERT INTO stock_ledger (id, transaction_type, item_id, warehouse_id, bin_id, batch_number, quantity_delta, balance_after, unit_cost, reference_type, reason) VALUES
('88888888-8888-8888-8888-888888888801', 'PURCHASE_RECEIPT', '66666666-6666-6666-6666-666666666601', '22222222-2222-2222-2222-222222222201', '33333333-3333-3333-3333-333333333301', 'BAT-ALUM-2026-001', 850.0000, 850.0000, 18.50, 'INITIAL_SEED', 'Initial system opening balance'),
('88888888-8888-8888-8888-888888888802', 'PURCHASE_RECEIPT', '66666666-6666-6666-6666-666666666602', '22222222-2222-2222-2222-222222222201', '33333333-3333-3333-3333-333333333301', 'BAT-POLY-2026-001', 1200.0000, 1200.0000, 4.25, 'INITIAL_SEED', 'Initial system opening balance')
ON CONFLICT (id) DO NOTHING;

-- 7. Bill of Materials (BOM) for FG-SENS-CTRL-X1
INSERT INTO bills_of_materials (id, item_id, bom_code, version, description, batch_size, yield_percentage) VALUES
('99999999-9999-9999-9999-999999999901', '66666666-6666-6666-6666-666666666605', 'BOM-SENS-X1-V1', '1.0', 'SphereSense Controller standard assembly v1.0', 1.0, 98.50)
ON CONFLICT (id) DO NOTHING;

INSERT INTO bom_items (id, bom_id, component_item_id, quantity_per_unit, scrap_factor, uom_id, notes) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '99999999-9999-9999-9999-999999999901', '66666666-6666-6666-6666-666666666601', 2.5000, 0.0200, '11111111-1111-1111-1111-111111111101', 'Precision milled chassis'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '99999999-9999-9999-9999-999999999901', '66666666-6666-6666-6666-666666666602', 1.2000, 0.0150, '11111111-1111-1111-1111-111111111101', 'Molded protective housing'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '99999999-9999-9999-9999-999999999901', '66666666-6666-6666-6666-666666666603', 1.0000, 0.0050, '11111111-1111-1111-1111-111111111105', 'SMD Controller Board'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', '99999999-9999-9999-9999-999999999901', '66666666-6666-6666-6666-666666666604', 1.0000, 0.0000, '11111111-1111-1111-1111-111111111105', 'Final packaging and antistatic foam')
ON CONFLICT (id) DO NOTHING;

-- 8. Purchase Order Seed (PO-2026-001)
INSERT INTO purchase_orders (id, po_number, supplier_id, warehouse_id, status, total_amount, approval_limit_tier, created_by, expected_delivery_date) VALUES
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'PO-2026-001', '55555555-5555-5555-5555-555555555501', '22222222-2222-2222-2222-222222222201', 'APPROVED', 9250.00, 'STANDARD', '44444444-4444-4444-4444-444444444402', CURRENT_DATE + INTERVAL '5 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO purchase_lines (id, po_id, item_id, quantity_ordered, quantity_received, unit_price, line_total, status) VALUES
('cccccccc-cccc-cccc-cccc-ccccccccccc1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '66666666-6666-6666-6666-666666666601', 500.0000, 0.0000, 18.50, 9250.00, 'PENDING')
ON CONFLICT (id) DO NOTHING;

-- 9. Work Order Seed (WO-2026-001)
INSERT INTO work_orders (id, wo_number, bom_id, item_id, warehouse_id, target_quantity, produced_quantity, status, priority, planned_start_date, planned_end_date, assigned_planner_id) VALUES
('dddddddd-dddd-dddd-dddd-ddddddddddd1', 'WO-2026-001', '99999999-9999-9999-9999-999999999901', '66666666-6666-6666-6666-666666666605', '22222222-2222-2222-2222-222222222201', 40.0000, 0.0000, 'RESERVED', 'HIGH', CURRENT_DATE, CURRENT_DATE + INTERVAL '3 days', '44444444-4444-4444-4444-444444444404')
ON CONFLICT (id) DO NOTHING;

INSERT INTO material_reservations (id, work_order_id, item_id, warehouse_id, reserved_quantity, issued_quantity, status) VALUES
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', '66666666-6666-6666-6666-666666666601', '22222222-2222-2222-2222-222222222201', 100.0000, 0.0000, 'RESERVED'),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', '66666666-6666-6666-6666-666666666602', '22222222-2222-2222-2222-222222222201', 48.0000, 0.0000, 'RESERVED'),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', '66666666-6666-6666-6666-666666666603', '22222222-2222-2222-2222-222222222201', 40.0000, 0.0000, 'RESERVED'),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee4', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', '66666666-6666-6666-6666-666666666604', '22222222-2222-2222-2222-222222222201', 40.0000, 0.0000, 'RESERVED')
ON CONFLICT (id) DO NOTHING;
