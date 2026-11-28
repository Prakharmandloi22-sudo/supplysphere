'use client';
import React, { useState, useEffect } from 'react';
import { Factory, Play, ShieldAlert, CheckCircle2, Lock, Plus } from 'lucide-react';
import { UserSession } from '../types';
import { apiRequest } from '../lib/api';

interface ProductionViewProps {
  currentUser: UserSession;
}

export default function ProductionView({ currentUser }: ProductionViewProps) {
  const [workOrders, setWorkOrders] = useState<any[]>([]);
  const [boms, setBoms] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const woRes = await apiRequest('/work-orders', {}, currentUser.token);
      setWorkOrders(woRes.data);
      const bRes = await apiRequest('/boms', {}, currentUser.token);
      setBoms(bRes.data);
      const iRes = await apiRequest('/inventory/items', {}, currentUser.token);
      setItems(iRes.data);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentUser]);

  const handleReleaseOrder = async (id: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiRequest(`/work-orders/${id}/release`, { method: 'POST' }, currentUser.token);
      setSuccessMsg(`Work Order ${res.data.woNumber} materials atomically reserved with concurrency lock.`);
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleIssueMaterials = async (id: string) => {
    setErrorMsg(null);
    try {
      await apiRequest(`/work-orders/${id}/issue`, { method: 'POST' }, currentUser.token);
      setSuccessMsg('Reserved raw materials issued from warehouse floor into production.');
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleCompleteOrder = async (id: string, targetQty: number) => {
    setErrorMsg(null);
    try {
      const res = await apiRequest(
        `/work-orders/${id}/complete`,
        {
          method: 'POST',
          body: JSON.stringify({ producedQuantity: targetQty, scrappedQuantity: 0 })
        },
        currentUser.token
      );
      setSuccessMsg(`Completed! Production lot ${res.data.batch.batchNumber} created and sent to Quality Hold.`);
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Production Planning & Work Orders</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            BOM explosion, atomic material reservations (preventing over-allocation), and batch quarantine tracking.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-lg text-xs flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Work Orders List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Work Orders Queue</h3>
          <span className="text-xs text-slate-400">{workOrders.length} active orders</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">WO Number</th>
                <th className="px-5 py-3">Finished Good SKU</th>
                <th className="px-5 py-3">Target Qty</th>
                <th className="px-5 py-3">Dates</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Production Pipeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workOrders.map((wo) => {
                const item = items.find(it => it.id === wo.itemId);
                return (
                  <tr key={wo.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-indigo-700">{wo.woNumber}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-slate-900">{item?.sku}</span>
                      <span className="text-slate-400 block text-[11px]">{item?.name}</span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-800">{wo.targetQuantity} units</td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {wo.plannedStartDate} → {wo.plannedEndDate}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        wo.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                        wo.status === 'QUALITY_HOLD' ? 'bg-purple-100 text-purple-800 border border-purple-300' :
                        wo.status === 'IN_PROGRESS' ? 'bg-indigo-100 text-indigo-800 border border-indigo-300' :
                        wo.status === 'RESERVED' ? 'bg-sky-100 text-sky-800 border border-sky-300' :
                        'bg-slate-100 text-slate-800'
                      }`}>
                        {wo.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      {wo.status === 'DRAFT' && (
                        <button
                          onClick={() => handleReleaseOrder(wo.id)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded text-xs font-semibold shadow-sm"
                        >
                          Release & Reserve
                        </button>
                      )}

                      {wo.status === 'RESERVED' && (
                        <button
                          onClick={() => handleIssueMaterials(wo.id)}
                          className="bg-sky-600 hover:bg-sky-700 text-white px-3 py-1 rounded text-xs font-semibold shadow-sm"
                        >
                          Issue Materials
                        </button>
                      )}

                      {wo.status === 'IN_PROGRESS' && (
                        <button
                          onClick={() => handleCompleteOrder(wo.id, wo.targetQuantity)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-xs font-semibold shadow-sm"
                        >
                          Complete Output
                        </button>
                      )}

                      {wo.status === 'QUALITY_HOLD' && (
                        <span className="text-purple-700 font-semibold text-[11px]">
                          Pending QA Release
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* BOM Viewer Section */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Active Bills of Materials (BOM)</h3>
        {boms.map((bom) => (
          <div key={bom.id} className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-800 text-xs">{bom.bomCode} (Version {bom.version})</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full">
                Yield: {bom.yieldPercentage}%
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-xs">
              {bom.components?.map((c: any) => {
                const compItem = items.find(it => it.id === c.componentItemId);
                return (
                  <div key={c.id} className="bg-white p-2.5 rounded border border-slate-200 text-[11px]">
                    <p className="font-semibold text-slate-800">{compItem?.sku}</p>
                    <p className="text-slate-500 mt-0.5">
                      Qty: {c.quantityPerUnit} | Scrap: {(c.scrapFactor * 100).toFixed(1)}%
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
