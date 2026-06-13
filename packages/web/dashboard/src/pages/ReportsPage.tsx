import { RevenueChart } from '../components/RevenueChart';

const DEPT_STATS = [
  { dept: 'Cardiology', patients: 142, revenue: 48200, appointments: 89, satisfaction: 94 },
  { dept: 'General Medicine', patients: 380, revenue: 72100, appointments: 215, satisfaction: 91 },
  { dept: 'Orthopedics', patients: 96, revenue: 38900, appointments: 54, satisfaction: 88 },
  { dept: 'Pediatrics', patients: 201, revenue: 29400, appointments: 134, satisfaction: 96 },
  { dept: 'Emergency', patients: 312, revenue: 61800, appointments: 312, satisfaction: 87 },
];

const TOP_DIAGNOSES = [
  { diagnosis: 'Hypertension', count: 248, pct: 82 },
  { diagnosis: 'Diabetes Mellitus T2', count: 196, pct: 65 },
  { diagnosis: 'COPD', count: 124, pct: 41 },
  { diagnosis: 'Cardiac Arrhythmia', count: 87, pct: 29 },
  { diagnosis: 'Appendicitis', count: 43, pct: 14 },
];

export function ReportsPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reports & Analytics</h1>
          <p className="page-subtitle">Hospital performance metrics and insights</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button id="btn-export-report" className="btn btn-ghost">📥 Export</button>
          <button id="btn-generate-report" className="btn btn-primary">Generate Report</button>
        </div>
      </div>

      <div className="stats-grid">
        {[
          { label: 'Patient Satisfaction', value: '92%', color: 'green', icon: '⭐', change: '↑ 3% vs last month' },
          { label: 'Bed Occupancy Rate', value: '78%', color: 'cyan', icon: '🛏️', change: '↑ 5% this week' },
          { label: 'Avg. Length of Stay', value: '3.2d', color: 'purple', icon: '📊', change: '↓ 0.4 days improved' },
          { label: 'Staff Efficiency', value: '89%', color: 'amber', icon: '👨‍⚕️', change: '↑ 2% this quarter' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className={`stat-icon ${s.color}`}>{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-change up">{s.change}</div>
          </div>
        ))}
      </div>

      {/* Revenue Chart */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <span className="card-title">Monthly Revenue Trend (2026)</span>
          <span className="badge badge-green">↑ 18.4% YoY</span>
        </div>
        <div className="chart-area" style={{ height: 240 }}>
          <RevenueChart />
        </div>
      </div>

      <div className="content-grid">
        {/* Department Performance */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Department Performance</span>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Department</th><th>Patients</th><th>Revenue</th><th>Satisfaction</th></tr>
            </thead>
            <tbody>
              {DEPT_STATS.map(d => (
                <tr key={d.dept}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{d.dept}</td>
                  <td>{d.patients}</td>
                  <td style={{ color: 'var(--accent-green)', fontWeight: 600 }}>${(d.revenue / 1000).toFixed(1)}k</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="progress-bar" style={{ width: 60 }}>
                        <div className="progress-fill" style={{ width: `${d.satisfaction}%` }} />
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--accent-cyan)' }}>{d.satisfaction}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Top Diagnoses */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Top Diagnoses (This Month)</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {TOP_DIAGNOSES.map(d => (
              <div key={d.diagnosis}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{d.diagnosis}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.count} cases</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${d.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
