import { useState, useEffect } from 'react';
import { checkPermission, getCurrentRole } from '../utils/rbac';

interface LabOrder {
  id: string;
  patient: string;
  test: string;
  doctor: string;
  ordered: string;
  status: 'Completed' | 'In Progress' | 'Pending' | 'Failed';
  result: string;
  priority: 'Routine' | 'Urgent' | 'STAT';
  sampleType: string;
  notes: string;
}

const INITIAL_LAB_ORDERS: LabOrder[] = [
  { id: 'LAB-001', patient: 'Sarah Johnson', test: 'Complete Blood Count', doctor: 'Dr. Smith', ordered: 'Jun 13, 2026', status: 'Completed', result: 'WBC 7.2k, RBC 4.5m, Platelets 250k (Normal)', priority: 'Routine', sampleType: 'Whole Blood', notes: 'Routine checkup diagnostics.' },
  { id: 'LAB-002', patient: 'Michael Chen', test: 'HbA1c', doctor: 'Dr. Lee', ordered: 'Jun 12, 2026', status: 'Completed', result: 'HbA1c: 7.8% (Elevated)', priority: 'Routine', sampleType: 'Serum', notes: 'Diabetes mellitus follow-up monitoring.' },
  { id: 'LAB-003', patient: 'Emma Williams', test: 'Blood Culture', doctor: 'Dr. Park', ordered: 'Jun 13, 2026', status: 'In Progress', result: '—', priority: 'STAT', sampleType: 'Blood (Aerobic/Anaerobic)', notes: 'Suspected septic appendicitis triage.' },
  { id: 'LAB-004', patient: 'James Brown', test: 'Troponin I', doctor: 'Dr. Lee', ordered: 'Jun 11, 2026', status: 'Completed', result: 'Troponin I: 0.15 ng/mL (High / Borderline Critical)', priority: 'Urgent', sampleType: 'Plasma', notes: 'Assess for acute coronary event symptoms.' },
  { id: 'LAB-005', patient: 'Aisha Patel', test: 'X-Ray Left Arm', doctor: 'Dr. Adams', ordered: 'Jun 10, 2026', status: 'Completed', result: 'Fracture confirmed on left radius distal end', priority: 'Routine', sampleType: 'Imaging Film', notes: 'Outpatient fracture evaluation.' },
  { id: 'LAB-006', patient: 'Robert Davis', test: 'Spirometry', doctor: 'Dr. Park', ordered: 'Jun 9, 2026', status: 'Pending', result: '—', priority: 'Routine', sampleType: 'Aerosol/Sputum', notes: 'COPD severity assessment.' },
  { id: 'LAB-007', patient: 'Linda Martinez', test: 'Allergy Panel', doctor: 'Dr. Smith', ordered: 'Jun 8, 2026', status: 'Pending', result: '—', priority: 'Routine', sampleType: 'Serum', notes: 'Identify source of skin rashes.' },
];

const statusClass: Record<string, string> = {
  Completed: 'badge-green', 'In Progress': 'badge-cyan', Pending: 'badge-amber', Failed: 'badge-red',
};

const priorityColors: Record<string, string> = {
  Routine: 'badge-gray', Urgent: 'badge-amber', STAT: 'badge-red',
};

