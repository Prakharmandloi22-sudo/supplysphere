'use client';
import React from 'react';
import { UserRole, DEMO_USERS, UserSession } from '../types';
import { Shield, UserCheck, AlertTriangle, Building2, Bell } from 'lucide-react';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  currentUser: UserSession;
}

export default function Header({ currentRole, onRoleChange, currentUser }: HeaderProps) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 bg-gradient-to-tr from-sky-600 to-indigo-700 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-md">
          S
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">SupplySphere</h1>
            <span className="text-xs bg-sky-100 text-sky-800 font-semibold px-2 py-0.5 rounded-full border border-sky-300">
              v1.0 Enterprise
            </span>
          </div>
          <p className="text-xs text-slate-500">Procurement • Warehouse • Production • Quality</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Plant Badge */}
        <div className="hidden md:flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 px-2.5 py-1.5 rounded-md border border-slate-200">
          <Building2 className="w-3.5 h-3.5 text-slate-500" />
          <span>Plant: <strong>{currentUser.plantId}</strong></span>
          {currentUser.warehouseId && <span className="text-slate-400">({currentUser.warehouseId})</span>}
        </div>

        {/* Industrial Authorization Role Switcher */}
        <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
          <Shield className="w-4 h-4 text-sky-600 ml-1" />
          <span className="text-xs font-semibold text-slate-600 hidden sm:inline">Active Role:</span>
          <select
            value={currentRole}
            onChange={(e) => onRoleChange(e.target.value as UserRole)}
            className="text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {Object.entries(DEMO_USERS).map(([roleKey, u]) => (
              <option key={roleKey} value={roleKey}>
                {u.role.replace('_', ' ')} — {u.name}
              </option>
            ))}
          </select>
        </div>

        {/* User Profile Pill */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-xs shadow">
            {currentUser.fullName.split(' ').map(n => n[0]).join('')}
          </div>
          <div className="hidden lg:block text-left">
            <p className="text-xs font-semibold text-slate-800 leading-tight">{currentUser.fullName}</p>
            <p className="text-[10px] text-slate-500">
              Limit: ${currentUser.approvalLimit.toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
