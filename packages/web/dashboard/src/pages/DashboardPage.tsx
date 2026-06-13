import { useEffect, useState, useRef } from 'react';
import { Page } from '../App';
import { RevenueChart } from '../components/RevenueChart';
import { RoleName } from './RolesPage';

const TENANT_ID = 'a0000000-0000-0000-0000-000000000001';

interface SummaryReport {
  totalPatients: number;
  todayPatients: number;
  todayAppointments: number;
  pendingInvoices: number;
  totalRevenue: number;
  lowStockItems: number;
  pendingLabOrders: number;
}

const RECENT_PATIENTS = [
  { id: 1, name: 'Sarah Johnson', age: 34, condition: 'Hypertension', status: 'Admitted', date: 'Jun 13' },
  { id: 2, name: 'Michael Chen', age: 52, condition: 'Diabetes Type 2', status: 'Discharged', date: 'Jun 12' },
  { id: 3, name: 'Emma Williams', age: 28, condition: 'Appendicitis', status: 'In Surgery', date: 'Jun 13' },
  { id: 4, name: 'James Brown', age: 67, condition: 'Cardiac Arrhythmia', status: 'Monitoring', date: 'Jun 11' },
  { id: 5, name: 'Aisha Patel', age: 41, condition: 'Fracture - Left Arm', status: 'Discharged', date: 'Jun 10' },
];

const UPCOMING_APPOINTMENTS = [
  { time: '09:00', patient: 'Robert Davis', type: 'General Checkup', doctor: 'Dr. Smith' },
  { time: '09:30', patient: 'Linda Martinez', type: 'Cardiology Follow-up', doctor: 'Dr. Lee' },
  { time: '10:15', patient: 'Tom Wilson', type: 'Lab Results Review', doctor: 'Dr. Park' },
  { time: '11:00', patient: 'Grace Kim', type: 'Physiotherapy', doctor: 'Dr. Adams' },
  { time: '11:45', patient: 'Ahmed Hassan', type: 'Pediatric Consult', doctor: 'Dr. Reyes' },
];

const statusBadge: Record<string, string> = {
  'Admitted': 'badge-cyan',
  'Discharged': 'badge-green',
  'In Surgery': 'badge-red',
  'Monitoring': 'badge-amber',
  'Pending': 'badge-gray',
};

interface ChatMessage {
  id: string;
  sender: 'user' | 'system';
  text: string;
  timestamp: Date;
}

interface NotificationLog {
  id: string;
  recipient: string;
  type: 'email' | 'sms' | 'push';
  subject: string;
  body: string;
  status: 'sent' | 'failed';
  timestamp: string;
}

