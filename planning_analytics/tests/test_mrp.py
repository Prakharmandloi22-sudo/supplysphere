import pytest
from datetime import date, timedelta
from planning_analytics.models import (
    MRPRunRequest, GrossRequirement, BOMComponentInput,
    ReorderPointRequest, DemandForecastRequest
)
from planning_analytics.mrp_engine import run_mrp_calculation, calculate_reorder_point, forecast_demand

def test_mrp_calculation_generates_planned_orders_and_shortages():
    today = date.today()
    req = MRPRunRequest(
        plan_name="Q1 Production Plan",
        planning_horizon_days=30,
        gross_requirements=[
            GrossRequirement(
                finished_good_sku="FG-SENS-CTRL-X1",
                quantity=100.0,
                due_date=today + timedelta(days=5) # Tight deadline to trigger shortage on long lead time
            )
        ],
        bom_definitions={
            "FG-SENS-CTRL-X1": [
                BOMComponentInput(
                    item_id="comp-1",
                    sku="RM-ALUM-6061",
                    name="Aluminum Bar",
                    quantity_per_unit=2.0,
                    scrap_factor=0.05,
                    lead_time_days=10, # 10 days lead time > 5 days due date -> Shortage expected!
                    current_on_hand=50.0,
                    safety_stock=20.0,
                    scheduled_receipts=0.0,
                    standard_cost=15.0
                ),
                BOMComponentInput(
                    item_id="comp-2",
                    sku="COMP-MCU-32",
                    name="Microcontroller",
                    quantity_per_unit=1.0,
                    scrap_factor=0.0,
                    lead_time_days=2,
                    current_on_hand=150.0, # plenty on hand (150 > 100) -> No planned PO needed
                    safety_stock=10.0,
                    scheduled_receipts=0.0,
                    standard_cost=12.0
                )
            ]
        },
        available_work_center_hours_per_day=16.0
    )

    result = run_mrp_calculation(req)
    assert result.plan_name == "Q1 Production Plan"
    assert result.total_requirements_processed == 1
    assert len(result.planned_orders) >= 1

    # Check aluminum order was generated
    alum_order = next((o for o in result.planned_orders if o.sku == "RM-ALUM-6061"), None)
    assert alum_order is not None
    # gross needed = 100 * 2.0 * 1.05 = 210. Available = 50 - 20 = 30. Net = 180.
    assert alum_order.order_quantity == 180.0
    assert alum_order.total_estimated_cost == 180.0 * 15.0

    # Shortage should be triggered because lead time is 10 days but requirement due in 5 days
    assert len(result.shortages) == 1
    assert result.shortages[0].sku == "RM-ALUM-6061"
    assert "Expedite" in result.shortages[0].recommended_action

def test_reorder_point_calculation():
    req = ReorderPointRequest(
        sku="RM-ALUM-6061",
        daily_demands=[20.0, 25.0, 22.0, 18.0, 24.0, 21.0, 20.0],
        lead_time_days=7,
        service_level_z=1.65 # 95% service level
    )
    res = calculate_reorder_point(req)
    assert res.average_daily_demand > 20.0
    assert res.safety_stock > 0.0
    assert res.reorder_point > res.lead_time_demand
    assert "Reorder Point" in res.formula_explanation

def test_demand_forecast_exponential_smoothing():
    req = DemandForecastRequest(
        historical_periods=[100.0, 110.0, 120.0, 115.0, 130.0, 140.0],
        forecast_horizon=3,
        alpha=0.3
    )
    res = forecast_demand(req)
    assert len(res.forecast_values) == 3
    assert res.mae > 0
    assert res.mape_percentage < 25.0
