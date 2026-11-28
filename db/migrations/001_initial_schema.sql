-- SupplySphere Database Schema Migration 001
-- PostgreSQL 15+ compatible DDL with strict types, constraints, and audit trails

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users & Roles (Industrial Authorization & Approval Limits)
CREATE TYPE user_role AS ENUM (
    'ADMIN',
    'PROCUREMENT_OFFICER',
    'SUPPLIER',
    'WAREHOUSE_OPERATOR',
    'PRODUCTION_PLANNER',
    'QUALITY_INSPECTOR',
    'FINANCE_OFFICER'
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role user_role NOT NULL,
    plant_id VARCHAR(50) DEFAULT 'PLANT-01',
    warehouse_id UUID,
    department VARCHAR(100) NOT NULL,
    approval_limit NUMERIC(15, 2) DEFAULT 0.00,
    supplier_id UUID,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Warehouses & Bins
CREATE TABLE IF NOT EXISTS warehouses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255) NOT NULL,
    address TEXT,
    capacity_sqft NUMERIC(10, 2),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
    bin_code VARCHAR(50) NOT NULL,
    aisle VARCHAR(20) NOT NULL,
    rack VARCHAR(20) NOT NULL,
    shelf VARCHAR(20) NOT NULL,
    bin_type VARCHAR(50) DEFAULT 'STANDARD',
    max_weight_kg NUMERIC(10, 2),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_warehouse_bincode UNIQUE (warehouse_id, bin_code)
);

-- 3. Units of Measure (UOM) & Conversion Factors
CREATE TABLE IF NOT EXISTS units_of_measure (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    base_unit VARCHAR(20),
    conversion_factor NUMERIC(12, 6) DEFAULT 1.000000,
    category VARCHAR(50) NOT NULL, -- e.g. WEIGHT, VOLUME, COUNT
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Items (Raw Materials, WIP, Finished Goods, Packaging)
CREATE TYPE item_category AS ENUM (
    'RAW_MATERIAL',
    'WIP',
    'FINISHED_GOOD',
    'PACKAGING'
);

CREATE TABLE IF NOT EXISTS items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category item_category NOT NULL,
    uom_id UUID NOT NULL REFERENCES units_of_measure(id),
    min_stock NUMERIC(12, 4) DEFAULT 0.0000,
    reorder_point NUMERIC(12, 4) DEFAULT 0.0000,
    safety_stock NUMERIC(12, 4) DEFAULT 0.0000,
    standard_cost NUMERIC(12, 2) DEFAULT 0.00,
    lead_time_days INTEGER DEFAULT 7,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    address TEXT,
    rating NUMERIC(3, 2) DEFAULT 5.00 CHECK (rating >= 1.00 AND rating <= 5.00),
    payment_terms VARCHAR(100) DEFAULT 'NET_30',
    lead_time_days INTEGER DEFAULT 7,
    status VARCHAR(50) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ON_HOLD', 'SUSPENDED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Purchase Orders (PO) & Purchase Lines
CREATE TYPE po_status AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'PENDING_FINANCE_APPROVAL',
    'APPROVED',
    'REJECTED',
    'PARTIALLY_RECEIVED',
    'RECEIVED',
    'CANCELLED'
);

CREATE TABLE IF NOT EXISTS purchase_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    po_number VARCHAR(100) UNIQUE NOT NULL,
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    status po_status NOT NULL DEFAULT 'DRAFT',
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(10) DEFAULT 'USD',
    approval_limit_tier VARCHAR(50) DEFAULT 'STANDARD',
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    expected_delivery_date DATE,
    notes TEXT,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS purchase_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    po_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES items(id),
    quantity_ordered NUMERIC(12, 4) NOT NULL CHECK (quantity_ordered > 0),
    quantity_received NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (quantity_received >= 0),
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    line_total NUMERIC(15, 2) NOT NULL,
    tax_rate NUMERIC(5, 2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_qty_received_lte_ordered CHECK (quantity_received <= quantity_ordered * 1.10) -- allow max 10% over-delivery tolerance
);

