import { useState, useEffect } from 'react';
import { Page } from '../App';
import { RoleName } from '../pages/RolesPage';

const PAGE_TITLES: Record<Page, string> = {
  dashboard: 'Dashboard',
  patients: 'Patient Management',
  appointments: 'Appointments',
  clinical: 'Clinical Records',
  billing: 'Billing & Invoices',
  pharmacy: 'Pharmacy',
  laboratory: 'Laboratory',
  inventory: 'Inventory',
  reports: 'Reports & Analytics',
  settings: 'Settings',
  platformAdmin: 'Platform Admin',
  roles: 'Roles & RBAC',
};

const roleLabels: Record<RoleName, string> = {
  platform_admin: 'Platform Admin',
  hospital_admin: 'Hospital Admin',
  clinician: 'Clinician',
  receptionist: 'Receptionist',
  cashier: 'Cashier',
  pharmacist: 'Pharmacist',
  lab_technician: 'Lab Tech',
  inventory_officer: 'Inventory Officer',
};

export function Header({ page }: { page: Page }) {
  const [activeRole, setActiveRole] = useState<RoleName>(() => {
    return (window.healthos_active_role as RoleName) || 'platform_admin';
  });

  useEffect(() => {
    const handleUpdate = () => {
      setActiveRole((window.healthos_active_role as RoleName) || 'platform_admin');
    };
    window.addEventListener('healthos-permissions-update', handleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleUpdate);
  }, []);

  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as RoleName;
    window.healthos_active_role = val;
    setActiveRole(val);
    window.dispatchEvent(new Event('healthos-permissions-update'));
  };

  return (
    <header className="header">
      <h2 className="header-title">{PAGE_TITLES[page]}</h2>
      <div className="header-search">
        <span className="search-icon">🔍</span>
        <input id="global-search" type="text" placeholder="Search patients, appointments..." />
      </div>
      <div className="header-actions">
        {/* Quick Role Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginRight: 12 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>Role:</span>
          <select
            id="role-switcher"
            value={activeRole}
            onChange={handleRoleChange}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              borderRadius: 6,
              padding: '4px 8px',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {Object.entries(roleLabels).map(([key, label]) => (
              <option key={key} value={key} style={{ background: '#1e293b' }}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <button id="btn-notifications" className="icon-btn">
          🔔
          <span className="notif-dot" />
        </button>
        <button id="btn-theme" className="icon-btn">🌙</button>
        <div className="user-avatar" style={{ cursor: 'pointer' }}>DR</div>
      </div>
    </header>
  );
}
