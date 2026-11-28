from fastapi import APIRouter, HTTPException, Depends
from typing import List, Dict, Any
from .models import (
    MRPRunRequest, MRPRunResponse, ReorderPointRequest, ReorderPointResponse,
    DemandForecastRequest, DemandForecastResponse, SupplierPerformanceMetric,
    InventoryAgingBucket, ProductionYieldMetric, DowntimeAnalysis
)
from .mrp_engine import run_mrp_calculation, calculate_reorder_point, forecast_demand
from .analytics_engine import (
    compute_supplier_scorecard, compute_inventory_aging,
    compute_production_yield, compute_downtime_analytics
)

router = APIRouter(prefix="/api/v1/planning", tags=["Planning & Analytics"])

# Assessment 05: Python MRP and planning endpoints

@router.post("/mrp/run", response_model=MRPRunResponse)
def execute_mrp_run(req: MRPRunRequest):
    """
    Executes multi-level Material Requirements Planning explosion,
    identifying net requirements, safety stock gaps, planned order releases,
    and rough-cut capacity utilization.
    """
    try:
        return run_mrp_calculation(req)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"MRP calculation error: {str(e)}")

@router.post("/reorder-point/calculate", response_model=ReorderPointResponse)
def calculate_item_rop(req: ReorderPointRequest):
    """
    Calculates statistical Reorder Point (ROP) and safety stock with explainable formula.
    """
    try:
        return calculate_reorder_point(req)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/demand-forecast/baseline", response_model=DemandForecastResponse)
def generate_baseline_forecast(req: DemandForecastRequest):
    """
    Generates baseline demand forecast using single exponential smoothing with error metrics (MAE/MAPE).
    """
    try:
        return forecast_demand(req)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Assessment 06: FastAPI operations analytics endpoints

@router.post("/analytics/supplier-performance", response_model=List[SupplierPerformanceMetric])
def analyze_supplier_performance(suppliers_data: List[Dict[str, Any]]):
    """
    Computes OTIF (On-Time In-Full) rating, defect rate, and composite vendor scorecards.
    """
    return compute_supplier_scorecard(suppliers_data)

@router.post("/analytics/inventory-aging", response_model=List[InventoryAgingBucket])
def analyze_inventory_aging(items: List[Dict[str, Any]]):
    """
    Buckets inventory into 0-30, 31-60, 61-90, and 90+ days aging tiers.
    """
    return compute_inventory_aging(items)

@router.post("/analytics/production-yield", response_model=List[ProductionYieldMetric])
def analyze_production_yield(work_orders: List[Dict[str, Any]]):
    """
    Calculates First-Pass Yield (FPY) and scrap rate per work order.
    """
    return compute_production_yield(work_orders)

@router.post("/analytics/downtime-oee", response_model=List[DowntimeAnalysis])
def analyze_downtime_oee(machines: List[Dict[str, Any]]):
    """
    Computes MTBF, MTTR, and availability component of OEE for workstations.
    """
    return compute_downtime_analytics(machines)
