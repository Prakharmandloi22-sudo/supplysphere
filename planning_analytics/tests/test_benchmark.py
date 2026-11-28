import time
import pytest
from datetime import date, timedelta
from planning_analytics.models import MRPRunRequest, GrossRequirement, BOMComponentInput
from planning_analytics.mrp_engine import run_mrp_calculation

def test_mrp_performance_benchmark():
    """
    Assessment 05 Benchmark Requirement:
    Verifies that the MRP explosion runs efficiently on high item counts (1,000+ exploded component operations).
    Execution time must complete comfortably under 100ms.
    """
    today = date.today()
    num_components = 500
    bom_comps = []
    
    for i in range(num_components):
        bom_comps.append(BOMComponentInput(
            item_id=f"comp-{i}",
            sku=f"RAW-MAT-{i:04d}",
            name=f"Component Part {i}",
            quantity_per_unit=1.5,
            scrap_factor=0.01,
            lead_time_days=5 + (i % 10),
            current_on_hand=10.0,
            safety_stock=5.0,
            scheduled_receipts=0.0,
            standard_cost=2.50
        ))

    req = MRPRunRequest(
        plan_name="Stress Benchmark Plan",
        planning_horizon_days=60,
        gross_requirements=[
            GrossRequirement(
                finished_good_sku="FG-STRESS-1",
                quantity=100.0,
                due_date=today + timedelta(days=15)
            ),
            GrossRequirement(
                finished_good_sku="FG-STRESS-1",
                quantity=200.0,
                due_date=today + timedelta(days=30)
            )
        ],
        bom_definitions={
            "FG-STRESS-1": bom_comps
        },
        available_work_center_hours_per_day=24.0
    )

    t0 = time.perf_counter()
    res = run_mrp_calculation(req)
    t1 = time.perf_counter()

    elapsed_ms = (t1 - t0) * 1000.0
    print(f"\n[BENCHMARK] Exploded {num_components * 2} component requirements in {elapsed_ms:.2f} ms")

    assert res.total_requirements_processed == 2
    assert len(res.planned_orders) == num_components * 2
    # Expect benchmark execution well under 100 milliseconds
    assert elapsed_ms < 100.0
