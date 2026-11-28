import time
import math
from datetime import date, timedelta
from typing import List, Dict, Tuple
from .models import (
    MRPRunRequest, MRPRunResponse, PlannedOrderAction, ShortageAlert,
    CapacityUtilization, ReorderPointRequest, ReorderPointResponse,
    DemandForecastRequest, DemandForecastResponse
)

def run_mrp_calculation(req: MRPRunRequest) -> MRPRunResponse:
    start_time = time.perf_counter()
    today = date.today()

    planned_orders: List[PlannedOrderAction] = []
    shortages: List[ShortageAlert] = []
    
    # Track inventory dynamically across simulation horizon
    simulated_available: Dict[str, float] = {}
    
    # Initialize available inventory for all known components
    for fg_sku, components in req.bom_definitions.items():
        for comp in components:
            if comp.sku not in simulated_available:
                # Effective available = on_hand + scheduled_receipts - safety_stock
                simulated_available[comp.sku] = max(0.0, comp.current_on_hand + comp.scheduled_receipts - comp.safety_stock)

    # Daily capacity tracker: date -> required hours
    daily_capacity_load: Dict[date, float] = {}

    # Sort gross requirements chronologically
    sorted_reqs = sorted(req.gross_requirements, key=lambda r: r.due_date)

    for gross in sorted_reqs:
        fg_sku = gross.finished_good_sku
        qty_needed = gross.quantity
        due_date = gross.due_date

        # Capacity estimation: assume 0.4 standard hours per finished good unit
        hours_needed = qty_needed * 0.4
        daily_capacity_load[due_date] = daily_capacity_load.get(due_date, 0.0) + hours_needed

        # BOM Explosion
        components = req.bom_definitions.get(fg_sku, [])
        for comp in components:
            # Yield/scrap factor formula: Required = Qty * per_unit * (1 + scrap_factor)
            gross_comp_qty = qty_needed * comp.quantity_per_unit * (1.0 + comp.scrap_factor)
            current_avail = simulated_available.get(comp.sku, 0.0)

            if current_avail >= gross_comp_qty:
                simulated_available[comp.sku] = current_avail - gross_comp_qty
            else:
                net_qty = gross_comp_qty - current_avail
                simulated_available[comp.sku] = 0.0 # fully depleted

                order_release_date = due_date - timedelta(days=comp.lead_time_days)
                
                # Check for critical shortage (lead time exceeds due date)
                if order_release_date < today:
                    shortages.append(ShortageAlert(
                        sku=comp.sku,
                        name=comp.name,
                        shortage_quantity=round(net_qty, 4),
                        earliest_stockout_date=due_date,
                        criticality="CRITICAL" if (today - order_release_date).days > 3 else "HIGH",
                        recommended_action=(
                            f"Expedite supplier delivery! Standard lead time is {comp.lead_time_days} days, "
                            f"but requirement is due in {(due_date - today).days} days. Contact supplier for express air freight."
                        )
                    ))

                planned_orders.append(PlannedOrderAction(
                    sku=comp.sku,
                    name=comp.name,
                    action_type="CREATE_PO",
                    order_quantity=round(net_qty, 4),
                    order_date=max(today, order_release_date),
                    due_date=due_date,
                    unit_cost=comp.standard_cost,
                    total_estimated_cost=round(net_qty * comp.standard_cost, 2),
                    lead_time_days=comp.lead_time_days,
                    rationale=(
                        f"Net requirement of {round(net_qty, 2)} generated for {fg_sku} (Qty {qty_needed}) "
                        f"due {due_date}. Scrapped allowance: {round(comp.scrap_factor * 100, 1)}%."
                    )
                ))

    # Build capacity profile across planning horizon
    capacity_profile: List[CapacityUtilization] = []
    current_eval_date = today
    horizon_end = today + timedelta(days=req.planning_horizon_days)

    while current_eval_date <= horizon_end:
        req_hours = daily_capacity_load.get(current_eval_date, 0.0)
        avail_hours = req.available_work_center_hours_per_day
        util_pct = (req_hours / avail_hours * 100.0) if avail_hours > 0 else 0.0
        
        capacity_profile.append(CapacityUtilization(
            date=current_eval_date,
            hours_required=round(req_hours, 2),
            hours_available=round(avail_hours, 2),
            utilization_percentage=round(util_pct, 2),
            is_overloaded=req_hours > avail_hours
        ))
        current_eval_date += timedelta(days=1)

    elapsed_ms = (time.perf_counter() - start_time) * 1000.0

    return MRPRunResponse(
        plan_name=req.plan_name,
        execution_time_ms=round(elapsed_ms, 3),
        total_requirements_processed=len(req.gross_requirements),
        planned_orders=planned_orders,
        shortages=shortages,
        capacity_profile=capacity_profile,
        assumptions={
            "service_level": "95% (Z=1.65)",
            "lot_sizing_rule": "Lot-for-Lot (L4L)",
            "safety_stock_enforced": True,
            "scrap_adjustment_included": True,
            "capacity_standard_hours_per_unit": 0.4
        }
    )

