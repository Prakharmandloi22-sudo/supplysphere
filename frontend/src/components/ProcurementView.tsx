'use client';
import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, CheckCircle, XCircle, ArrowRight, AlertCircle, FileText } from 'lucide-react';
import { UserSession } from '../types';
import { apiRequest } from '../lib/api';

interface ProcurementViewProps {
  currentUser: UserSession;
}

export default function ProcurementView({ currentUser }: ProcurementViewProps) {
  const [pos, setPos] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [selectedSupplier, setSelectedSupplier] = useState('sup-apex');
  const [expectedDate, setExpectedDate] = useState('2026-12-10');
  const [orderLines, setOrderLines] = useState<any[]>([
    { itemId: 'item-alum', quantityOrdered: 500, unitPrice: 18.50 }
  ]);

  const fetchPOs = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/purchase-orders', {}, currentUser.token);
      setPos(res.data);
      const supRes = await apiRequest('/suppliers', {}, currentUser.token);
      setSuppliers(supRes.data);
      const itemRes = await apiRequest('/inventory/items', {}, currentUser.token);
      setItems(itemRes.data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPOs();
  }, [currentUser]);

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiRequest(
        '/purchase-orders',
        {
          method: 'POST',
          body: JSON.stringify({
            supplierId: selectedSupplier,
            warehouseId: 'wh-main-01',
            expectedDeliveryDate: expectedDate,
            lines: orderLines
          })
        },
        currentUser.token
      );
      setSuccessMsg('Purchase order created successfully in DRAFT status');
      setShowCreateModal(false);
      fetchPOs();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleSubmitPO = async (id: string) => {
    setErrorMsg(null);
    try {
      await apiRequest(`/purchase-orders/${id}/submit`, { method: 'POST' }, currentUser.token);
      fetchPOs();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleApprovePO = async (id: string, amount: number) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiRequest(`/purchase-orders/${id}/approve`, { method: 'POST' }, currentUser.token);
      setSuccessMsg(`PO ${id} approved successfully.`);
      fetchPOs();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const totalCalculatedAmount = orderLines.reduce((sum, l) => sum + (l.quantityOrdered * l.unitPrice), 0);

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Procurement & Purchase Orders</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage vendor contracts, tiered approval limits, and order line tracking.
          </p>
        </div>

        {currentUser.role !== 'SUPPLIER' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Purchase Order</span>
          </button>
        )}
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

      {/* PO Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Purchase Orders Registry</h3>
          <span className="text-xs text-slate-400">{pos.length} records found</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">PO Number</th>
                <th className="px-5 py-3">Supplier</th>
                <th className="px-5 py-3">Expected Date</th>
                <th className="px-5 py-3">Total Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pos.map((po) => {
                const sup = suppliers.find(s => s.id === po.supplierId);
                const canApprove = (currentUser.role === 'ADMIN' || currentUser.role === 'FINANCE_OFFICER' || currentUser.role === 'PROCUREMENT_OFFICER') &&
                  (po.status === 'SUBMITTED' || po.status === 'PENDING_FINANCE_APPROVAL');
                const exceedsLimit = po.totalAmount > currentUser.approvalLimit && currentUser.role !== 'ADMIN' && currentUser.role !== 'FINANCE_OFFICER';

                return (
                  <tr key={po.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-sky-700">{po.poNumber}</td>
                    <td className="px-5 py-3.5 text-slate-800 font-medium">{sup?.name || po.supplierId}</td>
                    <td className="px-5 py-3.5 text-slate-500">{po.expectedDeliveryDate}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">${po.totalAmount?.toLocaleString()}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        po.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                        po.status === 'SUBMITTED' ? 'bg-sky-100 text-sky-800 border border-sky-300' :
                        po.status === 'PENDING_FINANCE_APPROVAL' ? 'bg-purple-100 text-purple-800 border border-purple-300' :
                        po.status === 'RECEIVED' ? 'bg-slate-100 text-slate-800' :
                        'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}>
                        {po.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      {po.status === 'DRAFT' && currentUser.role !== 'SUPPLIER' && (
                        <button
                          onClick={() => handleSubmitPO(po.id)}
                          className="bg-slate-800 hover:bg-slate-900 text-white px-2.5 py-1 rounded text-xs font-semibold"
                        >
                          Submit
                        </button>
                      )}

                      {canApprove && (
                        <button
                          onClick={() => handleApprovePO(po.id, po.totalAmount)}
                          title={exceedsLimit ? `Exceeds your limit ($${currentUser.approvalLimit.toLocaleString()})` : 'Approve PO'}
                          className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                            exceedsLimit
                              ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 border border-amber-300'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {exceedsLimit ? 'Requires Finance' : 'Approve'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create PO Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">Draft New Purchase Order</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreatePO} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Supplier</label>
                <select
                  value={selectedSupplier}
                  onChange={(e) => setSelectedSupplier(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-sky-500"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code}) - Rating: {s.rating}★</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expected Delivery Date</label>
                <input
                  type="date"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="block font-semibold text-slate-700 mb-1">Order Line</label>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={orderLines[0]?.itemId}
                    onChange={(e) => {
                      const sel = items.find(it => it.id === e.target.value);
                      setOrderLines([{ ...orderLines[0], itemId: e.target.value, unitPrice: sel?.standardCost || 10 }]);
                    }}
                    className="border border-slate-300 rounded-lg p-2 text-xs"
                  >
                    {items.map(it => (
                      <option key={it.id} value={it.id}>{it.sku} - {it.name}</option>
                    ))}
                  </select>

                  <input
                    type="number"
                    placeholder="Quantity"
                    value={orderLines[0]?.quantityOrdered}
                    onChange={(e) => setOrderLines([{ ...orderLines[0], quantityOrdered: parseFloat(e.target.value) || 0 }])}
                    className="border border-slate-300 rounded-lg p-2 text-xs"
                    min="1"
                    required
                  />

                  <input
                    type="number"
                    placeholder="Unit Price ($)"
                    value={orderLines[0]?.unitPrice}
                    onChange={(e) => setOrderLines([{ ...orderLines[0], unitPrice: parseFloat(e.target.value) || 0 }])}
                    className="border border-slate-300 rounded-lg p-2 text-xs"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex justify-between items-center text-xs">
                <span className="font-medium text-slate-600">Calculated Total:</span>
                <span className="font-bold text-slate-900 text-sm">${totalCalculatedAmount.toLocaleString()}</span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 font-semibold shadow-sm"
                >
                  Save Draft PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
