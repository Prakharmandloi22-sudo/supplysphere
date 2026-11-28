from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import date, datetime

# --- MRP & Planning Schemas ---

class BOMComponentInput(BaseModel):
    item_id: str
    sku: str
    name: str
    quantity_per_unit: float = Field(..., gt=0)
    scrap_factor: float = Field(default=0.0, ge=0.0, le=1.0)
    lead_time_days: int = Field(default=7, ge=0)
    current_on_hand: float = Field(default=0.0, ge=0.0)
    safety_stock: float = Field(default=0.0, ge=0.0)
    scheduled_receipts: float = Field(default=0.0, ge=0.0)
    standard_cost: float = Field(default=0.0, ge=0.0)

class GrossRequirement(BaseModel):
    finished_good_sku: str
    quantity: float = Field(..., gt=0)
    due_date: date
    work_order_id: Optional[str] = None

class MRPRunRequest(BaseModel):
    plan_name: str
    planning_horizon_days: int = Field(default=30, ge=7, le=365)
    gross_requirements: List[GrossRequirement]
    bom_definitions: Dict[str, List[BOMComponentInput]]
    available_work_center_hours_per_day: float = Field(default=16.0, gt=0)

class PlannedOrderAction(BaseModel):
    sku: str
    name: str
    action_type: str # 'CREATE_PO' or 'RELEASE_WO'
    order_quantity: float
    order_date: date
    due_date: date
    unit_cost: float
    total_estimated_cost: float
    lead_time_days: int
    rationale: str

class ShortageAlert(BaseModel):
    sku: str
    name: str
    shortage_quantity: float
    earliest_stockout_date: date
    criticality: str # 'CRITICAL', 'HIGH', 'MEDIUM'
    recommended_action: str

class CapacityUtilization(BaseModel):
    date: date
    hours_required: float
    hours_available: float
    utilization_percentage: float
    is_overloaded: bool

class MRPRunResponse(BaseModel):
    plan_name: str
    execution_time_ms: float
    total_requirements_processed: int
    planned_orders: List[PlannedOrderAction]
    shortages: List[ShortageAlert]
    capacity_profile: List[CapacityUtilization]
    assumptions: Dict[str, Any]

# --- Reorder Point & Forecasting ---

class ReorderPointRequest(BaseModel):
    sku: str
    daily_demands: List[float] # historical daily consumption
    lead_time_days: int = Field(..., gt=0)
    service_level_z: float = Field(default=1.65) # 95% = 1.65, 99% = 2.33

class ReorderPointResponse(BaseModel):
    sku: str
    average_daily_demand: float
    demand_standard_deviation: float
    lead_time_days: int
    lead_time_demand: float
    safety_stock: float
    reorder_point: float
    formula_explanation: str

class DemandForecastRequest(BaseModel):
    historical_periods: List[float] # monthly or weekly historical demand
    forecast_horizon: int = Field(default=6, ge=1, le=24)
    alpha: float = Field(default=0.3, ge=0.01, le=0.99) # exponential smoothing factor

class DemandForecastResponse(BaseModel):
    fitted_values: List[float]
    forecast_values: List[float]
    mae: float # Mean Absolute Error
    mape_percentage: float # Mean Absolute Percentage Error
    model_type: str

# --- Operations Analytics Schemas ---

class SupplierPerformanceMetric(BaseModel):
    supplier_id: str
    supplier_name: str
    total_orders: int
    on_time_deliveries: int
    in_full_deliveries: int
    otif_rate: float # On-Time In-Full percentage (0-100)
    defect_rate: float # defect percentage (0-100)
    avg_lead_time_variance_days: float
    composite_score: float # 0 - 100

class InventoryAgingBucket(BaseModel):
    bucket_label: str # '0-30 Days', '31-60 Days', '61-90 Days', '90+ Days'
    sku_count: int
    total_quantity: float
    total_value_usd: float
    percentage_of_total_value: float

class ProductionYieldMetric(BaseModel):
    work_order_id: str
    item_sku: str
    target_quantity: float
    produced_quantity: float
    scrapped_quantity: float
    first_pass_yield_pct: float
    scrap_rate_pct: float

class DowntimeAnalysis(BaseModel):
    machine_id: str
    machine_name: str
    planned_operating_hours: float
    unplanned_downtime_hours: float
    failure_incidents_count: int
    mtbf_hours: float # Mean Time Between Failures
    mttr_hours: float # Mean Time To Repair
    availability_oee_pct: float
