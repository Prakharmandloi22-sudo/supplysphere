'use client';
import React, { useState } from 'react';
import { AlertOctagon, RefreshCw, CheckCircle2, ShieldAlert, Cpu } from 'lucide-react';
import { UserSession } from '../types';
import { apiRequest } from '../lib/api';

interface IncidentSimulationViewProps {
  currentUser: UserSession;
}

export default function IncidentSimulationView({ currentUser }: IncidentSimulationViewProps) {
  const [loading, setLoading] = useState(false);
  const [raceResult, setRaceResult] = useState<any | null>(null);
  const [auditResult, setAuditResult] = useState<any | null>(null);

  const handleSimulateRaceCondition = async () => {
    setLoading(true);
    setRaceResult(null);
    try {
      const res = await apiRequest('/incidents/simulate-race-condition', { method: 'POST' }, currentUser.token);
      setRaceResult(res.data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunAuditReconciliation = async () => {
    setLoading(true);
    setAuditResult(null);
    try {
      const res = await apiRequest('/incidents/audit-stock-ledger', {}, currentUser.token);
      setAuditResult(res.data);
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
          <h2 className="text-xl font-bold text-slate-800">Manufacturing Incident Simulator</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Assessment 15 & Domain Capstone: concurrency race condition testing, ledger reconciliation, and fault isolation.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Incident 1: Domain-Specific Capstone Race Condition Challenge */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-indigo-700">
            <Cpu className="w-5 h-5" />
            <h3 className="text-sm font-bold">Capstone Challenge: Concurrent Over-Allocation Test</h3>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Spawns two simultaneous work orders that compete for limited raw materials.
            Proves that the backend mutex lock serializes the evaluation, securely allocates the first order,
            and safely rejects the second with a clean 409 Conflict.
          </p>

          <button
            onClick={handleSimulateRaceCondition}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2.5 rounded-lg shadow-sm transition-colors"
          >
            {loading ? 'Running Concurrency Stress Test...' : 'Simulate Concurrent Order Race Condition'}
          </button>

          {raceResult && (
            <div className={`p-4 rounded-lg border text-xs space-y-2 ${
              raceResult.preventedOverAllocation ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
            }`}>
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{raceResult.verdict}</span>
              </div>
              <div className="text-[11px] font-mono space-y-1 bg-white p-2.5 rounded border border-emerald-200">
                <p>Order A Result: {raceResult.competingOrders?.orderA?.status}</p>
                <p>Order B Result: {raceResult.competingOrders?.orderB?.status} ({raceResult.competingOrders?.orderB?.error})</p>
              </div>
            </div>
          )}
        </div>

        {/* Incident 2: Stock Ledger Discrepancy Reconciliation */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sky-700">
            <RefreshCw className="w-5 h-5" />
            <h3 className="text-sm font-bold">Stock Ledger Audit & Reconciliation</h3>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Verifies the mathematical balance invariant: sums the entire historical stock ledger delta history
            against physical inventory snapshots to guarantee zero variance.
          </p>

          <button
            onClick={handleRunAuditReconciliation}
            disabled={loading}
            className="w-full bg-slate-900 hover:bg-black text-white text-xs font-semibold py-2.5 rounded-lg shadow-sm transition-colors"
          >
            {loading ? 'Auditing Ledger History...' : 'Audit Double-Entry Stock Ledger'}
          </button>

          {auditResult && (
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Status: {auditResult.status}</span>
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                  {auditResult.discrepanciesCount} Discrepancies
                </span>
              </div>
              <p className="text-slate-600 text-[11px]">{auditResult.recommendedAction}</p>
              <p className="text-[10px] text-slate-400 font-mono">
                Audited {auditResult.totalBalancesChecked} batch inventory ledger balances.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
