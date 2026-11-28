# SupplySphere Architecture & Technical Specifications

## 1. System Overview & Service Boundaries

SupplySphere is partitioned into clearly demarcated services with authoritative data ownership to guarantee scalability and data integrity:

```mermaid
graph TD
    User([Business Users & Operators]) -->|HTTPS / WSS| Frontend[Next.js 14 App Router Frontend]
    
    subgraph Core Layer
        Frontend -->|REST / JWT| BackendAPI[Node.js / Express Core Operations API]
        BackendAPI -->|SQL Transactions & Row Locks| Postgres[(PostgreSQL 16 Database)]
        BackendAPI -->|Job Queues & Cache| Redis[(Redis 7)]
    end

    subgraph Analytical & Planning Layer
        BackendAPI -->|Internal REST| PythonService[Python FastAPI MRP & Analytics Engine]
        Frontend -->|Direct Read Proxy| PythonService
    end

    subgraph External Sandbox Integrations
        BackendAPI -->|Simulated Webhooks| CarrierSandbox[Shipping Provider Sandbox]
        BackendAPI -->|EDI / CSV Parse| SupplierERP[Mock Supplier ERP]
    end
```

### Authoritative Data Ownership
- **Node.js Express Backend**: Owns the authoritative business transactions: Purchase Orders, Goods Receipts, Double-Entry Stock Ledger, Inventory Balances, BOMs, Work Orders, Quality Inspections, and Dispatches.
- **Python FastAPI Service**: Owns domain processing algorithms: MRP bill-of-material explosions, statistical Reorder Points (ROP), Exponential Smoothing demand forecasts, OTIF vendor scorecards, and machine downtime MTBF/MTTR metrics. It is stateless and does not duplicate authoritative persistent data.
- **PostgreSQL 16**: System of record enforcing relational integrity, foreign key cascading rules, check constraints (e.g. non-negative balance invariants), and B-tree indexes.

---

## 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ PURCHASE_ORDERS : creates_or_approves
    USERS ||--o{ GOODS_RECEIPTS : receives
    USERS ||--o{ WORK_ORDERS : plans
    USERS ||--o{ QUALITY_INSPECTIONS : inspects
    
    WAREHOUSES ||--o{ BINS : contains
    WAREHOUSES ||--o{ INVENTORY_BALANCES : holds
    WAREHOUSES ||--o{ PURCHASE_ORDERS : ships_to
    
    SUPPLIERS ||--o{ PURCHASE_ORDERS : fulfills
    SUPPLIERS ||--o{ GOODS_RECEIPTS : delivers
    
    PURCHASE_ORDERS ||--|{ PURCHASE_LINES : contains
    PURCHASE_LINES ||--o{ GOODS_RECEIPT_LINES : receives_into
    
    ITEMS ||--o{ PURCHASE_LINES : referenced_in
    ITEMS ||--o{ INVENTORY_BALANCES : tracks
    ITEMS ||--o{ STOCK_LEDGER : records
    ITEMS ||--o{ BOM_ITEMS : component_in
    ITEMS ||--o{ BILLS_OF_MATERIALS : finished_good_of
    
    BILLS_OF_MATERIALS ||--|{ BOM_ITEMS : explodes_into
    BILLS_OF_MATERIALS ||--o{ WORK_ORDERS : manufactures
    
    WORK_ORDERS ||--|{ MATERIAL_RESERVATIONS : reserves
    WORK_ORDERS ||--o{ PRODUCTION_BATCHES : produces
    
    PRODUCTION_BATCHES ||--o{ QUALITY_INSPECTIONS : holds_for_qc
    PRODUCTION_BATCHES ||--o{ DISPATCH_ITEMS : dispatches
```

---

## 3. Concurrency Control & Capstone Race Condition Prevention

### The Problem
When multiple production work orders are released simultaneously, they compete for the same pool of raw materials. Naive check-then-act implementations cause **over-allocation**, resulting in negative physical inventory, stalled shop-floor operations, and broken batch traceability.

### The Solution: Two-Phase Atomic Mutex Reservation
1. **Mutex Lock Acquisition**: A transaction mutex locks the target warehouse inventory records during the reservation window (`reserveMaterialsAtomic`).
2. **Pre-flight Aggregate Check**: The engine sums across all available inventory lots (`onHandQuantity - reservedQuantity`). If `totalAvailable < required`, the transaction aborts with a clean `409 Conflict` (`INSUFFICIENT_STOCK_FOR_RESERVATION`), leaving zero partial reservations.
3. **Atomic Decrement & Reservation Record**: If sufficient stock exists, the reserved quantities are atomically incremented on the inventory balances, and immutable `material_reservations` records are created.
4. **Lock Release**: Mutex lock releases in a `finally` block, ensuring zero resource deadlocks.
