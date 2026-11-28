'use client';
import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import Sidebar, { NavTab } from '../components/Sidebar';
import OverviewView from '../components/OverviewView';
import ProcurementView from '../components/ProcurementView';
import WarehouseView from '../components/WarehouseView';
import ProductionView from '../components/ProductionView';
import QualityView from '../components/QualityView';
import DispatchView from '../components/DispatchView';
import PlanningAnalyticsView from '../components/PlanningAnalyticsView';
import IncidentSimulationView from '../components/IncidentSimulationView';
import { UserRole, DEMO_USERS, UserSession } from '../types';
import { apiRequest } from '../lib/api';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [currentRole, setCurrentRole] = useState<UserRole>('PROCUREMENT_OFFICER');
  const [currentUser, setCurrentUser] = useState<UserSession>({
    id: 'usr-proc',
    email: DEMO_USERS.PROCUREMENT_OFFICER.email,
    fullName: DEMO_USERS.PROCUREMENT_OFFICER.name,
    role: 'PROCUREMENT_OFFICER',
    plantId: 'PLANT-01',
    warehouseId: 'wh-main-01',
    department: 'Procurement',
    approvalLimit: 25000
  });

  // Authenticate whenever role changes to fetch valid JWT
  useEffect(() => {
    const demoInfo = DEMO_USERS[currentRole];
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: demoInfo.email, password: 'password123' })
    })
      .then((res) => {
        setCurrentUser({
          ...res.data.user,
          token: res.data.token
        });
      })
      .catch((err) => {
        console.error('Failed to authenticate role switch:', err);
      });
  }, [currentRole]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        currentUser={currentUser}
      />

      <div className="flex flex-1">
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          userRole={currentRole}
        />

        <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
          {activeTab === 'overview' && (
            <OverviewView
              currentUser={currentUser}
              onNavigate={(tab: NavTab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'procurement' && (
            <ProcurementView currentUser={currentUser} />
          )}

          {activeTab === 'warehouse' && (
            <WarehouseView currentUser={currentUser} />
          )}

          {activeTab === 'production' && (
            <ProductionView currentUser={currentUser} />
          )}

          {activeTab === 'quality' && (
            <QualityView currentUser={currentUser} />
          )}

          {activeTab === 'dispatch' && (
            <DispatchView currentUser={currentUser} />
          )}

          {activeTab === 'planning' && (
            <PlanningAnalyticsView currentUser={currentUser} />
          )}

          {activeTab === 'incidents' && (
            <IncidentSimulationView currentUser={currentUser} />
          )}
        </main>
      </div>
    </div>
  );
}
