'use client';
import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, ShieldCheck, ClipboardCheck } from 'lucide-react';
import { UserSession } from '../types';
import { apiRequest } from '../lib/api';

interface QualityViewProps {
  currentUser: UserSession;
}

export default function QualityView({ currentUser }: QualityViewProps) {
  const [inspections, setInspections] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchInspections = async () => {
    try {
      const res = await apiRequest('/quality/inspections', {}, currentUser.token);
      setInspections(res.data);
      const iRes = await apiRequest('/inventory/items', {}, currentUser.token);
      setItems(iRes.data);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchInspections();
  }, [currentUser]);

  const handleDecision = async (id: string, decision: 'PASSED' | 'FAILED') => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiRequest(
        `/quality/inspections/${id}/decide`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            remarks: `Formal inspection decision: ${decision} by ${currentUser.fullName}`
          })
        },
        currentUser.token
      );
      setSuccessMsg(`Lot ${res.data.batchNumber} marked ${decision}. Inventory status updated.`);
      fetchInspections();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Quality Inspection & Release Gate</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Test parameter validation, CoA verification, and automated batch release from quarantine hold.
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

      {/* Inspections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {inspections.map((qc) => {
          const item = items.find(it => it.id === qc.itemId);
          const isPending = qc.status === 'PENDING';

          return (
            <div key={qc.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="font-bold text-slate-900 text-sm">{qc.inspectionNumber}</span>
                  <p className="text-[11px] text-slate-500 font-medium">Batch: <span className="font-mono text-slate-700">{qc.batchNumber}</span></p>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  qc.status === 'PASSED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                  qc.status === 'FAILED' ? 'bg-red-100 text-red-800 border border-red-300' :
                  'bg-purple-100 text-purple-800 border border-purple-300'
                }`}>
                  {qc.status}
                </span>
              </div>

              <div className="text-xs space-y-1">
                <p className="text-slate-700"><strong>Item:</strong> {item?.sku} ({item?.name})</p>
                <p className="text-slate-700"><strong>Type:</strong> {qc.inspectionType}</p>
                <p className="text-slate-500"><strong>Remarks:</strong> {qc.remarks || 'Standard QA Inspection'}</p>
              </div>

              {/* Quality Parameters */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs space-y-2">
                <p className="font-semibold text-slate-700 text-[11px]">Tolerance & Specification Checklist:</p>
                {qc.parameters?.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-600">• {p.parameterName}</span>
                    <span className="font-mono font-semibold text-emerald-700">{p.targetValue}</span>
                  </div>
                ))}
              </div>

              {isPending && (currentUser.role === 'ADMIN' || currentUser.role === 'QUALITY_INSPECTOR') && (
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleDecision(qc.id, 'FAILED')}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-semibold"
                  >
                    Reject Lot
                  </button>
                  <button
                    onClick={() => handleDecision(qc.id, 'PASSED')}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm"
                  >
                    Pass & Release Batch
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
