import { useState, useEffect } from 'react';

export interface RolePermission {
  module: string;
  read: boolean;
  write: boolean;
  delete: boolean;
}

export type RoleName =
  | 'platform_admin'
  | 'hospital_admin'
  | 'clinician'
  | 'receptionist'
  | 'cashier'
  | 'pharmacist'
  | 'lab_technician'
  | 'inventory_officer';

export const INITIAL_PERMISSIONS: Record<RoleName, RolePermission[]> = {
  platform_admin: [
    { module: 'Patients', read: true, write: true, delete: true },
    { module: 'Appointments', read: true, write: true, delete: true },
    { module: 'Clinical Records', read: true, write: true, delete: true },
    { module: 'Billing & Invoices', read: true, write: true, delete: true },
    { module: 'Pharmacy & Prescriptions', read: true, write: true, delete: true },
    { module: 'Laboratory Orders', read: true, write: true, delete: true },
    { module: 'Inventory Items', read: true, write: true, delete: true },
    { module: 'Platform Administration', read: true, write: true, delete: true },
  ],
  hospital_admin: [
    { module: 'Patients', read: true, write: true, delete: false },
    { module: 'Appointments', read: true, write: true, delete: true },
    { module: 'Clinical Records', read: true, write: false, delete: false },
    { module: 'Billing & Invoices', read: true, write: true, delete: false },
    { module: 'Pharmacy & Prescriptions', read: true, write: true, delete: false },
    { module: 'Laboratory Orders', read: true, write: true, delete: false },
    { module: 'Inventory Items', read: true, write: true, delete: false },
    { module: 'Platform Administration', read: false, write: false, delete: false },
  ],
  clinician: [
    { module: 'Patients', read: true, write: true, delete: false },
    { module: 'Appointments', read: true, write: true, delete: false },
    { module: 'Clinical Records', read: true, write: true, delete: false },
    { module: 'Billing & Invoices', read: true, write: false, delete: false },
    { module: 'Pharmacy & Prescriptions', read: true, write: true, delete: false },
    { module: 'Laboratory Orders', read: true, write: true, delete: false },
    { module: 'Inventory Items', read: true, write: false, delete: false },
    { module: 'Platform Administration', read: false, write: false, delete: false },
  ],
  receptionist: [
    { module: 'Patients', read: true, write: true, delete: false },
    { module: 'Appointments', read: true, write: true, delete: false },
    { module: 'Clinical Records', read: false, write: false, delete: false },
    { module: 'Billing & Invoices', read: true, write: false, delete: false },
    { module: 'Pharmacy & Prescriptions', read: false, write: false, delete: false },
    { module: 'Laboratory Orders', read: false, write: false, delete: false },
    { module: 'Inventory Items', read: false, write: false, delete: false },
    { module: 'Platform Administration', read: false, write: false, delete: false },
  ],
  cashier: [
    { module: 'Patients', read: true, write: false, delete: false },
    { module: 'Appointments', read: true, write: false, delete: false },
    { module: 'Clinical Records', read: false, write: false, delete: false },
    { module: 'Billing & Invoices', read: true, write: true, delete: false },
    { module: 'Pharmacy & Prescriptions', read: true, write: false, delete: false },
    { module: 'Laboratory Orders', read: false, write: false, delete: false },
    { module: 'Inventory Items', read: false, write: false, delete: false },
    { module: 'Platform Administration', read: false, write: false, delete: false },
  ],
  pharmacist: [
    { module: 'Patients', read: true, write: false, delete: false },
    { module: 'Appointments', read: false, write: false, delete: false },
    { module: 'Clinical Records', read: true, write: false, delete: false },
    { module: 'Billing & Invoices', read: false, write: false, delete: false },
    { module: 'Pharmacy & Prescriptions', read: true, write: true, delete: false },
    { module: 'Laboratory Orders', read: false, write: false, delete: false },
    { module: 'Inventory Items', read: true, write: true, delete: false },
    { module: 'Platform Administration', read: false, write: false, delete: false },
  ],
  lab_technician: [
    { module: 'Patients', read: true, write: false, delete: false },
    { module: 'Appointments', read: false, write: false, delete: false },
    { module: 'Clinical Records', read: true, write: false, delete: false },
    { module: 'Billing & Invoices', read: false, write: false, delete: false },
    { module: 'Pharmacy & Prescriptions', read: false, write: false, delete: false },
    { module: 'Laboratory Orders', read: true, write: true, delete: false },
    { module: 'Inventory Items', read: true, write: false, delete: false },
    { module: 'Platform Administration', read: false, write: false, delete: false },
  ],
  inventory_officer: [
    { module: 'Patients', read: false, write: false, delete: false },
    { module: 'Appointments', read: false, write: false, delete: false },
    { module: 'Clinical Records', read: false, write: false, delete: false },
    { module: 'Billing & Invoices', read: false, write: false, delete: false },
    { module: 'Pharmacy & Prescriptions', read: false, write: false, delete: false },
    { module: 'Laboratory Orders', read: false, write: false, delete: false },
    { module: 'Inventory Items', read: true, write: true, delete: true },
    { module: 'Platform Administration', read: false, write: false, delete: false },
  ],
};

