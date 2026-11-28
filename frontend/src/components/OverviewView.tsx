'use client';
import React from 'react';
import {
  TrendingUp, Package, AlertTriangle, Clock,
  ArrowUpRight, ShieldCheck, CheckCircle2, Factory, Truck
} from 'lucide-react';
import { UserSession } from '../types';

interface OverviewViewProps {
  currentUser: UserSession;
  onNavigate: (tab: any) => void;
}

export default function OverviewView({ currentUser, onNavigate }: OverviewViewProps) {
  const kpis = [
    { title: 'Total Inventory Value', value: '$84,950', change: '+3.2%', icon: Package, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { title: 'Active Purchase Orders', value: '3 Active', change: '$34.2k committed', icon: TrendingUp, color: 'text-sky-600', bg: 'bg-sky-50' },
    { title: 'Work Orders In Progress', value: '2 Running', change: '100 units scheduled', icon: Factory, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { title: 'Pending QC Holds', value: '1 Lot', change: 'Quarantine review', icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' }
  ];

  const recentEvents = [
    { time: '10 mins ago', desc: 'Work Order WO-2026-001 reserved 100 kg Aluminum 6061 with mutex lock.', type: 'PRODUCTION', status: 'SUCCESS' },
    { time: '35 mins ago', desc: 'Purchase Order PO-2026-001 approved by Sarah Jenkins ($9,250 within limit).', type: 'PROCUREMENT', status: 'SUCCESS' },
    { time: '1 hour ago', desc: 'Quality Inspection QC-REC-001 created for incoming lot BAT-ALUM-2026-001.', type: 'QUALITY', status: 'PENDING' },
    { time: '2 hours ago', desc: 'Finished Good Lot BAT-FG-2026-001 passed QA release calibration tests.', type: 'DISPATCH', status: 'PASSED' }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-900 to-indigo-950 text-white rounded-xl p-6 shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-sky-500/20 text-sky-200 text-xs px-2.5 py-1 rounded-full border border-sky-400/30 mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            <span>Industrial Authorization & Audit Ledger Online</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            Welcome back, {currentUser.fullName}
          </h2>
          <p className="text-slate-300 text-xs mt-1.5 leading-relaxed">
            Operating as <strong>{currentUser.role.replace('_', ' ')}</strong> ({currentUser.department} Department).
            Your operational PO approval threshold is <strong>${currentUser.approvalLimit.toLocaleString()}</strong>.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{kpi.title}</span>
                <div className={`p-2 rounded-lg ${kpi.bg}`}>
                  <Icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-slate-800">{kpi.value}</span>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
                  <span>{kpi.change}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Operational Modules Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Module Cards */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-800">Operational Workflows</h3>
            <span className="text-xs text-slate-500">Plant-01 Main Facility</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              onClick={() => onNavigate('procurement')}
              className="p-4 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 text-sky-700 font-semibold text-xs mb-1">
                <TrendingUp className="w-4 h-4" />
                <span>Procurement & POs</span>
              </div>
              <p className="text-xs text-slate-600">Create purchase orders, enforce tier limits, and receive goods receipts.</p>
            </div>

            <div
              onClick={() => onNavigate('warehouse')}
              className="p-4 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs mb-1">
                <Package className="w-4 h-4" />
                <span>Warehouse & Ledger</span>
              </div>
              <p className="text-xs text-slate-600">Track on-hand, reserved & available bins with double-entry audit history.</p>
            </div>

            <div
              onClick={() => onNavigate('production')}
              className="p-4 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 text-indigo-700 font-semibold text-xs mb-1">
                <Factory className="w-4 h-4" />
                <span>Production & BOMs</span>
              </div>
              <p className="text-xs text-slate-600">BOM version explosion, atomic material reservations, and batch tracking.</p>
            </div>

            <div
              onClick={() => onNavigate('planning')}
              className="p-4 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2 text-purple-700 font-semibold text-xs mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Python MRP Engine</span>
              </div>
              <p className="text-xs text-slate-600">FastAPI MRP calculation, shortage alerts, demand forecasting, and OTIF analytics.</p>
            </div>
          </div>
        </div>

        {/* Live Operational Ledger Feed */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-800">Real-Time Event Stream</h3>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full">
              Live
            </span>
          </div>

          <div className="space-y-3">
            {recentEvents.map((evt, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs pb-2.5 border-b border-slate-100 last:border-0 last:pb-0">
                <div className="w-2 h-2 rounded-full bg-sky-500 mt-1.5 flex-shrink-0" />
                <div className="space-y-0.5">
                  <p className="text-slate-800 font-medium leading-relaxed">{evt.desc}</p>
                  <p className="text-[10px] text-slate-400">{evt.time} • <span className="font-semibold text-slate-600">{evt.type}</span></p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
