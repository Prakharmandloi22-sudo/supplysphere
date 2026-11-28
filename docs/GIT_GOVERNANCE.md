# SupplySphere Git Domain Governance & Release Management
## Assessment 10: Git Domain Governance

### 1. Domain Ownership Structure (.github/CODEOWNERS)
To safeguard mission-critical supply chain operations, all pull requests touching sensitive domains require mandatory approval from their respective domain owners before merging:

| Domain Area | Protected Paths | Required Approver Group |
|---|---|---|
| **Database & Migrations** | `/db/migrations/**`, `/backend/src/database/**` | `@supplysphere/database-admins` |
| **Inventory Ledger** | `/backend/src/services/inventoryService.ts`, `goodsReceiptService.ts` | `@supplysphere/warehouse-directors` |
| **Procurement & POs** | `/backend/src/services/purchaseOrderService.ts`, `supplierService.ts` | `@supplysphere/procurement-leads` |
| **Production Engine** | `/backend/src/services/productionService.ts`, `bomService.ts` | `@supplysphere/manufacturing-leads` |
| **Quality & Holds** | `/backend/src/services/qualityService.ts` | `@supplysphere/qa-directors` |
| **Python MRP Analytics** | `/planning_analytics/**` | `@supplysphere/data-science-mrp` |
| **DevOps & Infra** | `/.github/**`, `/docker/**`, `docker-compose.yml` | `@supplysphere/devops-infra` |

### 2. Protected Branch Rules
- `main`: Production release branch. Direct pushes are disabled. Requires:
  - 2+ approving reviews from domain owners.
  - Passing CI checks (Node.js tests, Pytest suite, Next.js build, Docker verify).
  - Linear git history (rebase or squash merge).
- `staging`: Integration branch for pre-production validation.

### 3. Release Versioning (SemVer)
Releases are tagged using Semantic Versioning: `vMAJOR.MINOR.PATCH` (e.g. `v1.0.0`). Every release tag triggers automated CI validation and deployment manifests.
