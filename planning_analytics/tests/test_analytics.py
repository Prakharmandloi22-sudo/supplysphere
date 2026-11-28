import pytest
from planning_analytics.analytics_engine import (
    compute_supplier_scorecard, compute_inventory_aging,
    compute_production_yield, compute_downtime_analytics
)

def test_supplier_scorecard_calculation():
    data = [
        {
            "id": "sup-1",
            "name": "Apex Metals",
            "total_orders": 20,
            "on_time_deliveries": 19,
            "in_full_deliveries": 18,
            "defect_count": 2,
            "total_received_items": 1000,
            "lead_time_variance_days": 0.5
        }
    ]
    res = compute_supplier_scorecard(data)
    assert len(res) == 1
    assert res[0].otif_rate == 90.0 # 18/20 * 100
    assert res[0].defect_rate == 0.2 # 2/1000 * 100
    assert res[0].composite_score > 90.0

def test_inventory_aging_buckets():
    items = [
        {"age_days": 10, "quantity": 100, "unit_cost": 10.0},  # $1,000 (0-30)
        {"age_days": 45, "quantity": 50, "unit_cost": 20.0},   # $1,000 (31-60)
        {"age_days": 75, "quantity": 25, "unit_cost": 40.0},   # $1,000 (61-90)
        {"age_days": 120, "quantity": 10, "unit_cost": 100.0}  # $1,000 (90+)
    ]
    res = compute_inventory_aging(items)
    assert len(res) == 4
    # All four buckets have $1,000 value out of $4,000 total = 25% each
    for bucket in res:
        assert bucket.total_value_usd == 1000.0
        assert bucket.percentage_of_total_value == 25.0

def test_production_yield():
    wo_data = [
        {"id": "wo-1", "item_sku": "FG-01", "target_quantity": 100, "produced_quantity": 95, "scrapped_quantity": 5}
    ]
    res = compute_production_yield(wo_data)
    assert len(res) == 1
    assert res[0].first_pass_yield_pct == 95.0
    assert res[0].scrap_rate_pct == 5.0

def test_downtime_oee():
    records = [
        {"machine_id": "CNC-01", "machine_name": "Milling Cell", "planned_hours": 160.0, "downtime_hours": 16.0, "failures_count": 2}
    ]
    res = compute_downtime_analytics(records)
    assert len(res) == 1
    assert res[0].availability_oee_pct == 90.0 # (160-16)/160 * 100
    assert res[0].mtbf_hours == 72.0 # (160 - 16) / 2
    assert res[0].mttr_hours == 8.0 # 16 / 2
