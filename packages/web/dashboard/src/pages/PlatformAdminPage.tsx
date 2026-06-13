import { useState, useEffect } from 'react';
import { checkPermission, getCurrentRole } from '../utils/rbac';

interface Tenant {
  id: string;
  name: string;
  code: string;
  country: string;
  branches: number;
  users: number;
  plan: 'Trial' | 'Standard' | 'Enterprise';
  status: 'Active' | 'Suspended' | 'Trial' | 'Expired';
  licenseKey: string;
  created: string;
  contactEmail: string;
  contactPhone: string;
}

interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  tenant: string;
  details: string;
}

const INITIAL_TENANTS: Tenant[] = [
  { id: 'T-001', name: 'City General Hospital', code: 'CGH', country: 'United States', branches: 3, users: 45, plan: 'Enterprise', status: 'Active', licenseKey: 'HOS-ENT-8849-2026', created: '2025-01-15', contactEmail: 'admin@citygeneral.com', contactPhone: '+1 555-0100' },
  { id: 'T-002', name: 'St. Jude Medical Clinic', code: 'SJC', country: 'Canada', branches: 1, users: 12, plan: 'Standard', status: 'Active', licenseKey: 'HOS-STD-3940-2026', created: '2025-03-22', contactEmail: 'contact@stjude.ca', contactPhone: '+1 555-0102' },
  { id: 'T-003', name: 'Metro Health Center', code: 'MHC', country: 'United Kingdom', branches: 2, users: 28, plan: 'Enterprise', status: 'Trial', licenseKey: 'HOS-TRL-1029-2026', created: '2026-05-10', contactEmail: 'info@metrohealth.org', contactPhone: '+44 20 7946 0958' },
  { id: 'T-004', name: 'Apex Pediatric Care', code: 'APC', country: 'Australia', branches: 1, users: 8, plan: 'Standard', status: 'Suspended', licenseKey: 'HOS-STD-2947-REVOKED', created: '2025-08-05', contactEmail: 'billing@apexpead.com', contactPhone: '+61 2 9382 1111' },
  { id: 'T-005', name: 'Community Health Trust', code: 'CHT', country: 'South Africa', branches: 4, users: 50, plan: 'Enterprise', status: 'Expired', licenseKey: 'HOS-ENT-1192-EXPIRED', created: '2024-11-12', contactEmail: 'trust@commhealth.org.za', contactPhone: '+27 11 555 2300' },
];

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  { id: 'LOG-001', timestamp: '2026-06-13 12:10:15', actor: 'Super Admin (admin@healthos.com)', action: 'TENANT_ONBOARD', tenant: 'System', details: 'Successfully registered MHC (Metro Health Center) with Trial plan.' },
  { id: 'LOG-002', timestamp: '2026-06-13 11:45:22', actor: 'Super Admin (admin@healthos.com)', action: 'LICENSE_REVOKE', tenant: 'System', details: 'Revoked license key for APC (Apex Pediatric Care) due to billing disputes.' },
  { id: 'LOG-003', timestamp: '2026-06-13 09:15:00', actor: 'System Daemon', action: 'LICENSE_EXPIRE', tenant: 'System', details: 'License key for CHT (Community Health Trust) marked as EXPIRED.' },
  { id: 'LOG-004', timestamp: '2026-06-12 18:30:10', actor: 'Super Admin (admin@healthos.com)', action: 'TENANT_ACTIVATE', tenant: 'System', details: 'Activated tenant SJC (St. Jude Medical Clinic) after invoice settlement.' },
  { id: 'LOG-005', timestamp: '2026-06-12 14:20:45', actor: 'Super Admin (admin@healthos.com)', action: 'LICENSE_ISSUE', tenant: 'System', details: 'Issued new Enterprise license key HOS-ENT-8849-2026 to CGH.' },
];

const statusClass: Record<string, string> = {
  Active: 'badge-green',
  Trial: 'badge-cyan',
  Suspended: 'badge-red',
  Expired: 'badge-gray',
};

