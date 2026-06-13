import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './pages/PatientsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { ClinicalPage } from './pages/ClinicalPage';
import { BillingPage } from './pages/BillingPage';
import { PharmacyPage } from './pages/PharmacyPage';
import { LaboratoryPage } from './pages/LaboratoryPage';
import { InventoryPage } from './pages/InventoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { PlatformAdminPage } from './pages/PlatformAdminPage';
import { RolesPage } from './pages/RolesPage';

export type Page = 'dashboard' | 'patients' | 'appointments' | 'clinical' | 'billing' | 'pharmacy' | 'laboratory' | 'inventory' | 'reports' | 'settings' | 'platformAdmin' | 'roles';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activePage, setActivePage] = useState<Page>('dashboard');

  if (!isLoggedIn) {
    return <LoginPage onLogin={() => setIsLoggedIn(true)} />;
  }

  const pageMap: Record<Page, React.ReactNode> = {
    dashboard: <DashboardPage onNavigate={setActivePage} />,
    patients: <PatientsPage />,
    appointments: <AppointmentsPage />,
    clinical: <ClinicalPage />,
    billing: <BillingPage />,
    pharmacy: <PharmacyPage />,
    laboratory: <LaboratoryPage />,
    inventory: <InventoryPage />,
    reports: <ReportsPage />,
    settings: <SettingsPage />,
    platformAdmin: <PlatformAdminPage />,
    roles: <RolesPage />,
  };

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <div className="main-content">
        <Header page={activePage} />
        <div className="page-content animate-fade-in">
          {pageMap[activePage]}
        </div>
      </div>
    </div>
  );
}