declare global {
  interface Window {
    healthos_permissions?: Record<RoleName, RolePermission[]>;
    healthos_active_role?: RoleName;
  }
}

export function RolesPage() {
  const [permissions, setPermissions] = useState<Record<RoleName, RolePermission[]>>(() => {
    if (!window.healthos_permissions) {
      window.healthos_permissions = JSON.parse(JSON.stringify(INITIAL_PERMISSIONS));
    }
    return window.healthos_permissions!;
  });

  const [selectedRole, setSelectedRole] = useState<RoleName>(() => {
    return window.healthos_active_role || 'platform_admin';
  });

  useEffect(() => {
    window.healthos_permissions = permissions;
    window.dispatchEvent(new Event('healthos-permissions-update'));
  }, [permissions]);

  useEffect(() => {
    window.healthos_active_role = selectedRole;
    window.dispatchEvent(new Event('healthos-permissions-update'));
  }, [selectedRole]);

  const togglePermission = (index: number, type: 'read' | 'write' | 'delete') => {
    const updated = { ...permissions };
    const list = [...updated[selectedRole]];
    list[index] = {
      ...list[index],
      [type]: !list[index][type],
    };
    updated[selectedRole] = list;
    setPermissions(updated);
  };

  const roleLabels: Record<RoleName, string> = {
    platform_admin: 'Platform Admin (Superuser)',
    hospital_admin: 'Hospital Administrator',
    clinician: 'Clinician / Physician',
    receptionist: 'Receptionist / Front Desk',
    cashier: 'Billing Cashier',
    pharmacist: 'Pharmacist',
    lab_technician: 'Laboratory Technician',
    inventory_officer: 'Inventory Logistics Officer',
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1>🛡️ Roles & Role-Based Access Control (RBAC)</h1>
          <p className="page-subtitle">Configure module permissions dynamically across user roles.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: 24 }}>
        {/* Roles list */}
        <div className="card" style={{ padding: 12 }}>
          <div className="card-header" style={{ padding: '8px 12px 16px' }}>
            <span className="card-title">Select User Role</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(Object.keys(permissions) as RoleName[]).map((role) => (
              <button
                key={role}
                onClick={() => setSelectedRole(role)}
                className={`btn ${selectedRole === role ? 'btn-primary' : 'btn-ghost'}`}
                style={{
                  textAlign: 'left',
                  justifyContent: 'flex-start',
                  padding: '10px 14px',
                  fontSize: 13,
                  fontWeight: selectedRole === role ? 600 : 400,
                  background: selectedRole === role ? 'linear-gradient(135deg, var(--accent-cyan), #0891b2)' : 'transparent',
                  color: selectedRole === role ? 'white' : 'var(--text-primary)',
                }}
              >
                {roleLabels[role]}
              </button>
            ))}
          </div>
        </div>

        {/* Permissions Table */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span className="card-title">Access Policy Grid</span>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Active role configures permissions for: <strong style={{ color: 'var(--accent-cyan)' }}>{roleLabels[selectedRole]}</strong>
              </p>
            </div>
            <button
              className="btn btn-ghost"
              onClick={() => {
                const reset = JSON.parse(JSON.stringify(INITIAL_PERMISSIONS));
                setPermissions(reset);
              }}
              style={{ fontSize: 12, padding: '4px 10px' }}
            >
              Reset to Defaults
            </button>
          </div>

          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Module / Resource</th>
                <th style={{ textAlign: 'center', width: 100 }}>Read</th>
                <th style={{ textAlign: 'center', width: 100 }}>Write / Edit</th>
                <th style={{ textAlign: 'center', width: 100 }}>Delete</th>
              </tr>
            </thead>
            <tbody>
              {permissions[selectedRole].map((perm, idx) => (
                <tr key={perm.module}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{perm.module}</td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={perm.read}
                      onChange={() => togglePermission(idx, 'read')}
                      style={{ cursor: 'pointer', width: 16, height: 16 }}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={perm.write}
                      onChange={() => togglePermission(idx, 'write')}
                      style={{ cursor: 'pointer', width: 16, height: 16 }}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={perm.delete}
                      onChange={() => togglePermission(idx, 'delete')}
                      style={{ cursor: 'pointer', width: 16, height: 16 }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