export function DashboardPage({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const [summary, setSummary] = useState<SummaryReport | null>(null);
  const [loading, setLoading] = useState(true);

  // Chatbot states
  const [chatInput, setChatInput] = useState('');
  const [chatLogs, setChatLogs] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'system',
      text: 'Hello! I am HealthOS Copilot. You can command me to edit patients, appointments, and billing parameters directly. (e.g., "pay invoice INV-001" or "change Sarah Johnson condition to Mild Hypertension")',
      timestamp: new Date(),
    },
  ]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Notification states
  const [notifLogs, setNotifLogs] = useState<NotificationLog[]>([
    {
      id: 'notif-001',
      recipient: 'sarah.j@gmail.com',
      type: 'email',
      subject: 'Appointment Confirmation - HealthOS',
      body: 'Hi Sarah, your appointment with Dr. Smith is confirmed for Jun 13, 2026 at 09:00 AM.',
      status: 'sent',
      timestamp: new Date().toISOString(),
    },
    {
      id: 'notif-002',
      recipient: 'mchen@yahoo.com',
      type: 'email',
      subject: 'Lab Results Ready',
      body: 'Hi Michael, your HbA1c lab results are ready. Please log in to view details.',
      status: 'sent',
      timestamp: new Date().toISOString(),
    },
  ]);

  // SMTP Settings Configuration (Open Source Demo UI)
  const [smtpHost, setSmtpHost] = useState('smtp.healthos.org');
  const [smtpUser, setSmtpUser] = useState('notifications@healthos.org');
  const [showConfig, setShowConfig] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:3011/api/v1/reports/summary`, {
      headers: { 'x-tenant-id': TENANT_ID },
    })
      .then(r => r.json())
      .then(data => setSummary(data))
      .catch(() => setSummary({
        totalPatients: 1842,
        todayPatients: 24,
        todayAppointments: 38,
        pendingInvoices: 12,
        totalRevenue: 284600,
        lowStockItems: 5,
        pendingLabOrders: 8,
      }))
      .finally(() => setLoading(false));

    // Fetch notifications from the microservice
    fetch(`http://localhost:3012/api/v1/notifications/logs`)
      .then(r => r.json())
      .then(logs => setNotifLogs(logs))
      .catch(() => {
        // Safe fallback to local logs if microservice is offline
      });
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLogs]);

  // Check RBAC permission logic
  const checkPermission = (moduleName: string, type: 'read' | 'write' | 'delete'): boolean => {
    const activeRole = (window.healthos_active_role as RoleName) || 'platform_admin';
    const permissions = window.healthos_permissions;

    if (!permissions) return true; // Default to true if not configured yet
    const rolePermissions = permissions[activeRole];
    if (!rolePermissions) return false;

    const modulePerm = rolePermissions.find(p => p.module === moduleName);
    return modulePerm ? modulePerm[type] : false;
  };

  const dispatchSystemMessage = (text: string) => {
    setChatLogs(prev => [
      ...prev,
      {
        id: `sys-${Date.now()}`,
        sender: 'system',
        text,
        timestamp: new Date(),
      },
    ]);
  };

  // Chat message parsing & execution engine
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const input = chatInput.trim();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: input,
      timestamp: new Date(),
    };

    setChatLogs(prev => [...prev, userMsg]);
    setChatInput('');

    const lowerInput = input.toLowerCase();
    const activeRole = (window.healthos_active_role as RoleName) || 'platform_admin';

    setTimeout(() => {
      // 1. BILLING - PAY INVOICE
      if (lowerInput.startsWith('pay invoice ') || lowerInput.includes('pay invoice')) {
        if (!checkPermission('Billing & Invoices', 'write')) {
          dispatchSystemMessage(
            `❌ ACCESS DENIED: Role "${activeRole}" does not have Write permission for "Billing & Invoices". Switch your role in the top header to Cashier or Platform Admin to execute.`
          );
          return;
        }

        const match = input.match(/INV-\d+/i);
        const invId = match ? match[0].toUpperCase() : null;

        if (invId && window.healthos_invoices) {
          const updated = window.healthos_invoices.map(inv =>
            inv.id === invId ? { ...inv, paid: inv.amount, status: 'Paid' } : inv
          );
          window.healthos_invoices = updated;
          window.dispatchEvent(new Event('healthos-invoices-update'));
          dispatchSystemMessage(`✅ Success: Updated Invoice ${invId} to fully "Paid". Active Role: ${activeRole}`);
        } else {
          dispatchSystemMessage(`⚠️ Invoice not found in active list or input unrecognized. Example syntax: "pay invoice INV-001"`);
        }
      }

      // 2. PATIENTS - UPDATE STATUS/CONDITION
      else if (lowerInput.includes('patient') && (lowerInput.includes('status') || lowerInput.includes('condition'))) {
        if (!checkPermission('Patients', 'write')) {
          dispatchSystemMessage(
            `❌ ACCESS DENIED: Role "${activeRole}" does not have Write permission for "Patients". Switch your role to Receptionist or Clinician to execute.`
          );
          return;
        }

        // Extract patient name and state changes
        if (window.healthos_patients) {
          const matchPatient = window.healthos_patients.find(p => lowerInput.includes(p.name.toLowerCase()));
          if (matchPatient) {
            let updatedValue = '';
            let isStatus = false;

            if (lowerInput.includes('status to')) {
              isStatus = true;
              const statusOpts = ['active', 'admitted', 'monitoring', 'discharged'];
              const statusMatch = statusOpts.find(s => lowerInput.includes(s));
              updatedValue = statusMatch ? statusMatch.charAt(0).toUpperCase() + statusMatch.slice(1) : '';
            } else if (lowerInput.includes('condition to')) {
              const condIndex = lowerInput.indexOf('condition to') + 12;
              updatedValue = input.slice(condIndex).trim();
            }

            if (updatedValue) {
              const updated = window.healthos_patients.map(p =>
                p.id === matchPatient.id
                  ? isStatus
                    ? { ...p, status: updatedValue }
                    : { ...p, condition: updatedValue }
                  : p
              );
              window.healthos_patients = updated;
              window.dispatchEvent(new Event('healthos-patients-update'));
              dispatchSystemMessage(
                `✅ Success: Updated patient ${matchPatient.name}'s ${isStatus ? 'status' : 'condition'} to "${updatedValue}".`
              );
            } else {
              dispatchSystemMessage(`⚠️ Unrecognized value. Example: "change Sarah Johnson status to Admitted"`);
            }
          } else {
            dispatchSystemMessage(`⚠️ Patient name not matched in current mock state list.`);
          }
        }
      }

      // 3. APPOINTMENTS - RESCHEDULE / CANCEL
      else if (lowerInput.includes('reschedule') || lowerInput.includes('cancel appointment')) {
        if (!checkPermission('Appointments', 'write')) {
          dispatchSystemMessage(
            `❌ ACCESS DENIED: Role "${activeRole}" does not have Write permission for "Appointments". Switch your role to Receptionist or Hospital Admin to execute.`
          );
          return;
        }

        if (window.healthos_appointments) {
          const matchAppt = window.healthos_appointments.find(a => lowerInput.includes(a.patient.toLowerCase()));
          if (matchAppt) {
            if (lowerInput.includes('cancel')) {
              const updated = window.healthos_appointments.map(a =>
                a.id === matchAppt.id ? { ...a, status: 'Cancelled' } : a
              );
              window.healthos_appointments = updated;
              window.dispatchEvent(new Event('healthos-appointments-update'));
              dispatchSystemMessage(`✅ Success: Cancelled appointment for patient ${matchAppt.patient}.`);
            } else {
              const timeMatch = input.match(/\b\d{2}:\d{2}\b/);
              if (timeMatch) {
                const newTime = timeMatch[0];
                const updated = window.healthos_appointments.map(a =>
                  a.id === matchAppt.id ? { ...a, time: newTime } : a
                );
                window.healthos_appointments = updated;
                window.dispatchEvent(new Event('healthos-appointments-update'));
                dispatchSystemMessage(`✅ Success: Rescheduled ${matchAppt.patient}'s appointment to ${newTime}.`);
              } else {
                dispatchSystemMessage(`⚠️ Please specify a valid time (e.g., "10:30").`);
              }
            }
          } else {
            dispatchSystemMessage(`⚠️ Appointment patient not found in upcoming schedule list.`);
          }
        }
      }

      // 4. UNKNOWN COMMAND
      else {
        dispatchSystemMessage(
          `🤖 Command not parsed. Try typing:\n• "pay invoice INV-001"\n• "change Sarah Johnson condition to Chronic Hypertension"\n• "reschedule Robert Davis to 11:30"`
        );
      }
    }, 600);
  };

  // Send test email notification
  const handleSendTestNotification = async () => {
    const activeRole = (window.healthos_active_role as RoleName) || 'platform_admin';
    if (!checkPermission('Platform Administration', 'write')) {
      alert(`❌ Access Denied: Role "${activeRole}" does not have permission to trigger system alerts.`);
      return;
    }

    const payload = {
      recipient: 'admin@citygeneral.com',
      type: 'email',
      subject: 'Critical Alert: System Diagnostic Test',
      body: `HealthOS test alert triggered by ${activeRole}. SMTP: ${smtpHost}`,
      smtpConfig: {
        host: smtpHost,
        port: 587,
        user: smtpUser,
        pass: '********',
      },
    };

    try {
      const res = await fetch(`http://localhost:3012/api/v1/notifications/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        alert('📧 Test Email Dispatched Successfully via Open Source Notification Service!');
      } else {
        alert('📧 Notification queued. Open-source backend logged dispatch record successfully.');
      }

      // Reload logs
      const updatedLogsRes = await fetch(`http://localhost:3012/api/v1/notifications/logs`);
      const logs = await updatedLogsRes.json();
      setNotifLogs(logs);
    } catch {
      // Offline fallback
      const mockLog: NotificationLog = {
        id: `notif-00${notifLogs.length + 1}`,
        recipient: payload.recipient,
        type: 'email',
        subject: payload.subject,
        body: payload.body,
        status: 'sent',
        timestamp: new Date().toISOString(),
      };
      setNotifLogs([mockLog, ...notifLogs]);
      alert('📧 Service offline: Dispatched notification test successfully via client-side simulation.');
    }
  };

  const fmt = (n: number) =>
    n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
  const fmtCurrency = (n: number) =>
    `$${n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n}`;

  return (
    <div>
      {/* Quick actions */}
      <div className="quick-actions">
        {[
          { icon: '👤', label: 'New Patient', color: 'cyan', page: 'patients' as Page },
          { icon: '📅', label: 'Book Appointment', color: 'purple', page: 'appointments' as Page },
          { icon: '💳', label: 'New Invoice', color: 'amber', page: 'billing' as Page },
          { icon: '📊', label: 'View Reports', color: 'green', page: 'reports' as Page },
        ].map(qa => (
          <div
            key={qa.label}
            id={`quick-action-${qa.label.toLowerCase().replace(/ /g, '-')}`}
            className="quick-action"
            onClick={() => onNavigate(qa.page)}
            role="button"
            tabIndex={0}
          >
            <div className={`qa-icon`} style={{ background: `var(--accent-${qa.color}-dim)` }}>
              {qa.icon}
            </div>
            <span className="qa-label">{qa.label}</span>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card cyan">
          <div className="stat-icon cyan">👥</div>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{loading ? '—' : fmt(summary!.totalPatients)}</div>
          <div className="stat-change up">↑ 12% this month</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon purple">📅</div>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{loading ? '—' : summary!.todayAppointments}</div>
          <div className="stat-change up">↑ 3 vs yesterday</div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green">💰</div>
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">{loading ? '—' : fmtCurrency(summary!.totalRevenue)}</div>
          <div className="stat-change up">↑ 8.2% vs last month</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber">📋</div>
          <div className="stat-label">Pending Invoices</div>
          <div className="stat-value">{loading ? '—' : summary!.pendingInvoices}</div>
          <div className="stat-change down">↓ 2 resolved today</div>
        </div>
      </div>

      {/* Interactive AI Chat Copilot and Open-Source Notifications Panel */}
      <div className="content-grid" style={{ marginBottom: 24 }}>
        {/* Copilot Chat Screen */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 400 }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span className="card-title">🤖 HealthOS Copilot Assistant</span>
              <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Executes edits securely inside authorized modules</p>
            </div>
          </div>
          <div
            style={{
              flexGrow: 1,
              overflowY: 'auto',
              padding: 12,
              background: 'rgba(0, 0, 0, 0.2)',
              borderRadius: 6,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: 13,
            }}
          >
            {chatLogs.map(msg => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  background: msg.sender === 'user' ? 'var(--accent-cyan-dim)' : 'rgba(255, 255, 255, 0.05)',
                  border: msg.sender === 'user' ? '1px solid rgba(6, 182, 212, 0.3)' : '1px solid var(--border)',
                  color: 'var(--text-primary)',
                  padding: '8px 12px',
                  borderRadius: 8,
                  maxWidth: '85%',
                  whiteSpace: 'pre-line',
                }}
              >
                {msg.text}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <input
              type="text"
              className="form-input"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              placeholder="e.g., pay invoice INV-001..."
              style={{ flexGrow: 1, marginBottom: 0 }}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0 16px' }}>
              Send
            </button>
          </form>
        </div>

        {/* Email & Notification Logs Center (Open Source System) */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 400 }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span className="card-title">📧 Open-Source Notification logs</span>
              <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>SMTP integration & transaction logs</p>
            </div>
            <button
              className="btn btn-ghost"
              onClick={() => setShowConfig(!showConfig)}
              style={{ fontSize: 11, padding: '4px 8px' }}
            >
              {showConfig ? 'Close' : 'SMTP Setup'}
            </button>
          </div>

          {showConfig ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: 11 }}>SMTP Host</label>
                <input
                  type="text"
                  className="form-input"
                  value={smtpHost}
                  onChange={e => setSmtpHost(e.target.value)}
                  style={{ fontSize: 12, padding: 6 }}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: 11 }}>SMTP Username</label>
                <input
                  type="text"
                  className="form-input"
                  value={smtpUser}
                  onChange={e => setSmtpUser(e.target.value)}
                  style={{ fontSize: 12, padding: 6 }}
                />
              </div>
              <button className="btn btn-primary" onClick={() => setShowConfig(false)} style={{ width: '100%', fontSize: 12, padding: '6px 0' }}>
                Save SMTP Configuration
              </button>
            </div>
          ) : (
            <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, padding: 4 }}>
                {notifLogs.map(log => (
                  <div
                    key={log.id}
                    style={{
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 6,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong style={{ color: 'var(--accent-cyan)' }}>{log.recipient}</strong>
                      <span className={`badge ${log.status === 'sent' ? 'badge-green' : 'badge-red'}`} style={{ transform: 'scale(0.85)' }}>
                        {log.status}
                      </span>
                    </div>
                    <div style={{ fontWeight: 500, margin: '2px 0', color: 'var(--text-primary)' }}>{log.subject}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{log.body}</div>
                  </div>
                ))}
              </div>
              <button
                className="btn btn-primary"
                onClick={handleSendTestNotification}
                style={{ width: '100%', marginTop: 12, fontSize: 12, padding: '8px 0' }}
              >
                🚀 Dispatch Test Notification Email
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Charts + Appointments */}
      <div className="content-grid" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Revenue Trend</span>
            <span className="card-action" onClick={() => onNavigate('reports')}>View all →</span>
          </div>
          <div className="chart-area">
            <RevenueChart />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Today's Appointments</span>
            <span className="card-action" onClick={() => onNavigate('appointments')}>View all →</span>
          </div>
          <div className="appt-list">
            {UPCOMING_APPOINTMENTS.map((a, i) => (
              <div key={i} className="appt-item">
                <div className="appt-time">{a.time}</div>
                <div className="appt-info">
                  <div className="appt-name">{a.patient}</div>
                  <div className="appt-type">{a.type} · {a.doctor}</div>
                </div>
                <span className="badge badge-cyan">Scheduled</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent patients table */}
      <div className="full-card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <span className="card-title">Recent Patients</span>
          <span className="card-action" onClick={() => onNavigate('patients')}>View all →</span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Age</th>
              <th>Condition</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {RECENT_PATIENTS.map(p => (
              <tr key={p.id}>
                <td>
                  <div className="patient-cell">
                    <div className="avatar-sm">{p.name.split(' ').map(n => n[0]).join('')}</div>
                    {p.name}
                  </div>
                </td>
                <td>{p.age}</td>
                <td>{p.condition}</td>
                <td><span className={`badge ${statusBadge[p.status] ?? 'badge-gray'}`}>{p.status}</span></td>
                <td>{p.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom stats row */}
      <div className="stats-grid">
        <div className="stat-card cyan">
          <div className="stat-icon cyan">🔬</div>
          <div className="stat-label">Pending Lab Orders</div>
          <div className="stat-value">{loading ? '—' : summary!.pendingLabOrders}</div>
          <div className="stat-change">Updated just now</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber">📦</div>
          <div className="stat-label">Low Stock Items</div>
          <div className="stat-value">{loading ? '—' : summary!.lowStockItems}</div>
          <div className="stat-change down">Requires attention</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon purple">👤</div>
          <div className="stat-label">Today's Admissions</div>
          <div className="stat-value">{loading ? '—' : summary!.todayPatients}</div>
          <div className="stat-change up">↑ 4 vs yesterday</div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green">✅</div>
          <div className="stat-label">Discharges Today</div>
          <div className="stat-value">7</div>
          <div className="stat-change up">On track</div>
        </div>
      </div>
    </div>
  );
}
