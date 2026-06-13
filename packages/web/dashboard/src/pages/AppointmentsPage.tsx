import { useState, useEffect } from 'react';
import { checkPermission, getCurrentRole } from '../utils/rbac';

interface Appointment {
  id: string;
  time: string;
  patient: string;
  doctor: string;
  type: string;
  room: string;
  status: string;
  notes: string;
  phone: string;
}

const INITIAL_APPOINTMENTS: Appointment[] = [
  { id: 'A-001', time: '09:00', patient: 'Robert Davis', doctor: 'Dr. Smith', type: 'General Checkup', room: '101', status: 'Confirmed', notes: 'Annual checkup and lab review.', phone: '+1 555-0106' },
  { id: 'A-002', time: '09:30', patient: 'Linda Martinez', doctor: 'Dr. Lee', type: 'Cardiology', room: '205', status: 'Confirmed', notes: 'Cardiology post-op follow-up check.', phone: '+1 555-0107' },
  { id: 'A-003', time: '10:15', patient: 'Tom Wilson', doctor: 'Dr. Park', type: 'Lab Results', room: '102', status: 'In Progress', notes: 'Discuss HbA1c lab workup reports.', phone: '+1 555-0188' },
  { id: 'A-004', time: '11:00', patient: 'Grace Kim', doctor: 'Dr. Adams', type: 'Physiotherapy', room: 'PT-1', status: 'Waiting', notes: 'Back pain session 2 out of 6.', phone: '+1 555-0163' },
  { id: 'A-005', time: '11:45', patient: 'Ahmed Hassan', doctor: 'Dr. Reyes', type: 'Pediatric', room: '301', status: 'Confirmed', notes: 'High grade pediatric fever assessment.', phone: '+1 555-0108' },
  { id: 'A-006', time: '13:00', patient: 'Sarah Johnson', doctor: 'Dr. Smith', type: 'Follow-up', notes: 'Post medication review consult.', room: '101', status: 'Scheduled', phone: '+1 555-0101' },
  { id: 'A-007', time: '14:30', patient: 'James Brown', doctor: 'Dr. Lee', type: 'Cardiology', room: '205', status: 'Scheduled', notes: 'Assess chest discomfort symptoms.', phone: '+1 555-0104' },
  { id: 'A-008', time: '15:00', patient: 'Emma Williams', doctor: 'Dr. Park', type: 'Post-Op', room: '302', status: 'Cancelled', notes: 'Emergency appendectomy follow-up (Cancelled by patient).', phone: '+1 555-0103' },
];

const statusClass: Record<string, string> = {
  Confirmed: 'badge-green', 'In Progress': 'badge-cyan', Waiting: 'badge-amber',
  Scheduled: 'badge-purple', Cancelled: 'badge-red',
};

declare global {
  interface Window {
    healthos_appointments?: Appointment[];
  }
}

