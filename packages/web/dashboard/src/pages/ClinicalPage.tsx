import { useState, useEffect } from 'react';
import { checkPermission, getCurrentRole } from '../utils/rbac';

interface ClinicalRecord {
  id: string;
  patient: string;
  date: string;
  doctor: string;
  type: string;
  diagnosis: string;
  notes: string;
  status: string;
  vitals: string;
  prescriptions: string;
}

const INITIAL_CLINICAL_RECORDS: ClinicalRecord[] = [
  { id: 'CR-001', patient: 'Sarah Johnson', date: 'Jun 13, 2026', doctor: 'Dr. Smith', type: 'Consultation', diagnosis: 'Hypertension Stage 2', notes: 'BP 160/100. Patient reporting mild headaches. Prescribed Amlodipine 5mg once daily.', status: 'Completed', vitals: 'BP: 160/100 mmHg, HR: 82 bpm, Temp: 98.6 °F', prescriptions: 'Amlodipine 5mg (30 Tablets)' },
  { id: 'CR-002', patient: 'Michael Chen', date: 'Jun 12, 2026', doctor: 'Dr. Lee', type: 'Follow-up', diagnosis: 'Diabetes Mellitus T2', notes: 'HbA1c levels stabilized but elevated at 7.8%. Adjust Metformin dosage. Patient to maintain food log.', status: 'Completed', vitals: 'BP: 130/80 mmHg, HR: 74 bpm, Weight: 88 kg', prescriptions: 'Metformin 850mg (60 Tablets)' },
  { id: 'CR-003', patient: 'Emma Williams', date: 'Jun 13, 2026', doctor: 'Dr. Park', type: 'Emergency', diagnosis: 'Acute Appendicitis', notes: 'Emergency appendectomy performed under general anesthesia. Post-op recovery in ward 3B.', status: 'In Progress', vitals: 'BP: 110/70 mmHg, HR: 98 bpm, Temp: 101.2 °F', prescriptions: 'IV Amoxicillin, Paracetamol 500mg' },
  { id: 'CR-004', patient: 'James Brown', date: 'Jun 11, 2026', doctor: 'Dr. Lee', type: 'Cardiology', diagnosis: 'Cardiac Arrhythmia', notes: 'ECG shows irregular rhythm. Patient booked for 24h Holter monitoring.', status: 'Monitoring', vitals: 'BP: 140/90 mmHg, HR: 92 bpm (Irregular)', prescriptions: 'Bisoprolol 5mg (30 Tablets)' },
  { id: 'CR-005', patient: 'Grace Kim', date: 'Jun 10, 2026', doctor: 'Dr. Adams', type: 'Physiotherapy', diagnosis: 'Lower Back Pain', notes: 'Chronic lumbar strain. 6-week rehabilitation physical therapy program initiated.', status: 'Ongoing', vitals: 'BP: 120/75 mmHg, HR: 68 bpm', prescriptions: 'Ibuprofen 400mg (20 Tablets)' },
];

const statusClass: Record<string, string> = {
  Completed: 'badge-green', 'In Progress': 'badge-cyan', Monitoring: 'badge-amber', Ongoing: 'badge-purple',
};

declare global {
  interface Window {
    healthos_clinical_records?: ClinicalRecord[];
  }
}

