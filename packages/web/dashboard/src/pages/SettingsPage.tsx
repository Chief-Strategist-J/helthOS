const SETTINGS_SECTIONS = [
  {
    title: 'Hospital Profile',
    icon: '🏥',
    fields: [
      { label: 'Hospital Name', value: 'City General Hospital', type: 'text' },
      { label: 'Registration Number', value: 'HOS-2024-00142', type: 'text' },
      { label: 'Address', value: '123 Medical Drive, Health City, HC 10001', type: 'text' },
      { label: 'Contact Email', value: 'admin@citygeneralhospital.com', type: 'email' },
      { label: 'Contact Phone', value: '+1 555-0100', type: 'tel' },
    ],
  },
  {
    title: 'Platform Settings',
    icon: '⚙️',
    fields: [
      { label: 'Timezone', value: 'America/New_York (UTC-5)', type: 'text' },
      { label: 'Currency', value: 'USD ($)', type: 'text' },
      { label: 'Date Format', value: 'MM/DD/YYYY', type: 'text' },
      { label: 'Language', value: 'English (US)', type: 'text' },
    ],
  },
];

const TOGGLE_SETTINGS = [
  { label: 'Email Notifications', desc: 'Receive email alerts for critical events', enabled: true },
  { label: 'SMS Alerts', desc: 'Send SMS notifications to patients', enabled: true },
  { label: 'Two-Factor Authentication', desc: 'Require 2FA for all admin accounts', enabled: false },
  { label: 'Audit Logging', desc: 'Log all user actions for compliance', enabled: true },
  { label: 'Auto Backup', desc: 'Daily automatic data backup at 2:00 AM', enabled: true },
  { label: 'Maintenance Mode', desc: 'Put platform in maintenance mode', enabled: false },
];

export function SettingsPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="page-subtitle">Platform configuration and preferences</p>
        </div>
        <button id="btn-save-settings" className="btn btn-primary">Save Changes</button>
      </div>

      <div className="content-grid" style={{ marginBottom: 24 }}>
        {SETTINGS_SECTIONS.map(section => (
          <div key={section.title} className="card">
            <div className="card-header">
              <span className="card-title">{section.icon} {section.title}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {section.fields.map(field => (
                <div key={field.label} className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">{field.label}</label>
                  <input
                    id={`setting-${field.label.toLowerCase().replace(/ /g, '-')}`}
                    className="form-input"
                    type={field.type}
                    defaultValue={field.value}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">⚡ Feature Toggles</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {TOGGLE_SETTINGS.map((setting, i) => (
            <div
              key={setting.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 0',
                borderBottom: i < TOGGLE_SETTINGS.length - 1 ? '1px solid var(--border)' : 'none',
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 2 }}>
                  {setting.label}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{setting.desc}</div>
              </div>
              <div
                id={`toggle-${setting.label.toLowerCase().replace(/ /g, '-')}`}
                style={{
                  width: 44,
                  height: 24,
                  borderRadius: 99,
                  background: setting.enabled
                    ? 'linear-gradient(135deg, var(--accent-cyan), #0891b2)'
                    : 'rgba(255,255,255,0.1)',
                  position: 'relative',
                  cursor: 'pointer',
                  transition: 'background 0.2s ease',
                  flexShrink: 0,
                  boxShadow: setting.enabled ? '0 0 8px rgba(6,182,212,0.4)' : 'none',
                }}
              >
                <div style={{
                  position: 'absolute',
                  top: 3,
                  left: setting.enabled ? 'calc(100% - 21px)' : 3,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: 'white',
                  transition: 'left 0.2s ease',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Danger zone */}
      <div className="card" style={{ marginTop: 24, borderColor: 'rgba(239,68,68,0.2)' }}>
        <div className="card-header">
          <span className="card-title" style={{ color: 'var(--accent-red)' }}>⚠️ Danger Zone</span>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            id="btn-reset-data"
            className="btn"
            style={{
              background: 'var(--accent-red-dim)',
              color: 'var(--accent-red)',
              border: '1px solid rgba(239,68,68,0.3)',
            }}
          >
            Reset Demo Data
          </button>
          <button
            id="btn-delete-tenant"
            className="btn"
            style={{
              background: 'var(--accent-red-dim)',
              color: 'var(--accent-red)',
              border: '1px solid rgba(239,68,68,0.3)',
            }}
          >
            Delete Tenant Account
          </button>
        </div>
      </div>
    </div>
  );
}
