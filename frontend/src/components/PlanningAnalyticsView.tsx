'use client';
import React, { useState } from 'react';
import { BarChart3, Play, AlertCircle, TrendingUp, Package, ShieldCheck, Clock } from 'lucide-react';
import { UserSession } from '../types';
import { planningRequest } from '../lib/api';

interface PlanningAnalyticsViewProps {
  currentUser: UserSession;
}

export default function PlanningAnalyticsView({ currentUser }: PlanningAnalyticsViewProps) {
  const [loading, setLoading] = useState(false);
  const [mrpResult, setMrpResult] = useState<any | null>(null);
  const [ropResult, setRopResult] = useState<any | null>(null);
  const [agingData, setAgingData] = useState<any[] | null>(null);
  const [supplierData, setSupplierData] = useState<any[] | null>(null);

  const handleRunMRP = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await planningRequest('/mrp/run', {
        method: 'POST',
        body: JSON.stringify({
          plan_name: 'FastAPI Production & Materials Plan 2026',
          planning_horizon_days: 30,
          gross_requirements: [
            {
              finished_good_sku: 'FG-SENS-CTRL-X1',
              quantity: 80.0,
              due_date: new Date(Date.now() + 6 * 86400000).toISOString().split('T')[0]
            }
          ],
          bom_definitions: {
            'FG-SENS-CTRL-X1': [
              {
                item_id: 'comp-1',
                sku: 'RM-ALUM-6061',
                name: 'Aluminum Alloy Bar',
                quantity_per_unit: 2.5,
                scrap_factor: 0.02,
                lead_time_days: 10,
                current_on_hand: 50.0,
                safety_stock: 30.0,
                scheduled_receipts: 0.0,
                standard_cost: 18.50
              },
              {
                item_id: 'comp-2',
                sku: 'COMP-MCU-32',
                name: 'Microcontroller Cortex-M4',
                quantity_per_unit: 1.0,
                scrap_factor: 0.005,
                lead_time_days: 4,
                current_on_hand: 120.0,
                safety_stock: 20.0,
                scheduled_receipts: 0.0,
                standard_cost: 12.00
              }
            ]
          },
          available_work_center_hours_per_day: 16.0
        })
      });
      setMrpResult(res);

      // Fetch Supplier OTIF Scorecard
      const supRes = await planningRequest('/analytics/supplier-performance', {
        method: 'POST',
        body: JSON.stringify([
          { id: 'sup-apex', name: 'Apex Precision Metals Inc', total_orders: 25, on_time_deliveries: 24, in_full_deliveries: 23, defect_count: 2, total_received_items: 2000, lead_time_variance_days: 0.3 },
          { id: 'sup-poly', name: 'PolymerTech Global', total_orders: 18, on_time_deliveries: 16, in_full_deliveries: 16, defect_count: 5, total_received_items: 1500, lead_time_variance_days: 1.2 }
        ])
      });
      setSupplierData(supRes);

      // Fetch Inventory Aging
      const ageRes = await planningRequest('/analytics/inventory-aging', {
        method: 'POST',
        body: JSON.stringify([
          { age_days: 12, quantity: 850, unit_cost: 18.50 },
          { age_days: 42, quantity: 1200, unit_cost: 4.25 },
          { age_days: 70, quantity: 400, unit_cost: 12.00 },
          { age_days: 110, quantity: 50, unit_cost: 145.00 }
        ])
      });
      setAgingData(ageRes);

    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Python FastAPI MRP & Operations Analytics</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-level BOM explosion, capacity analysis, supplier OTIF scorecards, and FIFO inventory aging.
          </p>
        </div>

        <button
          onClick={handleRunMRP}
          disabled={loading}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{loading ? 'Running Python Engine...' : 'Run MRP & Operations Analytics'}</span>
        </button>
      </div>

      {mrpResult && (
        <div className="space-y-6">
          {/* MRP Execution Summary */}
          <div className="bg-slate-900 text-white p-5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-purple-300 font-semibold uppercase tracking-wider">FastAPI Engine Response</p>
              <h3 className="text-lg font-bold mt-0.5">{mrpResult.plan_name}</h3>
              <p className="text-xs text-slate-400 mt-1">
                Exploded {mrpResult.total_requirements_processed} demand requirement in <strong className="text-purple-300">{mrpResult.execution_time_ms} ms</strong>.
              </p>
            </div>

            <div className="flex gap-4 text-xs">
              <div className="bg-slate-800/80 px-3.5 py-2 rounded-lg border border-slate-700">
                <span className="text-slate-400 block text-[10px]">Planned PO Releases</span>
                <span className="text-base font-bold text-white">{mrpResult.planned_orders?.length}</span>
              </div>
              <div className="bg-slate-800/80 px-3.5 py-2 rounded-lg border border-slate-700">
                <span className="text-slate-400 block text-[10px]">Critical Shortages</span>
                <span className="text-base font-bold text-red-400">{mrpResult.shortages?.length}</span>
              </div>
            </div>
          </div>

          {/* Shortage Warnings */}
          {mrpResult.shortages?.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-red-800 font-bold text-xs uppercase tracking-wider">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <span>Critical Component Shortages Detected</span>
              </div>
              {mrpResult.shortages.map((s: any, idx: number) => (
                <div key={idx} className="bg-white p-3 rounded-lg border border-red-200 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-800">{s.sku} ({s.name})</span>
                    <p className="text-red-700 mt-0.5">{s.recommended_action}</p>
                  </div>
                  <span className="bg-red-100 text-red-800 font-bold px-2.5 py-1 rounded text-xs">
                    Shortage: {s.shortage_quantity} units
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Planned Orders Generated */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Generated Planned Purchase Orders</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                  <tr>
                    <th className="px-5 py-3">Component SKU</th>
                    <th className="px-5 py-3">Order Quantity</th>
                    <th className="px-5 py-3">Release Date</th>
                    <th className="px-5 py-3">Due Date</th>
                    <th className="px-5 py-3">Estimated Cost</th>
                    <th className="px-5 py-3">Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {mrpResult.planned_orders?.map((ord: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-bold text-slate-900">{ord.sku}</td>
                      <td className="px-5 py-3 font-semibold text-purple-700">{ord.order_quantity} units</td>
                      <td className="px-5 py-3 font-mono text-slate-600">{ord.order_date}</td>
                      <td className="px-5 py-3 font-mono text-slate-600">{ord.due_date}</td>
                      <td className="px-5 py-3 font-bold text-slate-900">${ord.total_estimated_cost.toLocaleString()}</td>
                      <td className="px-5 py-3 text-slate-500 text-[11px]">{ord.rationale}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Supplier OTIF and Inventory Aging */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Supplier OTIF Scorecards */}
            {supplierData && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Supplier OTIF Performance</h3>
                <div className="space-y-2.5">
                  {supplierData.map((sup: any) => (
                    <div key={sup.supplier_id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-slate-800">{sup.supplier_name}</span>
                        <span className="font-bold text-emerald-700 text-xs">Score: {sup.composite_score}/100</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>OTIF: <strong>{sup.otif_rate}%</strong></span>
                        <span>Defect Rate: <strong>{sup.defect_rate}%</strong></span>
                        <span>Lead Variance: <strong>+{sup.avg_lead_time_variance_days}d</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Inventory Aging Tiers */}
            {agingData && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Inventory Aging Distribution</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {agingData.map((bucket: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                      <span className="text-slate-500 block text-[10px] font-semibold">{bucket.bucket_label}</span>
                      <span className="text-base font-bold text-slate-800 mt-1 block">${bucket.total_value_usd.toLocaleString()}</span>
                      <span className="text-[10px] text-slate-400">{bucket.percentage_of_total_value}% of total</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
