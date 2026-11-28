'use client';
import React, { useState, useEffect } from 'react';
import { Truck, QrCode, AlertTriangle, CheckCircle2, Plus, Box } from 'lucide-react';
import { UserSession } from '../types';
import { apiRequest } from '../lib/api';

interface DispatchViewProps {
  currentUser: UserSession;
}

export default function DispatchView({ currentUser }: DispatchViewProps) {
  const [dispatches, setDispatches] = useState<any[]>([]);
  const [balances, setBalances] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Barcode Scanner Simulator State
  const [rawBarcode, setRawBarcode] = useState('RM-ALUM-6061|BAT-ALUM-2026-001|BIN-A1-01');
  const [scanResult, setScanResult] = useState<any | null>(null);

  const fetchData = async () => {
    try {
      const dRes = await apiRequest('/dispatches', {}, currentUser.token);
      setDispatches(dRes.data);
      const bRes = await apiRequest('/inventory/balances', {}, currentUser.token);
      setBalances(bRes.data);
      const iRes = await apiRequest('/inventory/items', {}, currentUser.token);
      setItems(iRes.data);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentUser]);

  const handleBarcodeScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanResult(null);
    setErrorMsg(null);
    try {
      const res = await apiRequest(
        '/integrations/barcode-scan',
        {
          method: 'POST',
          body: JSON.stringify({ rawCode: rawBarcode })
        },
        currentUser.token
      );
      setScanResult(res.data);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Dispatch & Barcode Scanning Interface</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Customer shipment dispatch, QA hold gate enforcement, and optical barcode decoding.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-lg text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Outbound Dispatches Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Dispatched Shipments</h3>
            <span className="text-xs text-slate-400">{dispatches.length} orders</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Dispatch Number</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Carrier / Tracking</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dispatches.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-purple-700">{d.dispatchNumber}</td>
                    <td className="px-5 py-3.5 font-medium text-slate-800">{d.customerName}</td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-600">{d.trackingNumber}</td>
                    <td className="px-5 py-3.5 text-slate-500">{d.dispatchDate}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Industrial Barcode / QR Scanner Simulator */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <QrCode className="w-4 h-4 text-sky-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Barcode / QR Scanner Simulator</h3>
          </div>

          <form onSubmit={handleBarcodeScan} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Optical Scan String (SKU|BATCH|BIN)</label>
              <input
                type="text"
                value={rawBarcode}
                onChange={(e) => setRawBarcode(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 font-mono text-xs"
                placeholder="SKU|BATCH|BIN"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-black text-white font-semibold py-2 rounded-lg transition-colors"
            >
              Simulate Scanner Gun
            </button>
          </form>

          {scanResult && (
            <div className="bg-sky-50 border border-sky-200 p-3.5 rounded-lg text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 text-sky-800 font-bold">
                <CheckCircle2 className="w-4 h-4 text-sky-600" />
                <span>Barcode Decoded Successfully</span>
              </div>
              <p className="text-slate-700"><strong>SKU:</strong> {scanResult.sku} ({scanResult.itemName})</p>
              <p className="text-slate-700"><strong>Batch:</strong> <span className="font-mono">{scanResult.batchNumber}</span></p>
              <p className="text-slate-700"><strong>Bin:</strong> {scanResult.binCode}</p>
              <div className="pt-1.5 border-t border-sky-200 text-[11px] text-slate-600">
                Matches active warehouse stock lot.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
