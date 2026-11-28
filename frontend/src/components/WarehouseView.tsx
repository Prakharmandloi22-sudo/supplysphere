'use client';
import React, { useState, useEffect } from 'react';
import { Warehouse, Sliders, History, AlertCircle, CheckCircle } from 'lucide-react';
import { UserSession } from '../types';
import { apiRequest } from '../lib/api';

interface WarehouseViewProps {
  currentUser: UserSession;
}

export default function WarehouseView({ currentUser }: WarehouseViewProps) {
  const [balances, setBalances] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'balances' | 'ledger'>('balances');
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Adjustment form state
  const [adjItemId, setAdjItemId] = useState('item-alum');
  const [adjWarehouseId, setAdjWarehouseId] = useState('wh-main-01');
  const [adjBatch, setAdjBatch] = useState('BAT-ALUM-2026-001');
  const [adjQty, setAdjQty] = useState(10);
  const [adjReason, setAdjReason] = useState('CYCLE_COUNT_DISCREPANCY');

  const fetchData = async () => {
    try {
      const bRes = await apiRequest('/inventory/balances', {}, currentUser.token);
      setBalances(bRes.data);
      const lRes = await apiRequest('/inventory/ledger', {}, currentUser.token);
      setLedger(lRes.data);
      const iRes = await apiRequest('/inventory/items', {}, currentUser.token);
      setItems(iRes.data);
      const wRes = await apiRequest('/inventory/warehouses', {}, currentUser.token);
      setWarehouses(wRes.data);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentUser]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiRequest(
        '/inventory/adjust',
        {
          method: 'POST',
          body: JSON.stringify({
            itemId: adjItemId,
            warehouseId: adjWarehouseId,
            batchNumber: adjBatch,
            quantityAdjusted: adjQty,
            reasonCode: adjReason,
            notes: 'Physical count discrepancy reconciliation'
          })
        },
        currentUser.token
      );
      setSuccessMsg('Stock adjustment recorded in audit ledger successfully.');
      setShowAdjustModal(false);
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Warehouse & Real-Time Stock Ledger</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time on-hand, reserved, available, and quarantine bin levels with immutable double-entry ledger.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-slate-100 p-1 rounded-lg border border-slate-200 flex text-xs font-semibold">
            <button
              onClick={() => setActiveTab('balances')}
              className={`px-3 py-1.5 rounded-md transition-all ${activeTab === 'balances' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-600'}`}
            >
              Current Balances
            </button>
            <button
              onClick={() => setActiveTab('ledger')}
              className={`px-3 py-1.5 rounded-md transition-all ${activeTab === 'ledger' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-600'}`}
            >
              Stock Ledger History
            </button>
          </div>

          <button
            onClick={() => setShowAdjustModal(true)}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow-sm"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Stock Adjustment</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Table */}
      {activeTab === 'balances' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Inventory Stock Level Status</h3>
            <span className="text-xs text-slate-400">{balances.length} batch lots</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">SKU & Item Name</th>
                  <th className="px-5 py-3">Warehouse / Bin</th>
                  <th className="px-5 py-3">Batch Number</th>
                  <th className="px-5 py-3 text-right">Physical On Hand</th>
                  <th className="px-5 py-3 text-right">Reserved Stock</th>
                  <th className="px-5 py-3 text-right font-bold text-sky-700">Available For Production</th>
                  <th className="px-5 py-3 text-right">Quarantine Hold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {balances.map((b) => {
                  const item = items.find(it => it.id === b.itemId);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900">{item?.sku || b.itemId}</p>
                        <p className="text-[11px] text-slate-500">{item?.name}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        <span className="font-medium text-slate-800">{b.warehouseId}</span>
                        <span className="text-slate-400 block text-[10px]">{b.binId || 'Default Bin'}</span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-700">{b.batchNumber}</td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-800">{b.onHandQuantity}</td>
                      <td className="px-5 py-3.5 text-right font-medium text-amber-600">{b.reservedQuantity}</td>
                      <td className="px-5 py-3.5 text-right font-bold text-emerald-600 text-sm">{b.availableQuantity}</td>
                      <td className="px-5 py-3.5 text-right">
                        {b.quarantineQuantity > 0 ? (
                          <span className="bg-purple-100 text-purple-800 font-bold px-2 py-0.5 rounded text-[10px]">
                            {b.quarantineQuantity} (QC)
                          </span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Double-Entry Stock Ledger Audit Stream</h3>
            <span className="text-xs text-slate-400">{ledger.length} transactions</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Transaction Type</th>
                  <th className="px-5 py-3">Item SKU</th>
                  <th className="px-5 py-3">Batch Number</th>
                  <th className="px-5 py-3 text-right">Quantity Delta</th>
                  <th className="px-5 py-3 text-right">Balance After</th>
                  <th className="px-5 py-3">Reason / Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {ledger.map((l) => {
                  const item = items.find(it => it.id === l.itemId);
                  const isPositive = l.quantityDelta > 0;
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 text-slate-500 font-sans text-[11px]">{new Date(l.createdAt).toLocaleTimeString()}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-sans font-bold ${
                          l.transactionType === 'PURCHASE_RECEIPT' ? 'bg-sky-100 text-sky-800' :
                          l.transactionType === 'WORK_ORDER_ISSUE' ? 'bg-amber-100 text-amber-800' :
                          l.transactionType === 'WORK_ORDER_RECEIPT' ? 'bg-indigo-100 text-indigo-800' :
                          l.transactionType === 'DISPATCH' ? 'bg-purple-100 text-purple-800' :
                          'bg-slate-100 text-slate-800'
                        }`}>
                          {l.transactionType}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-sans font-semibold text-slate-900">{item?.sku || l.itemId}</td>
                      <td className="px-5 py-3 text-slate-600">{l.batchNumber}</td>
                      <td className={`px-5 py-3 text-right font-bold ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
                        {isPositive ? `+${l.quantityDelta}` : l.quantityDelta}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-slate-800">{l.balanceAfter}</td>
                      <td className="px-5 py-3 text-slate-600 font-sans text-[11px] truncate max-w-xs">{l.reason || l.referenceType}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {showAdjustModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">Auditable Stock Adjustment</h3>
              <button onClick={() => setShowAdjustModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Item</label>
                <select
                  value={adjItemId}
                  onChange={(e) => setAdjItemId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2"
                >
                  {items.map(it => (
                    <option key={it.id} value={it.id}>{it.sku} - {it.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batch Number</label>
                <input
                  type="text"
                  value={adjBatch}
                  onChange={(e) => setAdjBatch(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adjustment Delta (+/-)</label>
                <input
                  type="number"
                  value={adjQty}
                  onChange={(e) => setAdjQty(parseFloat(e.target.value) || 0)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-bold"
                  required
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Positive delta adds stock; negative delta writes off damaged/lost stock.
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason Code</label>
                <select
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2"
                >
                  <option value="CYCLE_COUNT_DISCREPANCY">Cycle Count Discrepancy</option>
                  <option value="DAMAGED_IN_STORAGE">Damaged in Storage</option>
                  <option value="SCRAP_EXPIRY">Scrap / Expiry Write-Off</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-black font-semibold shadow-sm"
                >
                  Record Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