def calculate_reorder_point(req: ReorderPointRequest) -> ReorderPointResponse:
    n = len(req.daily_demands)
    if n == 0:
        raise ValueError("Historical daily demands list cannot be empty")

    avg_d = sum(req.daily_demands) / n
    variance = sum((x - avg_d) ** 2 for x in req.daily_demands) / (n if n == 1 else n - 1)
    std_d = math.sqrt(variance)

    # Safety Stock formula: SS = Z * std_d * sqrt(LeadTime)
    ss = req.service_level_z * std_d * math.sqrt(req.lead_time_days)
    lead_time_demand = avg_d * req.lead_time_days
    rop = lead_time_demand + ss

    explanation = (
        f"Reorder Point = (Avg Daily Demand {avg_d:.2f} * Lead Time {req.lead_time_days} days) + "
        f"Safety Stock ({ss:.2f} at Z={req.service_level_z:.2f})."
    )

    return ReorderPointResponse(
        sku=req.sku,
        average_daily_demand=round(avg_d, 4),
        demand_standard_deviation=round(std_d, 4),
        lead_time_days=req.lead_time_days,
        lead_time_demand=round(lead_time_demand, 4),
        safety_stock=round(ss, 4),
        reorder_point=round(rop, 4),
        formula_explanation=explanation
    )

def forecast_demand(req: DemandForecastRequest) -> DemandForecastResponse:
    series = req.historical_periods
    if len(series) < 2:
        raise ValueError("Need at least 2 historical periods for exponential smoothing")

    alpha = req.alpha
    fitted: List[float] = [series[0]]

    # Single Exponential Smoothing
    for t in range(1, len(series)):
        val = alpha * series[t - 1] + (1 - alpha) * fitted[t - 1]
        fitted.append(round(val, 2))

    # Out-of-sample forecast for future horizon
    last_forecast = alpha * series[-1] + (1 - alpha) * fitted[-1]
    forecast_values = [round(last_forecast, 2) for _ in range(req.forecast_horizon)]

    # Compute Error Metrics
    errors = [abs(actual - fit) for actual, fit in zip(series[1:], fitted[1:])]
    mae = sum(errors) / len(errors) if errors else 0.0

    pct_errors = [
        abs(actual - fit) / actual for actual, fit in zip(series[1:], fitted[1:]) if actual > 0
    ]
    mape = (sum(pct_errors) / len(pct_errors) * 100.0) if pct_errors else 0.0

    return DemandForecastResponse(
        fitted_values=fitted,
        forecast_values=forecast_values,
        mae=round(mae, 3),
        mape_percentage=round(mape, 2),
        model_type=f"Single Exponential Smoothing (alpha={alpha})"
    )