export function PlatformAdminPage() {
  const [activeRole, setActiveRole] = useState(getCurrentRole());

  useEffect(() => {
    const handleRoleUpdate = () => {
      setActiveRole(getCurrentRole());
    };
    window.addEventListener('healthos-permissions-update', handleRoleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleRoleUpdate);
  }, []);

  const canRead = checkPermission('Platform Administration', 'read');
  const canWrite = checkPermission('Platform Administration', 'write');

  const [tenants, setTenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);

  useEffect(() => {
    // Fetch tenants from backend microservice (Port 3002)
    fetch('http://localhost:3002/api/v1/tenants')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((t: any) => ({
            id: t.id || `T-${Math.random().toString(36).substr(2, 3).toUpperCase()}`,
            name: t.name || 'Unknown Hospital',
            code: t.code || 'HOS',
            country: t.country || 'United States',
            branches: t.branches || 1,
            users: t.users || 5,
            plan: t.plan || 'Trial',
            status: t.status || 'Active',
            licenseKey: t.licenseKey || 'HOS-DEMO-KEY',
            created: t.created_at || '2026-01-01',
            contactEmail: t.contactEmail || 'admin@hospital.com',
            contactPhone: t.contactPhone || '+1 555-0100',
          }));
          setTenants(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const [activeTab, setActiveTab] = useState<'tenants' | 'licensing' | 'subscriptions' | 'audit'>('tenants');
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);

  // Search and filter states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Sorting state
  const [sortField, setSortField] = useState<keyof Tenant>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Form states
  const [newTenantName, setNewTenantName] = useState('');
  const [newTenantCode, setNewTenantCode] = useState('');
  const [newTenantPlan, setNewTenantPlan] = useState<'Trial' | 'Standard' | 'Enterprise'>('Trial');

  // Edit Tenant states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editBranches, setEditBranches] = useState('');
  const [editUsers, setEditUsers] = useState('');
  const [editPlan, setEditPlan] = useState<'Trial' | 'Standard' | 'Enterprise'>('Trial');
  const [editStatus, setEditStatus] = useState<'Active' | 'Suspended' | 'Expired' | 'Trial'>('Trial');
  const [editContactEmail, setEditContactEmail] = useState('');
  const [editContactPhone, setEditContactPhone] = useState('');

  const addAuditLog = (action: string, details: string) => {
    const newLog: AuditLog = {
      id: `LOG-00${auditLogs.length + 1}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actor: 'Super Admin (admin@healthos.com)',
      action,
      tenant: 'System',
      details,
    };
    setAuditLogs([newLog, ...auditLogs]);
  };

  const handleSort = (field: keyof Tenant) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field: keyof Tenant) => {
    if (sortField !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort tenants
  const processedTenants = tenants
    .filter(t => {
      const matchSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.code.toLowerCase().includes(search.toLowerCase()) ||
        t.licenseKey.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'All' || t.status === statusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = (bVal as string).toLowerCase();
      }
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantName || !newTenantCode) return;
    
    const newTenant: Tenant = {
      id: `T-00${tenants.length + 1}`,
      name: newTenantName,
      code: newTenantCode.toUpperCase(),
      country: 'United States',
      branches: 1,
      users: 1,
      plan: newTenantPlan,
      status: newTenantPlan === 'Trial' ? 'Trial' : 'Active',
      licenseKey: `HOS-${newTenantPlan.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}-2026`,
      created: new Date().toISOString().split('T')[0],
      contactEmail: `admin@${newTenantName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      contactPhone: '+1 555-0199',
    };
    
    setTenants([...tenants, newTenant]);
    addAuditLog('TENANT_ONBOARD', `Successfully onboarded tenant ${newTenant.name} (${newTenant.code}) with plan tier ${newTenantPlan}.`);
    setNewTenantName('');
    setNewTenantCode('');
  };
  
  const toggleTenantStatus = (id: string) => {
    setTenants(tenants.map(t => {
      if (t.id === id) {
        const nextStatus: Tenant['status'] = t.status === 'Active' ? 'Suspended' : 'Active';
        addAuditLog(nextStatus === 'Suspended' ? 'TENANT_SUSPEND' : 'TENANT_ACTIVATE', `${nextStatus === 'Suspended' ? 'Suspended' : 'Activated'} tenant account for ${t.name}.`);
        return { ...t, status: nextStatus };
      }
      return t;
    }));
  };

  const handleIssueLicense = (tenantId: string) => {
    setTenants(tenants.map(t => {
      if (t.id === tenantId) {
        const key = `HOS-${t.plan.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}-2026`;
        addAuditLog('LICENSE_ISSUE', `Issued new license key ${key} to ${t.name}.`);
        const updated = {
          ...t,
          licenseKey: key,
          status: t.status === 'Suspended' || t.status === 'Expired' ? 'Active' as const : t.status
        };
        if (selectedTenant && selectedTenant.id === tenantId) {
          setSelectedTenant(updated);
        }
        return updated;
      }
      return t;
    }));
  };

  const handleRevokeLicense = (tenantId: string) => {
    setTenants(tenants.map(t => {
      if (t.id === tenantId) {
        addAuditLog('LICENSE_REVOKE', `Revoked access license key for ${t.name}.`);
        const updated = {
          ...t,
          licenseKey: 'REVOKED',
          status: 'Suspended' as const
        };
        if (selectedTenant && selectedTenant.id === tenantId) {
          setSelectedTenant(updated);
        }
        return updated;
      }
      return t;
    }));
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant) return;

    const updated: Tenant = {
      ...selectedTenant,
      name: editName,
      code: editCode.toUpperCase(),
      country: editCountry,
      branches: parseInt(editBranches) || 1,
      users: parseInt(editUsers) || 1,
      plan: editPlan,
      status: editStatus,
      contactEmail: editContactEmail,
      contactPhone: editContactPhone,
    };

    setTenants(tenants.map(t => t.id === selectedTenant.id ? updated : t));
    setSelectedTenant(updated);
    setIsEditing(false);
    addAuditLog('TENANT_UPDATE', `Updated profile parameters for tenant ${updated.name}.`);
  };

  const startEditing = () => {
    if (!selectedTenant) return;
    setEditName(selectedTenant.name);
    setEditCode(selectedTenant.code);
    setEditCountry(selectedTenant.country);
    setEditBranches(selectedTenant.branches.toString());
    setEditUsers(selectedTenant.users.toString());
    setEditPlan(selectedTenant.plan);
    setEditStatus(selectedTenant.status);
    setEditContactEmail(selectedTenant.contactEmail);
    setEditContactPhone(selectedTenant.contactPhone);
    setIsEditing(true);
  };

  // Read permission enforcement
  if (!canRead) {
    return (
      <div className="card animate-fade-in" style={{ padding: 40, textAlign: 'center', color: 'var(--accent-red)' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2>Access Denied</h2>
        <p style={{ marginTop: 10 }}>Your active role (<strong>{activeRole}</strong>) does not have READ permissions for Platform Administration.</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Please switch roles in the top header selector to Platform Admin.</p>
      </div>
    );
  }

  // Render Full-Page Details if selectedTenant is set
  if (selectedTenant) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => { setSelectedTenant(null); setIsEditing(false); }} style={{ padding: '6px 12px', fontSize: 13 }}>
            ← Back to Tenants
          </button>
          {!isEditing && canWrite && (
            <button className="btn btn-primary" onClick={startEditing} style={{ padding: '6px 12px', fontSize: 13, marginLeft: 'auto' }}>
              ✏️ Edit Tenant Profile
            </button>
          )}
        </div>
        <div className="page-header" style={{ marginBottom: 20 }}>
          <div>
            <h1>🏥 Hospital Master File: {selectedTenant.name}</h1>
            <p className="page-subtitle">{isEditing ? 'Editing hospital SaaS credentials' : `Platform records for ${selectedTenant.name} (${selectedTenant.code})`}</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
          {/* Main Specs */}
          {isEditing ? (
            <form onSubmit={handleEditSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="card-header">
                <span className="card-title">Edit Tenant Profile</span>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-name">Hospital Name</label>
                  <input
                    id="edit-ten-name"
                    className="form-input"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-code">Hospital Code</label>
                  <input
                    id="edit-ten-code"
                    className="form-input"
                    value={editCode}
                    onChange={e => setEditCode(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-country">Country</label>
                  <input
                    id="edit-ten-country"
                    className="form-input"
                    value={editCountry}
                    onChange={e => setEditCountry(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-branches">Branches Count</label>
                  <input
                    id="edit-ten-branches"
                    type="number"
                    min="1"
                    className="form-input"
                    value={editBranches}
                    onChange={e => setEditBranches(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-users">Licensed Users</label>
                  <input
                    id="edit-ten-users"
                    type="number"
                    min="1"
                    className="form-input"
                    value={editUsers}
                    onChange={e => setEditUsers(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-plan">Subscription Tier</label>
                  <select
                    id="edit-ten-plan"
                    className="form-input"
                    value={editPlan}
                    onChange={e => setEditPlan(e.target.value as any)}
                  >
                    <option value="Trial">Trial</option>
                    <option value="Standard">Standard</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-status">Tenant Status</label>
                  <select
                    id="edit-ten-status"
                    className="form-input"
                    value={editStatus}
                    onChange={e => setEditStatus(e.target.value as any)}
                  >
                    <option value="Active">Active</option>
                    <option value="Trial">Trial</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-email">Contact Email</label>
                  <input
                    id="edit-ten-email"
                    type="email"
                    className="form-input"
                    value={editContactEmail}
                    onChange={e => setEditContactEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-ten-phone">Contact Phone</label>
                  <input
                    id="edit-ten-phone"
                    className="form-input"
                    value={editContactPhone}
                    onChange={e => setEditContactPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="card-header">
                <span className="card-title">Detailed Tenant Profile</span>
              </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div className="info-item">
                <div className="info-label">Tenant ID</div>
                <div className="info-value">{selectedTenant.id}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Current Status</div>
                <div className="info-value"><span className={`badge ${statusClass[selectedTenant.status]}`}>{selectedTenant.status}</span></div>
              </div>
              <div className="info-item">
                <div className="info-label">Hospital Code</div>
                <div className="info-value"><code>{selectedTenant.code}</code></div>
              </div>
              <div className="info-item">
                <div className="info-label">Registered Country</div>
                <div className="info-value">{selectedTenant.country}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Subscription Tier</div>
                <div className="info-value">{selectedTenant.plan} Plan</div>
              </div>
              <div className="info-item">
                <div className="info-label">Created Date</div>
                <div className="info-value">{selectedTenant.created}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Contact Email</div>
                <div className="info-value">{selectedTenant.contactEmail}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Contact Phone</div>
                <div className="info-value">{selectedTenant.contactPhone}</div>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />
            <div>
              <div className="info-label" style={{ marginBottom: 6 }}>Subscription License Status</div>
              <div style={{ padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>CURRENT SECURE LICENSE KEY</div>
                  <code style={{ fontSize: 14, color: 'var(--accent-cyan)' }}>{selectedTenant.licenseKey}</code>
                </div>
                <span className={`badge ${selectedTenant.licenseKey.includes('REVOKED') || selectedTenant.licenseKey.includes('EXPIRED') ? 'badge-red' : 'badge-green'}`}>
                  {selectedTenant.licenseKey.includes('REVOKED') ? 'REVOKED' : selectedTenant.licenseKey.includes('EXPIRED') ? 'EXPIRED' : 'VALID & SIGNED'}
                </span>
              </div>
            </div>
          </div>
        )}

          {/* Action sidebar */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card-header">
              <span className="card-title">Administrative Actions</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Override license settings and subscription details for this branch tenant.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button 
                className="btn btn-primary" 
                onClick={() => handleIssueLicense(selectedTenant.id)}
                style={{ width: '100%' }}
              >
                Issue/Renew License Key
              </button>
              {selectedTenant.licenseKey !== 'REVOKED' && (
                <button 
                  className="btn" 
                  onClick={() => handleRevokeLicense(selectedTenant.id)}
                  style={{ width: '100%', background: 'var(--accent-red-dim)', color: 'var(--accent-red)' }}
                >
                  Revoke License Key
                </button>
              )}
              <button 
                className="btn" 
                onClick={() => toggleTenantStatus(selectedTenant.id)}
                style={{ width: '100%', background: selectedTenant.status === 'Active' ? 'var(--accent-red-dim)' : 'var(--accent-green-dim)', color: selectedTenant.status === 'Active' ? 'var(--accent-red)' : 'var(--accent-green)' }}
              >
                {selectedTenant.status === 'Active' ? 'Suspend Tenant Account' : 'Re-Activate Tenant Account'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Platform Administration</h1>
          <p className="page-subtitle">Platform control center — Monitor and manage healthcare tenants</p>
        </div>
      </div>

      {/* Stats Widgets */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card cyan">
          <div className="stat-icon cyan">🏥</div>
          <div className="stat-label">Total Hospitals</div>
          <div className="stat-value">{tenants.length}</div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green">✅</div>
          <div className="stat-label">Active Tenants</div>
          <div className="stat-value">{tenants.filter(t => t.status === 'Active' || t.status === 'Trial').length}</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon purple">💳</div>
          <div className="stat-label">Enterprise Plans</div>
          <div className="stat-value">{tenants.filter(t => t.plan === 'Enterprise').length}</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber">🔑</div>
          <div className="stat-label">Active Licenses</div>
          <div className="stat-value">{tenants.filter(t => t.licenseKey !== 'REVOKED' && !t.licenseKey.includes('EXPIRED')).length}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        {/* Left Side Main Panel */}
        <div style={{ flex: 1 }}>
          <div className="full-card">
            <div className="card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div className="tabs">
                <div 
                  className={`tab ${activeTab === 'tenants' ? 'active' : ''}`}
                  onClick={() => setActiveTab('tenants')}
                >
                  Tenants & Hospitals
                </div>
                <div 
                  className={`tab ${activeTab === 'licensing' ? 'active' : ''}`}
                  onClick={() => setActiveTab('licensing')}
                >
                  License Keys
                </div>
                <div 
                  className={`tab ${activeTab === 'subscriptions' ? 'active' : ''}`}
                  onClick={() => setActiveTab('subscriptions')}
                >
                  Subscriptions
                </div>
                <div 
                  className={`tab ${activeTab === 'audit' ? 'active' : ''}`}
                  onClick={() => setActiveTab('audit')}
                >
                  🛡️ Audit Logs
                </div>
              </div>

              {activeTab !== 'audit' && (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <select
                    className="form-input"
                    style={{ width: 140, padding: '6px 12px', height: 'auto', marginBottom: 0 }}
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Trial">Trial</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Expired">Expired</option>
                  </select>
                  <input
                    className="form-input"
                    style={{ width: 180, padding: '6px 12px' }}
                    placeholder="Search tenants…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
              )}
            </div>

            {activeTab === 'tenants' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }}>Hospital{getSortIcon('name')}</th>
                    <th onClick={() => handleSort('code')} style={{ cursor: 'pointer', userSelect: 'none' }}>Code{getSortIcon('code')}</th>
                    <th onClick={() => handleSort('plan')} style={{ cursor: 'pointer', userSelect: 'none' }}>Plan{getSortIcon('plan')}</th>
                    <th onClick={() => handleSort('users')} style={{ cursor: 'pointer', userSelect: 'none' }}>Branches/Users{getSortIcon('users')}</th>
                    <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
                    <th onClick={() => handleSort('created')} style={{ cursor: 'pointer', userSelect: 'none' }}>Created{getSortIcon('created')}</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {processedTenants.map(t => (
                    <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedTenant(t)}>
                      <td>
                        <div className="patient-cell">
                          <div className="avatar-sm">🏥</div>
                          {t.name}
                        </div>
                      </td>
                      <td><code>{t.code}</code></td>
                      <td>{t.plan}</td>
                      <td>{t.branches} / {t.users}</td>
                      <td>
                        <span className={`badge ${statusClass[t.status]}`}>{t.status}</span>
                      </td>
                      <td>{t.created}</td>
                      <td>
                        <button 
                          className="btn" 
                          style={{ 
                            padding: '4px 8px', 
                            fontSize: 12, 
                            background: t.status === 'Active' ? 'var(--accent-red-dim)' : 'var(--accent-green-dim)',
                            color: t.status === 'Active' ? 'var(--accent-red)' : 'var(--accent-green)',
                            border: 'none'
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTenantStatus(t.id);
                          }}
                        >
                          {t.status === 'Active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'licensing' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }}>Hospital{getSortIcon('name')}</th>
                    <th onClick={() => handleSort('licenseKey')} style={{ cursor: 'pointer', userSelect: 'none' }}>License Key{getSortIcon('licenseKey')}</th>
                    <th onClick={() => handleSort('plan')} style={{ cursor: 'pointer', userSelect: 'none' }}>Plan Level{getSortIcon('plan')}</th>
                    <th>Max Users</th>
                    <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {processedTenants.map(t => (
                    <tr key={t.id}>
                      <td>{t.name}</td>
                      <td><code>{t.licenseKey}</code></td>
                      <td>{t.plan}</td>
                      <td>{t.plan === 'Enterprise' ? 'Unlimited' : t.plan === 'Standard' ? '25' : '5'}</td>
                      <td>
                        <span className={`badge ${t.licenseKey.includes('REVOKED') || t.licenseKey.includes('EXPIRED') ? 'badge-gray' : 'badge-green'}`}>
                          {t.licenseKey.includes('REVOKED') ? 'Revoked' : t.licenseKey.includes('EXPIRED') ? 'Expired' : 'Valid'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button 
                            className="btn btn-primary" 
                            style={{ padding: '4px 8px', fontSize: 12 }}
                            onClick={() => handleIssueLicense(t.id)}
                          >
                            Renew/Issue
                          </button>
                          {t.licenseKey !== 'REVOKED' && (
                            <button 
                              className="btn" 
                              style={{ 
                                padding: '4px 8px', 
                                fontSize: 12, 
                                background: 'var(--accent-red-dim)', 
                                color: 'var(--accent-red)',
                                border: 'none' 
                              }}
                              onClick={() => handleRevokeLicense(t.id)}
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'subscriptions' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }}>Hospital{getSortIcon('name')}</th>
                    <th onClick={() => handleSort('plan')} style={{ cursor: 'pointer', userSelect: 'none' }}>Plan Type{getSortIcon('plan')}</th>
                    <th>Billing Cycle</th>
                    <th onClick={() => handleSort('users')} style={{ cursor: 'pointer', userSelect: 'none' }}>Users Count{getSortIcon('users')}</th>
                    <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {processedTenants.map(t => (
                    <tr key={t.id}>
                      <td>{t.name}</td>
                      <td>
                        <select 
                          className="form-input" 
                          style={{ padding: 4, width: 120 }}
                          value={t.plan}
                          onChange={(e) => {
                            const newPlan = e.target.value as Tenant['plan'];
                            setTenants(tenants.map(item => item.id === t.id ? { ...item, plan: newPlan } : item));
                            addAuditLog('SUBSCRIPTION_UPDATE', `Updated subscription tier of ${t.name} to ${newPlan}.`);
                          }}
                        >
                          <option value="Trial">Trial</option>
                          <option value="Standard">Standard</option>
                          <option value="Enterprise">Enterprise</option>
                        </select>
                      </td>
                      <td>Monthly</td>
                      <td>{t.users} active / {t.plan === 'Enterprise' ? '∞' : t.plan === 'Standard' ? '25' : '5'} seats</td>
                      <td>
                        <span className={`badge ${statusClass[t.status]}`}>{t.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'audit' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Context</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map(log => (
                    <tr key={log.id}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{log.timestamp}</td>
                      <td>{log.actor}</td>
                      <td><span className="badge badge-purple" style={{ fontFamily: 'monospace' }}>{log.action}</span></td>
                      <td>{log.tenant}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab !== 'audit' && processedTenants.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-title" style={{ fontSize: 13 }}>No tenants matched your criteria</div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side Control Panel */}
        <div style={{ width: 320, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {canWrite && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">➕ Register Hospital</span>
              </div>
              <form onSubmit={handleCreateTenant} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="new-tenant-name">Hospital Name</label>
                  <input
                    id="new-tenant-name"
                    className="form-input"
                    placeholder="e.g. Mercy Clinic"
                    value={newTenantName}
                    onChange={e => setNewTenantName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="new-tenant-code">Unique Code Prefix</label>
                  <input
                    id="new-tenant-code"
                    className="form-input"
                    placeholder="e.g. MC"
                    maxLength={5}
                    value={newTenantCode}
                    onChange={e => setNewTenantCode(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="new-tenant-plan">Plan Tier</label>
                  <select
                    id="new-tenant-plan"
                    className="form-input"
                    value={newTenantPlan}
                    onChange={e => setNewTenantPlan(e.target.value as Tenant['plan'])}
                  >
                    <option value="Trial">Trial</option>
                    <option value="Standard">Standard</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
                <button id="btn-register-tenant" className="btn btn-primary" type="submit" style={{ marginTop: 6 }}>
                  Onboard Hospital
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
