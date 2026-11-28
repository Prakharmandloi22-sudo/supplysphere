# SupplySphere

> **Procurement, Warehouse, Production Planning & Quality Management Platform**  
> *Supply Chain & Manufacturing Operations*

[![CI/CD Pipeline](https://github.com/supplysphere/supplysphere/actions/workflows/ci.yml/badge.svg)](https://github.com/supplysphere/supplysphere/actions)
[![License: UNLICENSED](https://img.shields.io/badge/license-UNLICENSED-blue.svg)](#)
[![Stack](https://img.shields.io/badge/Stack-Next.js_14_•_Express_•_FastAPI_•_PostgreSQL-0ea5e9)](#)

---

## 1. Executive Summary & Architecture

SupplySphere is an enterprise operations platform designed for precision manufacturers. It unifies the end-to-end manufacturing supply chain across 6 key business roles:
- **Procurement Officers**: Supplier scorecards, purchase order creation, and tiered approval limits.
- **Suppliers**: Dedicated external supplier portal isolating POs and shipment acknowledgments.
- **Warehouse Operators**: Goods receipt processing with tolerance verification, double-entry stock ledger, and bin movements.
- **Production Planners**: Bill of Materials (BOM) explosion, rough-cut capacity planning, and atomic material reservations.
- **Quality Inspectors**: Tolerance verification, Certificate of Analysis (CoA) matching, and quarantine batch holds/releases.
- **Finance Officers**: Executive approvals for purchase orders exceeding standard operational thresholds.

### Service Architecture
```
                               ┌────────────────────────────────┐
                               │   Next.js 14 App Router UI     │
                               │   (TypeScript, Tailwind CSS)   │
                               └───────────────┬────────────────┘
                                               │
                       ┌───────────────────────┴───────────────────────┐
                       ▼                                               ▼
         ┌───────────────────────────┐                   ┌───────────────────────────┐
         │ Node.js / Express Core API│                   │ Python FastAPI Service    │
         │ - Modular REST Services   │◄──Internal REST──►│ - Multi-level MRP Engine  │
         │ - JWT RBAC & Approval     │                   │ - Statistical ROP & SS    │
         │ - Atomic Mutex Lock Engine│                   │ - OTIF & Inventory Aging  │
         └─────────────┬─────────────┘                   └───────────────────────────┘
                       │
         ┌─────────────┴─────────────┐
         ▼                           ▼
  ┌──────────────┐            ┌──────────────┐
  │PostgreSQL 16 │            │   Redis 7    │
  │System of Rec.│            │ Cache & Jobs │
  └──────────────┘            └──────────────┘
```

---

## 2. Key Highlights & Capstone Solution

### 🛡️ Domain Capstone: Concurrent Raw Material Over-Allocation Prevention
When multiple production work orders compete simultaneously for limited raw materials, SupplySphere utilizes a **two-phase transactional mutex lock (`reserveMaterialsAtomic`)**:
1. Serializes competing reservation checks across the warehouse.
2. Performs an atomic pre-flight check across all available inventory lots.
3. If aggregate stock is insufficient, rejects the order cleanly with `409 Conflict` (`INSUFFICIENT_STOCK_FOR_RESERVATION`).
4. Prevents over-allocation, eliminates negative inventory, and preserves exact batch traceability.

### 📜 Mathematical Double-Entry Stock Ledger
All inventory movements (receipts, issues, adjustments, and dispatches) are written to an immutable `stock_ledger` table with delta quantities and recalculated `balance_after`. A database constraint enforces `balance_after >= 0` at all times.

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React, Next.js 14 App Router, TypeScript, Tailwind CSS, TanStack Query, Lucide Icons |
| **Core API** | Node.js, Express.js, TypeScript, Zod Schema Validation, Swagger/OpenAPI |
| **Python Service** | Python 3.11+, FastAPI, Pydantic v2, Pytest, Pandas, NumPy |
| **Database & Cache** | PostgreSQL 16 (DDL Schemas, Constraints, Indexes, Seed), Redis 7 |
| **Testing** | Jest, Supertest, Pytest, HTTPX |
| **DevOps & Containers**| Docker, Docker Compose, GitHub Actions CI/CD |

---

## 4. Quickstart Guide

### Prerequisites
- Node.js v18+ (v20+ recommended)
- Python 3.10+ (with `fastapi`, `uvicorn`, `pydantic`, `pytest`, `pandas`, `numpy`)
- Docker & Docker Compose (optional for containerized deployment)

### Local Development Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/supplysphere/supplysphere.git
   cd supplysphere
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```

3. **Install dependencies**:
   ```bash
   # Backend
   cd backend && npm install && cd ..
   # Frontend
   cd frontend && npm install && cd ..
   ```

4. **Run the services**:
   ```bash
   # Terminal 1: Backend Express API (Port 5000)
   npm run dev:backend

   # Terminal 2: Python FastAPI MRP Service (Port 8000)
   npm run dev:planning

   # Terminal 3: Next.js Frontend Dashboard (Port 3000)
   npm run dev:frontend
   ```

5. **Access the application**:
   - **Frontend UI**: [http://localhost:3000](http://localhost:3000)
   - **Core Backend API**: [http://localhost:5000](http://localhost:5000)
   - **Interactive OpenAPI/Swagger**: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)
   - **Python FastAPI Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 5. Running Automated Tests

```bash
# Run all automated test suites (Backend Jest + Python Pytest)
npm test

# Run Python MRP and Analytics tests specifically
python -m pytest planning_analytics/tests -v

# Run Backend Jest tests specifically
npm --prefix backend test

# Run Master Verification & Audit Script
python scripts/verify_system.py
```

---

## 6. Demo Accounts (Role-Based Access Control)

All accounts are pre-seeded with password: `password123`

| Role | Email | Approval Limit | Department |
|---|---|---|---|
| **System Admin** | `admin@supplysphere.internal` | $1,000,000 | Operations |
| **Procurement Officer** | `procurement@supplysphere.internal` | $25,000 | Procurement |
| **Finance Officer** | `finance@supplysphere.internal` | $250,000 | Finance |
| **Production Planner**| `planner@supplysphere.internal` | $50,000 | Production |
| **Warehouse Operator**| `warehouse@supplysphere.internal` | $5,000 | Warehouse |
| **Quality Inspector** | `quality@supplysphere.internal` | $10,000 | Quality Assurance |
| **Supplier Rep** | `supplier.rep@apexmetals.com` | $0 | External Sales |

---

## 7. Mandatory 15 Assessments Submission Package

Detailed documentation and evidence for all 15 assessments can be found in [`docs/assessments/ASSESSMENT_01_TO_15.md`](docs/assessments/ASSESSMENT_01_TO_15.md):

- **Assessment 01 – Manufacturing frontend**: Next.js 14 responsive role-adaptive dashboard.
- **Assessment 02 – Manufacturing backend APIs**: Express modular REST API with Zod validation.
- **Assessment 03 – Supply chain database**: PostgreSQL 15 DDL with double-entry stock ledger.
- **Assessment 04 – Industrial authorization**: Approval limit tiers and plant/warehouse scoping.
- **Assessment 05 – Python MRP and planning**: Multi-level BOM explosion and capacity load calculations.
- **Assessment 06 – FastAPI operations analytics**: OTIF supplier rating, FIFO aging, and OEE metrics.
- **Assessment 07 – Production workflow engine**: Work order lifecycle and quality hold release gates.
- **Assessment 08 – Supply chain integrations**: Mock supplier ERP, shipping sandbox, and barcode scanner.
- **Assessment 09 – Docker manufacturing stack**: Production containerization with healthchecks.
- **Assessment 10 – Git domain governance**: CODEOWNERS and branch protection policies.
- **Assessment 11 – Manufacturing CI/CD**: GitHub Actions automated testing and verification.
- **Assessment 12 – Inventory & production testing**: Concurrency race tests and tolerance checks.
- **Assessment 13 – Manufacturing API documentation**: OpenAPI 3.0 specification & Postman collection.
- **Assessment 14 – Manufacturing deployment**: Backup scripts and private DB subnet setup.
- **Assessment 15 – Manufacturing incident simulation**: Interactive simulator for stock mismatch and race conditions.
