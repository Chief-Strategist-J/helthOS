import { Page } from '../App';

interface NavItem {
  id: Page;
  label: string;
  icon: string;
  badge?: number;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '⬛' },
  { id: 'patients', label: 'Patients', icon: '👥', badge: 3 },
  { id: 'appointments', label: 'Appointments', icon: '📅' },
  { id: 'clinical', label: 'Clinical', icon: '🩺' },
  { id: 'billing', label: 'Billing', icon: '💳' },
  { id: 'pharmacy', label: 'Pharmacy', icon: '💊' },
  { id: 'laboratory', label: 'Laboratory', icon: '🔬' },
  { id: 'inventory', label: 'Inventory', icon: '📦' },
  { id: 'reports', label: 'Reports', icon: '📊' },
];

interface Props {
  activePage: Page;
  onNavigate: (page: Page) => void;
}

export function Sidebar({ activePage, onNavigate }: Props) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🏥</div>
        <div>
          <div className="sidebar-logo-text">HealthOS</div>
          <div className="sidebar-logo-sub">Healthcare Platform</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Main Menu</div>
        {NAV_ITEMS.map((item) => (
          <div
            key={item.id}
            id={`nav-${item.id}`}
            className={`nav-item ${activePage === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.badge && <span className="nav-badge">{item.badge}</span>}
          </div>
        ))}

        <div className="sidebar-section-label" style={{ marginTop: 12 }}>System</div>
        <div
          id="nav-roles"
          className={`nav-item ${activePage === 'roles' ? 'active' : ''}`}
          onClick={() => onNavigate('roles')}
          role="button"
          tabIndex={0}
        >
          <span className="nav-icon">🔐</span>
          <span>Roles & RBAC</span>
        </div>
        <div
          id="nav-platform-admin"
          className={`nav-item ${activePage === 'platformAdmin' ? 'active' : ''}`}
          onClick={() => onNavigate('platformAdmin')}
          role="button"
          tabIndex={0}
        >
          <span className="nav-icon">🛡️</span>
          <span>Platform Admin</span>
        </div>
        <div
          id="nav-settings"
          className={`nav-item ${activePage === 'settings' ? 'active' : ''}`}
          onClick={() => onNavigate('settings')}
          role="button"
          tabIndex={0}
        >
          <span className="nav-icon">⚙️</span>
          <span>Settings</span>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="user-avatar">DR</div>
          <div className="user-info">
            <div className="user-name">Dr. Admin</div>
            <div className="user-role">Platform Admin</div>
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>⋯</span>
        </div>
      </div>
    </aside>
  );
}