export function ClinicalPage() {
  const [activeRole, setActiveRole] = useState(getCurrentRole());

  useEffect(() => {
    const handleRoleUpdate = () => {
      setActiveRole(getCurrentRole());
    };
    window.addEventListener('healthos-permissions-update', handleRoleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleRoleUpdate);
  }, []);

  const canRead = checkPermission('Clinical Records', 'read');
  const canWrite = checkPermission('Clinical Records', 'write');

  const [records, setRecords] = useState<ClinicalRecord[]>(() => {
    if (!window.healthos_clinical_records) {
      window.healthos_clinical_records = INITIAL_CLINICAL_RECORDS;
    }
    return window.healthos_clinical_records;
  });

  useEffect(() => {
    // Fetch from real backend microservice on mount
    fetch('http://localhost:3006/api/v1/encounters')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((c: any) => ({
            id: c.id || `CR-${Math.random().toString(36).substr(2, 3).toUpperCase()}`,
            patient: c.patientName || c.patient || 'Unknown',
            date: c.date || 'Jun 13, 2026',
            doctor: c.doctorName || c.doctor || 'Dr. Smith',
            type: c.type || 'Consultation',
            diagnosis: c.diagnosis || 'General Checkup',
            notes: c.notes || 'None',
            status: c.status || 'Completed',
            vitals: c.vitals || 'BP: 120/80 mmHg, HR: 72 bpm',
            prescriptions: c.prescriptions || 'None',
          }));
          window.healthos_clinical_records = mapped;
          setRecords(mapped);
        }
      })
      .catch(() => {
        // Safe fallback to INITIAL_CLINICAL_RECORDS already set in state
      });

    const handleSync = () => {
      if (window.healthos_clinical_records) {
        setRecords(window.healthos_clinical_records);
      }
    };
    window.addEventListener('healthos-clinical-records-update', handleSync);
    return () => window.removeEventListener('healthos-clinical-records-update', handleSync);
  }, []);

  const updateRecords = (newRecords: ClinicalRecord[]) => {
    window.healthos_clinical_records = newRecords;
    setRecords(newRecords);
    window.dispatchEvent(new Event('healthos-clinical-records-update'));
  };
  const [selectedRecord, setSelectedRecord] = useState<ClinicalRecord | null>(null);
  const [search, setSearch] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);

  // Sorting state
  const [sortField, setSortField] = useState<keyof ClinicalRecord>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Form states
  const [patient, setPatient] = useState('');
  const [doctor, setDoctor] = useState('Dr. Smith');
  const [type, setType] = useState('Consultation');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('Completed');
  const [vitals, setVitals] = useState('');
  const [prescriptions, setPrescriptions] = useState('');

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editPatient, setEditPatient] = useState('');
  const [editDoctor, setEditDoctor] = useState('Dr. Smith');
  const [editType, setEditType] = useState('Consultation');
  const [editDiagnosis, setEditDiagnosis] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState('Completed');
  const [editVitals, setEditVitals] = useState('');
  const [editPrescriptions, setEditPrescriptions] = useState('');

  const handleSort = (field: keyof ClinicalRecord) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field: keyof ClinicalRecord) => {
    if (sortField !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort records
  const processedRecords = records
    .filter(r => {
      const matchSearch = r.patient.toLowerCase().includes(search.toLowerCase()) ||
        r.id.toLowerCase().includes(search.toLowerCase()) ||
        r.diagnosis.toLowerCase().includes(search.toLowerCase()) ||
        r.type.toLowerCase().includes(search.toLowerCase());
      const matchDoctor = doctorFilter === 'All' || r.doctor === doctorFilter;
      return matchSearch && matchDoctor;
    })
    .sort((a, b) => {
      const aVal = String(a[sortField]).toLowerCase();
      const bVal = String(b[sortField]).toLowerCase();
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient || !diagnosis) return;

    const newRecord: ClinicalRecord = {
      id: `CR-00${records.length + 1}`,
      patient,
      date: 'Jun 13, 2026',
      doctor,
      type,
      diagnosis,
      notes: notes || 'None',
      status,
      vitals: vitals || 'N/A',
      prescriptions: prescriptions || 'None',
    };

    updateRecords([newRecord, ...records]);
    setPatient('');
    setDiagnosis('');
    setNotes('');
    setVitals('');
    setPrescriptions('');
    setShowModal(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;

    const updatedRecord: ClinicalRecord = {
      ...selectedRecord,
      patient: editPatient,
      doctor: editDoctor,
      type: editType,
      diagnosis: editDiagnosis,
      notes: editNotes,
      status: editStatus,
      vitals: editVitals,
      prescriptions: editPrescriptions,
    };

    updateRecords(records.map(r => r.id === selectedRecord.id ? updatedRecord : r));
    setSelectedRecord(updatedRecord);
    setIsEditing(false);
  };

  const startEditing = () => {
    if (!selectedRecord) return;
    setEditPatient(selectedRecord.patient);
    setEditDoctor(selectedRecord.doctor);
    setEditType(selectedRecord.type);
    setEditDiagnosis(selectedRecord.diagnosis);
    setEditNotes(selectedRecord.notes);
    setEditStatus(selectedRecord.status);
    setEditVitals(selectedRecord.vitals);
    setEditPrescriptions(selectedRecord.prescriptions);
    setIsEditing(true);
  };

  // Read permission enforcement
  if (!canRead) {
    return (
      <div className="card animate-fade-in" style={{ padding: 40, textAlign: 'center', color: 'var(--accent-red)' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2>Access Denied</h2>
        <p style={{ marginTop: 10 }}>Your active role (<strong>{activeRole}</strong>) does not have READ permissions for Clinical Records.</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Please switch roles in the top header selector to Platform Admin or Clinician.</p>
      </div>
    );
  }

  // Render Full-Page Details if selectedRecord is set
  if (selectedRecord) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => { setSelectedRecord(null); setIsEditing(false); }} style={{ padding: '6px 12px', fontSize: 13 }}>
            ← Back to Clinical Records
          </button>
          {!isEditing && canWrite && (
            <button className="btn btn-primary" onClick={startEditing} style={{ padding: '6px 12px', fontSize: 13, marginLeft: 'auto' }}>
              ✏️ Edit Encounter Details
            </button>
          )}
        </div>

        <div className="page-header" style={{ marginBottom: 20 }}>
          <div>
            <h1>🩺 Clinical Encounter Details: {selectedRecord.id}</h1>
            <p className="page-subtitle">{isEditing ? 'Editing clinical parameters and notes' : 'Medical vitals, practitioner notes, and prescriptions timeline'}</p>
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="card">
            <div className="card-header">
              <span className="card-title">Edit Encounter Specifications</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-clin-patient">Patient Name</label>
                <input
                  id="edit-clin-patient"
                  className="form-input"
                  value={editPatient}
                  onChange={e => setEditPatient(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-clin-doctor">Attending Doctor</label>
                <select
                  id="edit-clin-doctor"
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
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-clin-type">Consult Type</label>
                <select
                  id="edit-clin-type"
                  className="form-input"
                  value={editType}
                  onChange={e => setEditType(e.target.value)}
                >
                  <option value="Consultation">Consultation</option>
                  <option value="Emergency">Emergency</option>
                  <option value="Follow-up">Follow-up</option>
                  <option value="Routine Checkup">Routine Checkup</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-clin-status">Encounter Status</label>
                <select
                  id="edit-clin-status"
                  className="form-input"
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value)}
                >
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Pending Lab">Pending Lab</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0, gridColumn: 'span 2' }}>
                <label className="form-label" htmlFor="edit-clin-vitals">Vitals Records</label>
                <input
                  id="edit-clin-vitals"
                  className="form-input"
                  value={editVitals}
                  onChange={e => setEditVitals(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0, gridColumn: 'span 3' }}>
                <label className="form-label" htmlFor="edit-clin-diagnosis">Diagnosis Findings</label>
                <input
                  id="edit-clin-diagnosis"
                  className="form-input"
                  value={editDiagnosis}
                  onChange={e => setEditDiagnosis(e.target.value)}
                  required
                />
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-clin-notes">Practitioner Notes & Examination Findings</label>
                <textarea
                  id="edit-clin-notes"
                  className="form-input"
                  rows={4}
                  value={editNotes}
                  onChange={e => setEditNotes(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-clin-prescriptions">Prescribed Medications</label>
                <textarea
                  id="edit-clin-prescriptions"
                  className="form-input"
                  rows={4}
                  value={editPrescriptions}
                  onChange={e => setEditPrescriptions(e.target.value)}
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
          <div className="card">
            <div className="card-header">
              <span className="card-title">Encounter Specifications</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24, marginTop: 12 }}>
              <div className="info-item">
                <div className="info-label">Patient Name</div>
                <div className="info-value">{selectedRecord.patient}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Attending Doctor</div>
                <div className="info-value">{selectedRecord.doctor}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Consult Type</div>
                <div className="info-value">{selectedRecord.type}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Date of Consultation</div>
                <div className="info-value">{selectedRecord.date}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Encounter Status</div>
                <div className="info-value"><span className={`badge ${statusClass[selectedRecord.status]}`}>{selectedRecord.status}</span></div>
              </div>
              <div className="info-item" style={{ gridColumn: 'span 3' }}>
                <div className="info-label">Vitals Records</div>
                <div className="info-value" style={{ color: 'var(--accent-cyan)', fontFamily: 'monospace', fontSize: 14 }}>{selectedRecord.vitals}</div>
              </div>
              <div className="info-item" style={{ gridColumn: 'span 3' }}>
                <div className="info-label">Diagnosis Findings</div>
                <div className="info-value" style={{ fontWeight: 600 }}>{selectedRecord.diagnosis}</div>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              <div>
                <div className="info-label">Practitioner Notes & Examination Findings</div>
                <div className="info-value" style={{ marginTop: 6, whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>{selectedRecord.notes}</div>
              </div>
              <div>
                <div className="info-label">Prescribed Medications</div>
                <div className="info-value" style={{ marginTop: 6, color: 'var(--accent-green)' }}>{selectedRecord.prescriptions}</div>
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
          <h1>Clinical Records</h1>
          <p className="page-subtitle">Electronic health records and clinical documentation</p>
        </div>
        {canWrite && (
          <button id="btn-new-record" className="btn btn-primary" onClick={() => setShowModal(true)}>
            + New Record
          </button>
        )}
      </div>

      <div className="stats-grid">
        {[
          { label: 'Total Records', value: records.length, color: 'cyan', icon: '📋' },
          { label: 'This Week', value: '47', color: 'purple', icon: '📅' },
          { label: 'Emergency Cases', value: records.filter(r => r.type === 'Emergency').length, color: 'amber', icon: '🚨' },
          { label: 'Completed Today', value: records.filter(r => r.status === 'Completed').length, color: 'green', icon: '✅' },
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
            id="doctor-filter"
            className="form-input"
            style={{ width: 180, padding: '6px 12px', height: 'auto', marginBottom: 0 }}
            value={doctorFilter}
            onChange={e => setDoctorFilter(e.target.value)}
          >
            <option value="All">All Doctors</option>
            <option value="Dr. Smith">Dr. Smith</option>
            <option value="Dr. Lee">Dr. Lee</option>
            <option value="Dr. Park">Dr. Park</option>
            <option value="Dr. Adams">Dr. Adams</option>
          </select>
          <input
            id="clin-search"
            className="form-input"
            style={{ width: 220, padding: '6px 12px' }}
            placeholder="Search records…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none' }}>Record ID{getSortIcon('id')}</th>
              <th onClick={() => handleSort('patient')} style={{ cursor: 'pointer', userSelect: 'none' }}>Patient{getSortIcon('patient')}</th>
              <th onClick={() => handleSort('date')} style={{ cursor: 'pointer', userSelect: 'none' }}>Date{getSortIcon('date')}</th>
              <th onClick={() => handleSort('doctor')} style={{ cursor: 'pointer', userSelect: 'none' }}>Doctor{getSortIcon('doctor')}</th>
              <th onClick={() => handleSort('type')} style={{ cursor: 'pointer', userSelect: 'none' }}>Type{getSortIcon('type')}</th>
              <th onClick={() => handleSort('diagnosis')} style={{ cursor: 'pointer', userSelect: 'none' }}>Diagnosis{getSortIcon('diagnosis')}</th>
              <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
            </tr>
          </thead>
          <tbody>
            {processedRecords.map(r => (
              <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedRecord(r)}>
                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{r.id}</td>
                <td>
                  <div className="patient-cell">
                    <div className="avatar-sm">{r.patient.split(' ').map(n => n[0]).join('')}</div>
                    {r.patient}
                  </div>
                </td>
                <td>{r.date}</td>
                <td>{r.doctor}</td>
                <td>{r.type}</td>
                <td style={{ maxWidth: 200 }}>{r.diagnosis}</td>
                <td><span className={`badge ${statusClass[r.status]}`}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New Clinical Record Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-container" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">🩺 New Clinical Record</span>
              <span className="modal-close" onClick={() => setShowModal(false)}>&times;</span>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="clin-patient-input">Patient Name</label>
                  <input
                    id="clin-patient-input"
                    className="form-input"
                    placeholder="e.g. Sarah Johnson"
                    value={patient}
                    onChange={e => setPatient(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="clin-doctor-input">Consulting Clinician</label>
                  <select
                    id="clin-doctor-input"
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
                  <label className="form-label" htmlFor="clin-type-input">Visit Type</label>
                  <select
                    id="clin-type-input"
                    className="form-input"
                    value={type}
                    onChange={e => setType(e.target.value)}
                  >
                    <option value="Consultation">Consultation</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Emergency">Emergency</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Physiotherapy">Physiotherapy</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="clin-vitals-input">Patient Vitals</label>
                  <input
                    id="clin-vitals-input"
                    className="form-input"
                    placeholder="e.g. BP: 120/80, HR: 72, Temp: 98.6"
                    value={vitals}
                    onChange={e => setVitals(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="clin-diagnosis-input">Primary Diagnosis</label>
                  <input
                    id="clin-diagnosis-input"
                    className="form-input"
                    placeholder="e.g. Stage 1 Hypertension"
                    value={diagnosis}
                    onChange={e => setDiagnosis(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="clin-rx-input">Prescriptions</label>
                  <input
                    id="clin-rx-input"
                    className="form-input"
                    placeholder="e.g. Paracetamol 500mg, Metformin"
                    value={prescriptions}
                    onChange={e => setPrescriptions(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="clin-notes-input">Encounter Notes</label>
                  <textarea
                    id="clin-notes-input"
                    className="form-input"
                    rows={4}
                    placeholder="Vitals, physical exam findings, treatment plan details..."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="clin-status-input">Encounter Status</label>
                  <select
                    id="clin-status-input"
                    className="form-input"
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                  >
                    <option value="Completed">Completed</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Monitoring">Monitoring</option>
                    <option value="Ongoing">Ongoing</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button id="btn-save-new-record-btn" type="submit" className="btn btn-primary">Save Encounter</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
