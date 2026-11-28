from typing import List, Dict, Any
from .models import (
    SupplierPerformanceMetric, InventoryAgingBucket,
    ProductionYieldMetric, DowntimeAnalysis
)

def compute_supplier_scorecard(suppliers_data: List[Dict[str, Any]]) -> List[SupplierPerformanceMetric]:
    results = []
    for sup in suppliers_data:
        total = sup.get("total_orders", 0)
        if total == 0:
            continue
        on_time = sup.get("on_time_deliveries", 0)
        in_full = sup.get("in_full_deliveries", 0)
        defects = sup.get("defect_count", 0)
        total_items = sup.get("total_received_items", 1)
        lead_time_var = sup.get("lead_time_variance_days", 0.0)

        otif_count = min(on_time, in_full)
        otif_rate = round((otif_count / total) * 100.0, 2)
        defect_rate = round((defects / total_items) * 100.0, 2)

        # Weighted composite score: 50% OTIF, 30% Quality (100 - defect_rate), 20% Lead time adherence
        lead_time_score = max(0.0, 100.0 - (abs(lead_time_var) * 10.0))
        quality_score = max(0.0, 100.0 - (defect_rate * 5.0))
        composite = (otif_rate * 0.50) + (quality_score * 0.30) + (lead_time_score * 0.20)

        results.append(SupplierPerformanceMetric(
            supplier_id=str(sup.get("id")),
            supplier_name=sup.get("name", "Unknown"),
            total_orders=total,
            on_time_deliveries=on_time,
            in_full_deliveries=in_full,
            otif_rate=otif_rate,
            defect_rate=defect_rate,
            avg_lead_time_variance_days=round(lead_time_var, 1),
            composite_score=round(composite, 2)
        ))
    return results

def compute_inventory_aging(items_with_age: List[Dict[str, Any]]) -> List[InventoryAgingBucket]:
    buckets = {
        "0-30 Days": {"count": 0, "qty": 0.0, "val": 0.0},
        "31-60 Days": {"count": 0, "qty": 0.0, "val": 0.0},
        "61-90 Days": {"count": 0, "qty": 0.0, "val": 0.0},
        "90+ Days": {"count": 0, "qty": 0.0, "val": 0.0}
    }

    total_inventory_value = 0.0

    for item in items_with_age:
        age_days = item.get("age_days", 0)
        qty = item.get("quantity", 0.0)
        cost = item.get("unit_cost", 0.0)
        val = qty * cost
        total_inventory_value += val

        if age_days <= 30:
            b = buckets["0-30 Days"]
        elif age_days <= 60:
            b = buckets["31-60 Days"]
        elif age_days <= 90:
            b = buckets["61-90 Days"]
        else:
            b = buckets["90+ Days"]

        b["count"] += 1
        b["qty"] += qty
        b["val"] += val

    result = []
    for label, b in buckets.items():
        pct = (b["val"] / total_inventory_value * 100.0) if total_inventory_value > 0 else 0.0
        result.append(InventoryAgingBucket(
            bucket_label=label,
            sku_count=b["count"],
            total_quantity=round(b["qty"], 2),
            total_value_usd=round(b["val"], 2),
            percentage_of_total_value=round(pct, 2)
        ))
    return result

def compute_production_yield(work_orders_data: List[Dict[str, Any]]) -> List[ProductionYieldMetric]:
    metrics = []
    for wo in work_orders_data:
        target = wo.get("target_quantity", 0.0)
        produced = wo.get("produced_quantity", 0.0)
        scrapped = wo.get("scrapped_quantity", 0.0)
        total_attempted = produced + scrapped

        fpy = (produced / total_attempted * 100.0) if total_attempted > 0 else 100.0
        scrap_rate = (scrapped / total_attempted * 100.0) if total_attempted > 0 else 0.0

        metrics.append(ProductionYieldMetric(
            work_order_id=str(wo.get("id", "")),
            item_sku=wo.get("item_sku", ""),
            target_quantity=target,
            produced_quantity=produced,
            scrapped_quantity=scrapped,
            first_pass_yield_pct=round(fpy, 2),
            scrap_rate_pct=round(scrap_rate, 2)
        ))
    return metrics

def compute_downtime_analytics(downtime_records: List[Dict[str, Any]]) -> List[DowntimeAnalysis]:
    results = []
    for rec in downtime_records:
        operating_hrs = rec.get("planned_hours", 160.0) # monthly base
        down_hrs = rec.get("downtime_hours", 0.0)
        failures = max(1, rec.get("failures_count", 1))

        uptime_hrs = max(0.0, operating_hrs - down_hrs)
        mtbf = uptime_hrs / failures
        mttr = down_hrs / failures
        availability = (uptime_hrs / operating_hrs * 100.0) if operating_hrs > 0 else 0.0

        results.append(DowntimeAnalysis(
            machine_id=str(rec.get("machine_id", "")),
            machine_name=rec.get("machine_name", "CNC / Milling Workstation"),
            planned_operating_hours=round(operating_hrs, 1),
            unplanned_downtime_hours=round(down_hrs, 1),
            failure_incidents_count=failures,
            mtbf_hours=round(mtbf, 2),
            mttr_hours=round(mttr, 2),
            availability_oee_pct=round(availability, 2)
        ))
    return results