export function AppointmentsPage() {
  const [activeRole, setActiveRole] = useState(getCurrentRole());

  useEffect(() => {
    const handleRoleUpdate = () => {
      setActiveRole(getCurrentRole());
    };
    window.addEventListener('healthos-permissions-update', handleRoleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleRoleUpdate);
  }, []);

  const canRead = checkPermission('Appointments', 'read');
  const canWrite = checkPermission('Appointments', 'write');
  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    if (!window.healthos_appointments) {
      window.healthos_appointments = INITIAL_APPOINTMENTS;
    }
    return window.healthos_appointments;
  });

  useEffect(() => {
    // Fetch from real backend microservice on mount
    fetch('http://localhost:3005/api/v1/appointments')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((a: any) => ({
            id: a.id || `A-${Math.random().toString(36).substr(2, 3).toUpperCase()}`,
            time: a.time || '10:00',
            patient: a.patientName || a.patient || 'Unknown',
            doctor: a.doctorName || a.doctor || 'Dr. Smith',
            type: a.type || 'Consultation',
            room: a.room || '101',
            status: a.status || 'Confirmed',
            notes: a.notes || 'None',
            phone: a.patientPhone || a.phone || '+1 555-0100',
          }));
          window.healthos_appointments = mapped;
          setAppointments(mapped);
        }
      })
      .catch(() => {
        // Safe fallback to INITIAL_APPOINTMENTS already set in state
      });

    const handleSync = () => {
      if (window.healthos_appointments) {
        setAppointments(window.healthos_appointments);
      }
    };
    window.addEventListener('healthos-appointments-update', handleSync);
    return () => window.removeEventListener('healthos-appointments-update', handleSync);
  }, []);

  const updateAppointments = (newAppts: Appointment[]) => {
    window.healthos_appointments = newAppts;
    setAppointments(newAppts);
    window.dispatchEvent(new Event('healthos-appointments-update'));
  };
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [search, setSearch] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);

  // Sorting state
  const [sortField, setSortField] = useState<keyof Appointment>('time');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Form states
  const [patient, setPatient] = useState('');
  const [doctor, setDoctor] = useState('Dr. Smith');
  const [type, setType] = useState('General Checkup');
  const [time, setTime] = useState('10:00');
  const [room, setRoom] = useState('101');
  const [status, setStatus] = useState('Confirmed');
  const [notes, setNotes] = useState('');
  const [phone, setPhone] = useState('');

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editPatient, setEditPatient] = useState('');
  const [editDoctor, setEditDoctor] = useState('Dr. Smith');
  const [editType, setEditType] = useState('General Checkup');
  const [editTime, setEditTime] = useState('10:00');
  const [editRoom, setEditRoom] = useState('101');
  const [editStatus, setEditStatus] = useState('Confirmed');
  const [editNotes, setEditNotes] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const handleSort = (field: keyof Appointment) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field: keyof Appointment) => {
    if (sortField !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort appointments
  const processedAppointments = appointments
    .filter(a => {
      const matchSearch = a.patient.toLowerCase().includes(search.toLowerCase()) ||
        a.id.toLowerCase().includes(search.toLowerCase()) ||
        a.type.toLowerCase().includes(search.toLowerCase()) ||
        a.room.toLowerCase().includes(search.toLowerCase());
      const matchDoctor = doctorFilter === 'All' || a.doctor === doctorFilter;
      return matchSearch && matchDoctor;
    })
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) {
      alert("Unauthorized: You do not have write permissions.");
      return;
    }
    if (!patient) return;

    const newAppt: Appointment = {
      id: `APT-00${appointments.length + 1}`,
      patient,
      doctor,
      type,
      time,
      room,
      status,
      notes: notes || 'None',
      phone: phone || 'Not Provided',
    };

    // Integrate POST API request to appointments microservice
    fetch('http://localhost:3005/api/v1/appointments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'tenant-default'
      },
      body: JSON.stringify({
        patientName: patient,
        patientPhone: phone || '+1 555-0100',
        doctorName: doctor,
        type,
        time,
        room,
        status,
        notes
      })
    }).catch(err => console.error('Failed to sync to Appointments API:', err));

    updateAppointments([...appointments, newAppt]);
    setPatient('');
    setTime('10:00');
    setRoom('101');
    setStatus('Confirmed');
    setNotes('');
    setPhone('');
    setShowModal(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) {
      alert("Unauthorized: You do not have write permissions.");
      return;
    }
    if (!selectedAppointment) return;

    const updatedAppt: Appointment = {
      ...selectedAppointment,
      patient: editPatient,
      doctor: editDoctor,
      type: editType,
      time: editTime,
      room: editRoom,
      status: editStatus,
      notes: editNotes,
      phone: editPhone,
    };

    // Integrate PUT API request to appointments microservice
    fetch(`http://localhost:3005/api/v1/appointments/${selectedAppointment.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'tenant-default'
      },
      body: JSON.stringify({
        patientName: editPatient,
        patientPhone: editPhone,
        doctorName: editDoctor,
        type: editType,
        time: editTime,
        room: editRoom,
        status: editStatus,
        notes: editNotes
      })
    }).catch(err => console.error('Failed to sync to Appointments API:', err));

    updateAppointments(appointments.map(a => a.id === selectedAppointment.id ? updatedAppt : a));
    setSelectedAppointment(updatedAppt);
    setIsEditing(false);
  };

  const startEditing = () => {
    if (!selectedAppointment) return;
    setEditPatient(selectedAppointment.patient);
    setEditDoctor(selectedAppointment.doctor);
    setEditType(selectedAppointment.type);
    setEditTime(selectedAppointment.time);
    setEditRoom(selectedAppointment.room);
    setEditStatus(selectedAppointment.status);
    setEditNotes(selectedAppointment.notes);
    setEditPhone(selectedAppointment.phone);
    setIsEditing(true);
  };

  // Read permission enforcement
  if (!canRead) {
    return (
      <div className="card animate-fade-in" style={{ padding: 40, textAlign: 'center', color: 'var(--accent-red)' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2>Access Denied</h2>
        <p style={{ marginTop: 10 }}>Your active role (<strong>{activeRole}</strong>) does not have READ permissions for Appointments.</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Please switch roles in the top header selector to Platform Admin or Recepionist.</p>
      </div>
    );
  }

  // Render Full-Page Details if selectedAppointment is set
  if (selectedAppointment) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => { setSelectedAppointment(null); setIsEditing(false); }} style={{ padding: '6px 12px', fontSize: 13 }}>
            ← Back to Appointments
          </button>
          {!isEditing && canWrite && (
            <button className="btn btn-primary" onClick={startEditing} style={{ padding: '6px 12px', fontSize: 13, marginLeft: 'auto' }}>
              ✏️ Edit Appointment Details
            </button>
          )}
        </div>

        <div className="page-header" style={{ marginBottom: 20 }}>
          <div>
            <h1>📅 Appointment Slip: {selectedAppointment.id}</h1>
            <p className="page-subtitle">{isEditing ? 'Editing appointment metrics and schedule' : 'Schedule, room information, and status check'}</p>
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="card">
            <div className="card-header">
              <span className="card-title">Edit Booking Details</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-appt-patient">Patient Name</label>
                <input
                  id="edit-appt-patient"
                  className="form-input"
                  value={editPatient}
                  onChange={e => setEditPatient(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-appt-phone">Contact Phone</label>
                <input
                  id="edit-appt-phone"
                  className="form-input"
                  value={editPhone}
                  onChange={e => setEditPhone(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-appt-time">Schedule Time</label>
                <input
                  id="edit-appt-time"
                  className="form-input"
                  value={editTime}
                  onChange={e => setEditTime(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-appt-room">Assigned Room</label>
                <input
                  id="edit-appt-room"
                  className="form-input"
                  value={editRoom}
                  onChange={e => setEditRoom(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-appt-doctor">Clinician</label>
                <select
                  id="edit-appt-doctor"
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
                <label className="form-label" htmlFor="edit-appt-type">Consultation Group</label>
                <select
                  id="edit-appt-type"
                  className="form-input"
                  value={editType}
                  onChange={e => setEditType(e.target.value)}
                >
                  <option value="General Checkup">General Checkup</option>
                  <option value="Follow-up Visit">Follow-up Visit</option>
                  <option value="Specialist Consult">Specialist Consult</option>
                  <option value="Emergency Treatment">Emergency Treatment</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-appt-status">Status</label>
                <select
                  id="edit-appt-status"
                  className="form-input"
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value as any)}
                >
                  <option value="Confirmed">Confirmed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Waiting">Waiting</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="edit-appt-notes">Consultation Purpose / Chief Complaint Notes</label>
              <textarea
                id="edit-appt-notes"
                className="form-input"
                rows={3}
                value={editNotes}
                onChange={e => setEditNotes(e.target.value)}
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
          <div className="card">
            <div className="card-header">
              <span className="card-title">Booking Details</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24, marginTop: 12 }}>
              <div className="info-item">
                <div className="info-label">Patient Name</div>
                <div className="info-value">{selectedAppointment.patient}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Contact Phone</div>
                <div className="info-value">{selectedAppointment.phone}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Schedule Time</div>
                <div className="info-value" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{selectedAppointment.time}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Assigned Room</div>
                <div className="info-value">Room {selectedAppointment.room}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Clinician</div>
                <div className="info-value">{selectedAppointment.doctor}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Consultation Group</div>
                <div className="info-value">{selectedAppointment.type}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Status</div>
                <div className="info-value"><span className={`badge ${statusClass[selectedAppointment.status]}`}>{selectedAppointment.status}</span></div>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div>
              <div className="info-label">Consultation Purpose / Chief Complaint Notes</div>
              <div className="info-value" style={{ marginTop: 6, color: 'var(--text-primary)' }}>{selectedAppointment.notes}</div>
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
          <h1>Appointments</h1>
          <p className="page-subtitle">Friday, June 13, 2026 · {appointments.filter(a => a.status !== 'Cancelled').length} active</p>
        </div>
        {canWrite && (
          <button id="btn-new-appointment" className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Book Appointment
          </button>
        )}
      </div>

      <div className="stats-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Today', value: appointments.length, color: 'cyan' },
          { label: 'In Progress', value: appointments.filter(a => a.status === 'In Progress').length, color: 'purple' },
          { label: 'Waiting', value: appointments.filter(a => a.status === 'Waiting').length, color: 'amber' },
          { label: 'Cancelled', value: appointments.filter(a => a.status === 'Cancelled').length, color: 'green' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="full-card">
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
            <option value="Dr. Reyes">Dr. Reyes</option>
          </select>
          <input
            id="appt-search"
            className="form-input"
            style={{ width: 220, padding: '6px 12px' }}
            placeholder="Search appointments…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none' }}>ID{getSortIcon('id')}</th>
              <th onClick={() => handleSort('time')} style={{ cursor: 'pointer', userSelect: 'none' }}>Time{getSortIcon('time')}</th>
              <th onClick={() => handleSort('patient')} style={{ cursor: 'pointer', userSelect: 'none' }}>Patient{getSortIcon('patient')}</th>
              <th onClick={() => handleSort('doctor')} style={{ cursor: 'pointer', userSelect: 'none' }}>Doctor{getSortIcon('doctor')}</th>
              <th onClick={() => handleSort('type')} style={{ cursor: 'pointer', userSelect: 'none' }}>Type{getSortIcon('type')}</th>
              <th onClick={() => handleSort('room')} style={{ cursor: 'pointer', userSelect: 'none' }}>Room{getSortIcon('room')}</th>
              <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
            </tr>
          </thead>
          <tbody>
            {processedAppointments.map(a => (
              <tr key={a.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedAppointment(a)}>
                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{a.id}</td>
                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{a.time}</td>
                <td>{a.patient}</td>
                <td>{a.doctor}</td>
                <td>{a.type}</td>
                <td>{a.room}</td>
                <td><span className={`badge ${statusClass[a.status]}`}>{a.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {processedAppointments.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">📅</div>
            <div className="empty-state-title">No appointments found</div>
            <div className="empty-state-text">Try a different search or filter</div>
          </div>
        )}
      </div>

      {/* Book Appointment Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-container" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">📅 Book Appointment</span>
              <span className="modal-close" onClick={() => setShowModal(false)}>&times;</span>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="appt-patient-input">Patient Name</label>
                  <input
                    id="appt-patient-input"
                    className="form-input"
                    placeholder="e.g. Tom Wilson"
                    value={patient}
                    onChange={e => setPatient(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="appt-phone-input">Contact Phone</label>
                  <input
                    id="appt-phone-input"
                    className="form-input"
                    placeholder="e.g. +1 555-0122"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="appt-doctor-input">Assigned Doctor</label>
                  <select
                    id="appt-doctor-input"
                    className="form-input"
                    value={doctor}
                    onChange={e => setDoctor(e.target.value)}
                  >
                    <option value="Dr. Smith">Dr. Smith (General)</option>
                    <option value="Dr. Lee">Dr. Lee (Cardiology)</option>
                    <option value="Dr. Park">Dr. Park (Surgery)</option>
                    <option value="Dr. Adams">Dr. Adams (PT)</option>
                    <option value="Dr. Reyes">Dr. Reyes (Pediatrics)</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="appt-type-input">Appointment Type</label>
                  <input
                    id="appt-type-input"
                    className="form-input"
                    placeholder="e.g. Cardiology, Follow-up"
                    value={type}
                    onChange={e => setType(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="appt-time-input">Appointment Time</label>
                  <input
                    id="appt-time-input"
                    type="time"
                    className="form-input"
                    value={time}
                    onChange={e => setTime(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="appt-room-input">Room / Location</label>
                  <input
                    id="appt-room-input"
                    className="form-input"
                    placeholder="e.g. 101, PT-1"
                    value={room}
                    onChange={e => setRoom(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="appt-notes-input">Consultation Notes</label>
                  <input
                    id="appt-notes-input"
                    className="form-input"
                    placeholder="Chief symptoms or notes..."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="appt-status-input">Status</label>
                  <select
                    id="appt-status-input"
                    className="form-input"
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Waiting">Waiting</option>
                    <option value="In Progress">In Progress</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button id="btn-save-new-appt" type="submit" className="btn btn-primary">Book slot</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