export function LaboratoryPage() {
  const [activeRole, setActiveRole] = useState(getCurrentRole());

  useEffect(() => {
    const handleRoleUpdate = () => {
      setActiveRole(getCurrentRole());
    };
    window.addEventListener('healthos-permissions-update', handleRoleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleRoleUpdate);
  }, []);

  const canRead = checkPermission('Laboratory Orders', 'read');
  const canWrite = checkPermission('Laboratory Orders', 'write');

  const [orders, setOrders] = useState<LabOrder[]>(INITIAL_LAB_ORDERS);

  useEffect(() => {
    // Fetch lab orders from backend microservice (Port 3009)
    fetch('http://localhost:3009/api/v1/orders')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((o: any) => ({
            id: o.id || `LAB-${Math.random().toString(36).substr(2, 3).toUpperCase()}`,
            patient: o.patientName || o.patient || 'Unknown',
            test: o.testName || o.test || 'Lab Workup',
            doctor: o.doctorName || o.doctor || 'Dr. Smith',
            ordered: o.orderedDate || o.ordered || 'Jun 13, 2026',
            status: o.status || 'Pending',
            result: o.result || '—',
            priority: o.priority || 'Routine',
            sampleType: o.sampleType || 'Whole Blood',
            notes: o.notes || 'None',
          }));
          setOrders(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const [selectedOrder, setSelectedOrder] = useState<LabOrder | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showOrderModal, setShowOrderModal] = useState(false);

  // Sorting state
  const [sortField, setSortField] = useState<keyof LabOrder>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Order Form states
  const [patient, setPatient] = useState('');
  const [test, setTest] = useState('Complete Blood Count');
  const [doctor, setDoctor] = useState('Dr. Smith');
  const [status, setStatus] = useState<'Pending' | 'In Progress'>('Pending');
  const [priority, setPriority] = useState<'Routine' | 'Urgent' | 'STAT'>('Routine');
  const [sampleType, setSampleType] = useState('Whole Blood');
  const [notes, setNotes] = useState('');

  // Result Form states
  const [resultInput, setResultInput] = useState('');

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editPatient, setEditPatient] = useState('');
  const [editTest, setEditTest] = useState('');
  const [editDoctor, setEditDoctor] = useState('');
  const [editPriority, setEditPriority] = useState<'Routine' | 'Urgent' | 'STAT'>('Routine');
  const [editSampleType, setEditSampleType] = useState('');
  const [editStatus, setEditStatus] = useState<'Completed' | 'In Progress' | 'Pending' | 'Failed'>('Pending');
  const [editNotes, setEditNotes] = useState('');
  const [editResult, setEditResult] = useState('');

  const handleSort = (field: keyof LabOrder) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field: keyof LabOrder) => {
    if (sortField !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort orders
  const processedOrders = orders
    .filter(o => {
      const matchSearch = o.patient.toLowerCase().includes(search.toLowerCase()) ||
        o.id.toLowerCase().includes(search.toLowerCase()) ||
        o.test.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'All' || o.status === statusFilter;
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

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;

    const newOrder: LabOrder = {
      id: `LAB-00${orders.length + 1}`,
      patient,
      test,
      doctor,
      ordered: 'Jun 13, 2026',
      status,
      result: '—',
      priority,
      sampleType,
      notes: notes || 'None',
    };

    setOrders([newOrder, ...orders]);
    setPatient('');
    setNotes('');
    setShowOrderModal(false);
  };

  const handleUpdateResultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !resultInput) return;

    const updated = { ...selectedOrder, result: resultInput, status: 'Completed' as const };
    setOrders(orders.map(o => {
      if (o.id === selectedOrder.id) {
        return updated;
      }
      return o;
    }));

    setResultInput('');
    setSelectedOrder(updated);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const updated: LabOrder = {
      ...selectedOrder,
      patient: editPatient,
      test: editTest,
      doctor: editDoctor,
      priority: editPriority,
      sampleType: editSampleType,
      status: editStatus,
      notes: editNotes,
      result: editResult,
    };

    setOrders(orders.map(o => o.id === selectedOrder.id ? updated : o));
    setSelectedOrder(updated);
    setIsEditing(false);
  };

  const startEditing = () => {
    if (!selectedOrder) return;
    setEditPatient(selectedOrder.patient);
    setEditTest(selectedOrder.test);
    setEditDoctor(selectedOrder.doctor);
    setEditPriority(selectedOrder.priority);
    setEditSampleType(selectedOrder.sampleType);
    setEditStatus(selectedOrder.status);
    setEditNotes(selectedOrder.notes);
    setEditResult(selectedOrder.result);
    setIsEditing(true);
  };

  // Read permission enforcement
  if (!canRead) {
    return (
      <div className="card animate-fade-in" style={{ padding: 40, textAlign: 'center', color: 'var(--accent-red)' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2>Access Denied</h2>
        <p style={{ marginTop: 10 }}>Your active role (<strong>{activeRole}</strong>) does not have READ permissions for Laboratory Orders.</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Please switch roles in the top header selector to Platform Admin or Lab Tech.</p>
      </div>
    );
  }

  if (selectedOrder) {
    return (
      <div>
        <div className="page-header">
          <div>
            <button className="btn" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }} onClick={() => { setSelectedOrder(null); setIsEditing(false); }}>
              ← Back to Lab Orders
            </button>
            <h1>🔬 Diagnostic Report: {selectedOrder.id}</h1>
            <p className="page-subtitle">{isEditing ? 'Editing case parameters and clinical details' : 'Detailed diagnostic case parameters and findings'}</p>
          </div>
          {!isEditing && canWrite && (
            <button className="btn btn-primary" onClick={startEditing}>
              ✏️ Edit Order Details
            </button>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="full-card" style={{ marginTop: 24, padding: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 20px 0' }}>Edit Case Information</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-lab-patient">Patient Name</label>
                <input
                  id="edit-lab-patient"
                  className="form-input"
                  value={editPatient}
                  onChange={e => setEditPatient(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-lab-test">Diagnostics Test</label>
                <input
                  id="edit-lab-test"
                  className="form-input"
                  value={editTest}
                  onChange={e => setEditTest(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-lab-doctor">Ordering Doctor</label>
                <select
                  id="edit-lab-doctor"
                  className="form-input"
                  value={editDoctor}
                  onChange={e => setEditDoctor(e.target.value)}
                >
                  <option value="Dr. Smith">Dr. Smith</option>
                  <option value="Dr. Lee">Dr. Lee</option>
                  <option value="Dr. Park">Dr. Park</option>
                  <option value="Dr. Adams">Dr. Adams</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-lab-priority">Priority Tier</label>
                <select
                  id="edit-lab-priority"
                  className="form-input"
                  value={editPriority}
                  onChange={e => setEditPriority(e.target.value as any)}
                >
                  <option value="Routine">Routine</option>
                  <option value="Urgent">Urgent</option>
                  <option value="STAT">STAT</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-lab-sample">Sample Material</label>
                <input
                  id="edit-lab-sample"
                  className="form-input"
                  value={editSampleType}
                  onChange={e => setEditSampleType(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-lab-status">Lab Status</label>
                <select
                  id="edit-lab-status"
                  className="form-input"
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value as any)}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginTop: 12 }}>
              <label className="form-label" htmlFor="edit-lab-notes">Special Directives / Clinical Notes</label>
              <textarea
                id="edit-lab-notes"
                className="form-input"
                rows={2}
                value={editNotes}
                onChange={e => setEditNotes(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginTop: 12 }}>
              <label className="form-label" htmlFor="edit-lab-result">Released Test Results Findings</label>
              <input
                id="edit-lab-result"
                className="form-input"
                value={editResult}
                onChange={e => setEditResult(e.target.value)}
              />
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
          <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginTop: 24 }}>
            <div className="full-card">
              <div className="card-header">
                <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Case Information</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, padding: 24 }}>
                <div className="info-item">
                  <div className="info-label">Patient Name</div>
                  <div className="info-value" style={{ fontSize: 16, fontWeight: 500 }}>{selectedOrder.patient}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Ordered Date</div>
                  <div className="info-value" style={{ fontSize: 16 }}>{selectedOrder.ordered}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Diagnostics Test</div>
                  <div className="info-value" style={{ color: 'var(--accent-cyan)', fontWeight: 600, fontSize: 16 }}>{selectedOrder.test}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Ordering Doctor</div>
                  <div className="info-value" style={{ fontSize: 16 }}>{selectedOrder.doctor}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Priority Tier</div>
                  <div className="info-value"><span className={`badge ${priorityColors[selectedOrder.priority]}`}>{selectedOrder.priority}</span></div>
                </div>
                <div className="info-item">
                  <div className="info-label">Sample Material</div>
                  <div className="info-value" style={{ fontSize: 16 }}>{selectedOrder.sampleType}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Lab Status</div>
                  <div className="info-value"><span className={`badge ${statusClass[selectedOrder.status]}`}>{selectedOrder.status}</span></div>
                </div>
              </div>
              <div style={{ padding: '0 24px 24px 24px' }}>
                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', marginBottom: 20 }} />
                <div className="info-label" style={{ marginBottom: 6 }}>Special Directives / Clinical Notes</div>
                <div className="info-value" style={{ fontSize: 15, lineHeight: 1.5 }}>{selectedOrder.notes}</div>
              </div>
            </div>

            <div className="full-card">
              <div className="card-header">
                <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Test Findings</h2>
              </div>
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <div className="info-label" style={{ marginBottom: 8 }}>Released Findings</div>
                  <div className="info-value" style={{ padding: 16, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: 8, fontFamily: 'monospace', color: selectedOrder.result === '—' ? 'var(--text-muted)' : 'var(--accent-cyan)', fontSize: 15 }}>
                    {selectedOrder.result}
                  </div>
                </div>

                {selectedOrder.status !== 'Completed' && (
                  <div style={{ marginTop: 12 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12, margin: '0 0 12px 0' }}>Release New Results</h3>
                    <form onSubmit={handleUpdateResultSubmit}>
                      <div className="form-group">
                        <label className="form-label" htmlFor="lab-result-input-inline">Test Results / Findings</label>
                        <input
                          id="lab-result-input-inline"
                          className="form-input"
                          placeholder="e.g. Normal, 150 mg/dL, Clear"
                          value={resultInput}
                          onChange={e => setResultInput(e.target.value)}
                          required
                        />
                      </div>
                      <button id="btn-submit-results-inline" type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>
                        Release Results
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Laboratory</h1>
          <p className="page-subtitle">Lab orders, test results, and diagnostics</p>
        </div>
        {canWrite && (
          <button id="btn-new-lab-order" className="btn btn-primary" onClick={() => setShowOrderModal(true)}>
            + New Lab Order
          </button>
        )}
      </div>

      <div className="stats-grid">
        {[
          { label: 'Total Orders', value: orders.length, color: 'cyan', icon: '🔬' },
          { label: 'Completed', value: orders.filter(l => l.status === 'Completed').length, color: 'green', icon: '✅' },
          { label: 'In Progress', value: orders.filter(l => l.status === 'In Progress').length, color: 'purple', icon: '⚗️' },
          { label: 'Pending', value: orders.filter(l => l.status === 'Pending').length, color: 'amber', icon: '⏳' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className={`stat-icon ${s.color}`}>{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="full-card" style={{ marginTop: 24 }}>
        <div className="card-header" style={{ justifyContent: 'flex-end', gap: 12 }}>
          <select
            id="lab-status-filter"
            className="form-input"
            style={{ width: 160, padding: '6px 12px', height: 'auto', marginBottom: 0 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Failed">Failed</option>
          </select>
          <input
            id="lab-search"
            className="form-input"
            style={{ width: 220, padding: '6px 12px' }}
            placeholder="Search lab orders…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none' }}>Order ID{getSortIcon('id')}</th>
              <th onClick={() => handleSort('patient')} style={{ cursor: 'pointer', userSelect: 'none' }}>Patient{getSortIcon('patient')}</th>
              <th onClick={() => handleSort('test')} style={{ cursor: 'pointer', userSelect: 'none' }}>Test{getSortIcon('test')}</th>
              <th onClick={() => handleSort('doctor')} style={{ cursor: 'pointer', userSelect: 'none' }}>Doctor{getSortIcon('doctor')}</th>
              <th onClick={() => handleSort('ordered')} style={{ cursor: 'pointer', userSelect: 'none' }}>Ordered{getSortIcon('ordered')}</th>
              <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
              <th onClick={() => handleSort('result')} style={{ cursor: 'pointer', userSelect: 'none' }}>Result{getSortIcon('result')}</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {processedOrders.map(l => (
              <tr key={l.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedOrder(l)}>
                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{l.id}</td>
                <td>
                  <div className="patient-cell">
                    <div className="avatar-sm">{l.patient.split(' ').map(n => n[0]).join('')}</div>
                    {l.patient}
                  </div>
                </td>
                <td>{l.test}</td>
                <td>{l.doctor}</td>
                <td>{l.ordered}</td>
                <td><span className={`badge ${statusClass[l.status]}`}>{l.status}</span></td>
                <td style={{ color: l.result === '—' ? 'var(--text-muted)' : 'var(--text-primary)' }}>{l.result}</td>
                <td>
                  {l.status !== 'Completed' && (
                    <button 
                      className="btn btn-primary"
                      style={{ padding: '4px 8px', fontSize: 11 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrder(l);
                      }}
                    >
                      Enter Results
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New Lab Order Modal */}
      {showOrderModal && (
        <div className="modal-overlay" onClick={() => setShowOrderModal(false)}>
          <div className="modal-container" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">🔬 Request Lab Diagnostics</span>
              <span className="modal-close" onClick={() => setShowOrderModal(false)}>&times;</span>
            </div>
            <form onSubmit={handleCreateOrder}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="lab-patient-input">Patient Name</label>
                  <input
                    id="lab-patient-input"
                    className="form-input"
                    placeholder="e.g. Emma Williams"
                    value={patient}
                    onChange={e => setPatient(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="lab-test-input">Test / Diagnostics</label>
                  <select
                    id="lab-test-input"
                    className="form-input"
                    value={test}
                    onChange={e => setTest(e.target.value)}
                  >
                    <option value="Complete Blood Count">Complete Blood Count (CBC)</option>
                    <option value="HbA1c">HbA1c (Glycated Hemoglobin)</option>
                    <option value="Blood Culture">Blood Culture</option>
                    <option value="Lipid Profile">Lipid Profile</option>
                    <option value="Troponin I">Troponin I</option>
                    <option value="X-Ray Chest">X-Ray Chest</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="lab-doctor-input">Requesting Doctor</label>
                  <select
                    id="lab-doctor-input"
                    className="form-input"
                    value={doctor}
                    onChange={e => setDoctor(e.target.value)}
                  >
                    <option value="Dr. Smith">Dr. Smith</option>
                    <option value="Dr. Lee">Dr. Lee</option>
                    <option value="Dr. Park">Dr. Park</option>
                    <option value="Dr. Adams">Dr. Adams</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="lab-sample-input">Sample Material</label>
                  <input
                    id="lab-sample-input"
                    className="form-input"
                    placeholder="e.g. Whole Blood, Urine"
                    value={sampleType}
                    onChange={e => setSampleType(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="lab-priority-input">Priority Tier</label>
                  <select
                    id="lab-priority-input"
                    className="form-input"
                    value={priority}
                    onChange={e => setPriority(e.target.value as 'Routine' | 'Urgent' | 'STAT')}
                  >
                    <option value="Routine">Routine</option>
                    <option value="Urgent">Urgent</option>
                    <option value="STAT">STAT (Emergency)</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="lab-notes-input">Clinical Notes / Directives</label>
                  <input
                    id="lab-notes-input"
                    className="form-input"
                    placeholder="Brief diagnostic purpose..."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="lab-status-input">Processing Queue</label>
                  <select
                    id="lab-status-input"
                    className="form-input"
                    value={status}
                    onChange={e => setStatus(e.target.value as 'Pending' | 'In Progress')}
                  >
                    <option value="Pending">Pending Collection</option>
                    <option value="In Progress">Processing / In Progress</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowOrderModal(false)}>Cancel</button>
                <button id="btn-save-lab-order" type="submit" className="btn btn-primary">Save Order</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