-- 7. Goods Receipts
CREATE TABLE IF NOT EXISTS goods_receipts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    po_id UUID NOT NULL REFERENCES purchase_orders(id),
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    carrier VARCHAR(100),
    tracking_number VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'RECEIVED' CHECK (status IN ('RECEIVED', 'INSPECTION_PENDING', 'ACCEPTED', 'REJECTED')),
    received_by UUID NOT NULL REFERENCES users(id),
    received_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    idempotency_key VARCHAR(255) UNIQUE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS goods_receipt_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    receipt_id UUID NOT NULL REFERENCES goods_receipts(id) ON DELETE CASCADE,
    purchase_line_id UUID NOT NULL REFERENCES purchase_lines(id),
    item_id UUID NOT NULL REFERENCES items(id),
    bin_id UUID REFERENCES bins(id),
    quantity_received NUMERIC(12, 4) NOT NULL CHECK (quantity_received > 0),
    batch_number VARCHAR(100) NOT NULL,
    expiry_date DATE,
    unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Double-Entry Style Inventory Ledger & Current Balances
CREATE TYPE ledger_transaction_type AS ENUM (
    'PURCHASE_RECEIPT',
    'WORK_ORDER_ISSUE',
    'WORK_ORDER_RECEIPT',
    'QUALITY_HOLD',
    'QUALITY_RELEASE',
    'STOCK_ADJUSTMENT',
    'DISPATCH'
);

CREATE TABLE IF NOT EXISTS stock_ledger (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_type ledger_transaction_type NOT NULL,
    item_id UUID NOT NULL REFERENCES items(id),
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    bin_id UUID REFERENCES bins(id),
    batch_number VARCHAR(100),
    quantity_delta NUMERIC(12, 4) NOT NULL, -- positive for credit (addition), negative for debit (issue/dispatch)
    balance_after NUMERIC(12, 4) NOT NULL CHECK (balance_after >= 0), -- inventory balance invariant: never negative
    unit_cost NUMERIC(12, 2) DEFAULT 0.00,
    reference_id UUID,
    reference_type VARCHAR(100), -- e.g. GOODS_RECEIPT, WORK_ORDER, DISPATCH, ADJUSTMENT
    reason TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_balances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID NOT NULL REFERENCES items(id),
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    bin_id UUID REFERENCES bins(id),
    batch_number VARCHAR(100) DEFAULT 'DEFAULT',
    on_hand_quantity NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (on_hand_quantity >= 0),
    reserved_quantity NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (reserved_quantity >= 0),
    available_quantity NUMERIC(12, 4) GENERATED ALWAYS AS (on_hand_quantity - reserved_quantity) STORED,
    quarantine_quantity NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (quarantine_quantity >= 0),
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_inventory_balance UNIQUE (item_id, warehouse_id, bin_id, batch_number),
    CONSTRAINT chk_avail_non_negative CHECK (on_hand_quantity >= reserved_quantity)
);

-- 9. Bill of Materials (BOM) & Versions
CREATE TABLE IF NOT EXISTS bills_of_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID NOT NULL REFERENCES items(id), -- Finished Good or Subassembly
    bom_code VARCHAR(100) UNIQUE NOT NULL,
    version VARCHAR(20) NOT NULL DEFAULT '1.0',
    description TEXT,
    batch_size NUMERIC(12, 4) NOT NULL DEFAULT 1.0000 CHECK (batch_size > 0),
    yield_percentage NUMERIC(5, 2) NOT NULL DEFAULT 100.00 CHECK (yield_percentage > 0 AND yield_percentage <= 100.00),
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_bom_item_version UNIQUE (item_id, version)
);

CREATE TABLE IF NOT EXISTS bom_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bom_id UUID NOT NULL REFERENCES bills_of_materials(id) ON DELETE CASCADE,
    component_item_id UUID NOT NULL REFERENCES items(id),
    quantity_per_unit NUMERIC(12, 4) NOT NULL CHECK (quantity_per_unit > 0),
    scrap_factor NUMERIC(5, 4) DEFAULT 0.0000 CHECK (scrap_factor >= 0),
    uom_id UUID NOT NULL REFERENCES units_of_measure(id),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_bom_component UNIQUE (bom_id, component_item_id)
);

-- 10. Work Orders, Material Reservations & Production Batches
CREATE TYPE work_order_status AS ENUM (
    'DRAFT',
    'RELEASED',
    'RESERVED',
    'IN_PROGRESS',
    'QUALITY_HOLD',
    'COMPLETED',
    'CANCELLED'
);

