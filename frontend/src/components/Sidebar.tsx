'use client';
import React from 'react';
import {
  LayoutDashboard, ShoppingCart, Warehouse, Factory,
  CheckCircle2, Truck, BarChart3, AlertOctagon, HelpCircle
} from 'lucide-react';
import { UserRole } from '../types';

export type NavTab =
  | 'overview'
  | 'procurement'
  | 'warehouse'
  | 'production'
  | 'quality'
  | 'dispatch'
  | 'planning'
  | 'incidents';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  userRole: UserRole;
}

export default function Sidebar({ activeTab, onTabChange, userRole }: SidebarProps) {
  const navItems = [
    { id: 'overview' as NavTab, label: 'Operations Overview', icon: LayoutDashboard, roles: ['*'] },
    { id: 'procurement' as NavTab, label: 'Procurement & POs', icon: ShoppingCart, roles: ['ADMIN', 'PROCUREMENT_OFFICER', 'FINANCE_OFFICER', 'SUPPLIER'] },
    { id: 'warehouse' as NavTab, label: 'Warehouse & Ledger', icon: Warehouse, roles: ['ADMIN', 'WAREHOUSE_OPERATOR', 'FINANCE_OFFICER', 'PRODUCTION_PLANNER'] },
    { id: 'production' as NavTab, label: 'Production & Work Orders', icon: Factory, roles: ['ADMIN', 'PRODUCTION_PLANNER', 'WAREHOUSE_OPERATOR'] },
    { id: 'quality' as NavTab, label: 'Quality Inspections', icon: CheckCircle2, roles: ['ADMIN', 'QUALITY_INSPECTOR', 'PRODUCTION_PLANNER'] },
    { id: 'dispatch' as NavTab, label: 'Dispatch & Shipping', icon: Truck, roles: ['ADMIN', 'WAREHOUSE_OPERATOR', 'PRODUCTION_PLANNER'] },
    { id: 'planning' as NavTab, label: 'Python MRP & Analytics', icon: BarChart3, roles: ['ADMIN', 'PRODUCTION_PLANNER', 'PROCUREMENT_OFFICER', 'FINANCE_OFFICER'] },
    { id: 'incidents' as NavTab, label: 'Incident Simulation', icon: AlertOctagon, roles: ['ADMIN', 'PRODUCTION_PLANNER', 'WAREHOUSE_OPERATOR', 'FINANCE_OFFICER'] }
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 min-h-[calc(100vh-4rem)] flex flex-col justify-between p-4 shadow-xl select-none">
      <div className="space-y-1">
        <p className="px-3 text-[11px] font-semibold text-slate-400 tracking-wider uppercase mb-3">
          Manufacturing Modules
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isAllowed = item.roles.includes('*') || item.roles.includes(userRole);
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => isAllowed && onTabChange(item.id)}
              disabled={!isAllowed}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-sky-600 text-white shadow-md'
                  : isAllowed
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 cursor-not-allowed opacity-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : isAllowed ? 'text-slate-400' : 'text-slate-600'}`} />
              <span className="truncate">{item.label}</span>
              {!isAllowed && (
                <span className="ml-auto text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded font-mono">
                  Locked
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
        <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700/60">
          <p className="text-[11px] font-semibold text-slate-200">Domain Challenge</p>
          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
            Multi-order material race condition lock & double-entry stock ledger integrity active.
          </p>
        </div>
      </div>
    </aside>
  );
}