CREATE TABLE IF NOT EXISTS work_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wo_number VARCHAR(100) UNIQUE NOT NULL,
    bom_id UUID NOT NULL REFERENCES bills_of_materials(id),
    item_id UUID NOT NULL REFERENCES items(id),
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    target_quantity NUMERIC(12, 4) NOT NULL CHECK (target_quantity > 0),
    produced_quantity NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (produced_quantity >= 0),
    scrapped_quantity NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (scrapped_quantity >= 0),
    status work_order_status NOT NULL DEFAULT 'DRAFT',
    priority VARCHAR(20) DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    planned_start_date DATE NOT NULL,
    planned_end_date DATE NOT NULL,
    actual_start_date TIMESTAMP WITH TIME ZONE,
    actual_end_date TIMESTAMP WITH TIME ZONE,
    assigned_planner_id UUID REFERENCES users(id),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS material_reservations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    work_order_id UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES items(id),
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    reserved_quantity NUMERIC(12, 4) NOT NULL CHECK (reserved_quantity >= 0),
    issued_quantity NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (issued_quantity >= 0),
    status VARCHAR(50) DEFAULT 'RESERVED' CHECK (status IN ('RESERVED', 'PARTIALLY_ISSUED', 'ISSUED', 'RELEASED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_wo_item_reservation UNIQUE (work_order_id, item_id)
);

CREATE TABLE IF NOT EXISTS production_batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    batch_number VARCHAR(100) UNIQUE NOT NULL,
    work_order_id UUID NOT NULL REFERENCES work_orders(id),
    item_id UUID NOT NULL REFERENCES items(id),
    quantity NUMERIC(12, 4) NOT NULL CHECK (quantity > 0),
    status VARCHAR(50) NOT NULL DEFAULT 'QUARANTINE' CHECK (status IN ('QUARANTINE', 'RELEASED', 'REJECTED')),
    manufacturing_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. Quality Inspections & Parameters
CREATE TYPE inspection_type AS ENUM (
    'RECEIPT_INSPECTION',
    'IN_PROCESS',
    'FINISHED_GOOD_RELEASE'
);

CREATE TYPE inspection_status AS ENUM (
    'PENDING',
    'PASSED',
    'FAILED',
    'CONDITIONAL'
);

CREATE TABLE IF NOT EXISTS quality_inspections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspection_number VARCHAR(100) UNIQUE NOT NULL,
    inspection_type inspection_type NOT NULL,
    reference_id UUID NOT NULL, -- goods_receipt_id, work_order_id, or batch_id
    reference_type VARCHAR(100) NOT NULL,
    item_id UUID NOT NULL REFERENCES items(id),
    batch_number VARCHAR(100) NOT NULL,
    inspector_id UUID NOT NULL REFERENCES users(id),
    sample_size NUMERIC(10, 2) NOT NULL,
    status inspection_status NOT NULL DEFAULT 'PENDING',
    remarks TEXT,
    inspected_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quality_test_parameters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspection_id UUID NOT NULL REFERENCES quality_inspections(id) ON DELETE CASCADE,
    parameter_name VARCHAR(150) NOT NULL,
    target_value VARCHAR(100) NOT NULL,
    min_tolerance NUMERIC(12, 4),
    max_tolerance NUMERIC(12, 4),
    measured_value NUMERIC(12, 4),
    pass_fail BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. Dispatch & Shipments
CREATE TABLE IF NOT EXISTS dispatches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispatch_number VARCHAR(100) UNIQUE NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    destination_address TEXT NOT NULL,
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    status VARCHAR(50) NOT NULL DEFAULT 'PREPARING' CHECK (status IN ('PREPARING', 'PACKED', 'DISPATCHED', 'DELIVERED', 'CANCELLED')),
    carrier VARCHAR(100),
    tracking_number VARCHAR(100),
    dispatch_date DATE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dispatch_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispatch_id UUID NOT NULL REFERENCES dispatches(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES items(id),
    batch_number VARCHAR(100) NOT NULL,
    quantity NUMERIC(12, 4) NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. Audit Trails & Stock Adjustment Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stock_adjustments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    adjustment_number VARCHAR(100) UNIQUE NOT NULL,
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    item_id UUID NOT NULL REFERENCES items(id),
    bin_id UUID REFERENCES bins(id),
    batch_number VARCHAR(100),
    quantity_adjusted NUMERIC(12, 4) NOT NULL,
    reason_code VARCHAR(100) NOT NULL, -- CYCLE_COUNT_DISCREPANCY, DAMAGE, EXPIRY, WRITE_OFF
    notes TEXT,
    requested_by UUID NOT NULL REFERENCES users(id),
    approved_by UUID REFERENCES users(id),
    status VARCHAR(50) DEFAULT 'APPROVED' CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'REJECTED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
